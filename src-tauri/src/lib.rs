//! COYPU Launcher: installs, updates, connects and starts the COYPU railway tools.

mod catalog;
mod error;
mod github;
mod install;
mod launch;
mod preview;
mod settings;
mod workspace;

use catalog::{catalog, Catalog, Tool, ToolStatus};
use error::{AppError, AppResult};
use github::{CacheEntry, ReleaseCache, ReleaseStatus};
use serde::Serialize;
use settings::{InstalledVersion, Manifest, Paths, Settings, ToolInstall};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::process::Child;
use std::sync::Mutex;
use tauri::{Emitter, State};

pub struct AppState {
    settings: Mutex<Settings>,
    manifest: Mutex<Manifest>,
    releases: Mutex<ReleaseCache>,
    running: Mutex<HashMap<String, Child>>,
    busy: Mutex<HashSet<String>>,
    http: reqwest::Client,
}

impl AppState {
    fn paths(&self) -> AppResult<Paths> {
        Paths::resolve(&self.settings.lock().unwrap())
    }

    fn save_manifest(&self) -> AppResult<()> {
        let paths = self.paths()?;
        let manifest = self.manifest.lock().unwrap().clone();
        settings::write_json_atomic(&paths.manifest_file(), &manifest)
    }
}

/// A program that runs cannot be replaced or removed.
fn not_running(state: &AppState, id: &str) -> AppResult<()> {
    let mut running = state.running.lock().unwrap();
    match running.get_mut(id).map(Child::try_wait) {
        Some(Ok(None)) => Err(AppError::new("running", id.to_string())),
        _ => Ok(()),
    }
}

/// Clears the per-tool "busy" flag however an install ends.
struct BusyGuard<'a> {
    state: &'a AppState,
    id: String,
}

impl<'a> BusyGuard<'a> {
    fn take(state: &'a AppState, id: &str) -> AppResult<Self> {
        if !state.busy.lock().unwrap().insert(id.to_string()) {
            return Err(AppError::new("busy", id.to_string()));
        }
        Ok(Self { state, id: id.to_string() })
    }
}

impl Drop for BusyGuard<'_> {
    fn drop(&mut self) {
        self.state.busy.lock().unwrap().remove(&self.id);
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfo {
    version: &'static str,
    platform: &'static str,
    consent_version: u32,
    catalog: &'static Catalog,
    settings: Settings,
    paths: Paths,
    manifest: Manifest,
}

fn app_info_of(state: &AppState) -> AppResult<AppInfo> {
    // One lock at a time: a guard taken inside the struct literal would live until the end of the
    // statement, and `paths()` locks the settings again.
    let settings = state.settings.lock().unwrap().clone();
    let paths = Paths::resolve(&settings)?;
    let manifest = state.manifest.lock().unwrap().clone();
    Ok(AppInfo {
        version: env!("CARGO_PKG_VERSION"),
        platform: std::env::consts::OS,
        consent_version: settings::CONSENT_VERSION,
        catalog: catalog(),
        settings,
        paths,
        manifest,
    })
}

#[tauri::command]
fn app_info(state: State<'_, AppState>) -> AppResult<AppInfo> {
    app_info_of(&state)
}

#[tauri::command]
fn save_settings(state: State<'_, AppState>, settings: Settings) -> AppResult<AppInfo> {
    let settings = settings.sanitize();
    let old = state.paths()?;
    let new = Paths::resolve(&settings)?;
    if (&old.workspace, &old.tools) != (&new.workspace, &new.tools) {
        new.check_separate()?;
    }
    settings::write_json_atomic(&new.settings_file(), &settings)?;
    *state.settings.lock().unwrap() = settings;
    if old.workspace != new.workspace && new.workspace.exists() {
        workspace::ensure(&new)?;
    }
    app_info_of(&state)
}

// ------------------------------------------------------------------ releases

fn repos() -> Vec<(String, String, String)> {
    let mut out: Vec<_> = catalog()
        .tools
        .iter()
        .filter(|t| t.status != ToolStatus::Planned)
        .filter_map(|t| Some((t.id.clone(), t.owner.clone()?, t.repo.clone()?)))
        .collect();
    let l = &catalog().launcher;
    out.push(("launcher".into(), l.owner.clone(), l.repo.clone()));
    out
}

#[tauri::command]
fn cached_releases(state: State<'_, AppState>) -> BTreeMap<String, CacheEntry> {
    state.releases.lock().unwrap().clone()
}

/// Ask GitHub for the latest release of every tool (and of the launcher itself).
/// Only runs when the user asks for it or has enabled automatic checks.
#[tauri::command]
async fn check_releases(state: State<'_, AppState>) -> AppResult<BTreeMap<String, CacheEntry>> {
    let snapshot = state.releases.lock().unwrap().clone();
    let client = state.http.clone();
    let checks = repos().into_iter().map(|(id, owner, repo)| {
        let cached = snapshot.get(&id).cloned();
        let client = client.clone();
        async move {
            let (status, etag) = github::latest_release(&client, &owner, &repo, cached.as_ref()).await;
            (id, status, etag)
        }
    });
    let results = futures_util::future::join_all(checks).await;
    let now = preview::iso_time(std::time::SystemTime::now());
    {
        let mut cache = state.releases.lock().unwrap();
        for (id, status, etag) in results {
            let keep_old = matches!(status, ReleaseStatus::Failed { .. } | ReleaseStatus::RateLimited { .. });
            let entry = cache.entry(id).or_default();
            if keep_old && matches!(entry.status, Some(ReleaseStatus::Available { .. })) {
                // Keep the last good answer, but remember that this check failed
                entry.checked_at = Some(now.clone());
                continue;
            }
            entry.status = Some(status);
            entry.etag = etag;
            entry.checked_at = Some(now.clone());
        }
    }
    let cache = state.releases.lock().unwrap().clone();
    if let Ok(paths) = state.paths() {
        let _ = settings::write_json_atomic(&paths.release_cache_file(), &cache);
    }
    Ok(cache)
}

// ------------------------------------------------------------------ installing

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
    tool: String,
    phase: &'static str,
    received: u64,
    total: u64,
}

fn emit(app: &tauri::AppHandle, tool: &str, phase: &'static str, received: u64, total: u64) {
    let _ = app.emit("install-progress", Progress { tool: tool.into(), phase, received, total });
}

fn now_iso() -> String {
    preview::iso_time(std::time::SystemTime::now())
}

/// Common tail of both install paths: unpack a verified payload, record it, prune old versions.
#[allow(clippy::too_many_arguments)]
async fn finish_install(
    app: &tauri::AppHandle,
    state: &AppState,
    id: &str,
    version: String,
    asset_name: String,
    payload: PathBuf,
    sha256: String,
    verified: bool,
) -> AppResult<ToolInstall> {
    let tool = catalog::tool(id).ok_or_else(|| AppError::new("unknown_tool", id.to_string()))?;
    let paths = state.paths()?;
    let previous = state.manifest.lock().unwrap().tools.get(id).and_then(|i| i.active_version().cloned());
    emit(app, id, "unpack", 0, 0);
    let tools_root = paths.tools.clone();
    let (v, a, p) = (version.clone(), asset_name.clone(), payload.clone());
    let target = tokio::task::spawn_blocking(move || install::place_package(tool, &v, &a, &p, &tools_root, previous.as_ref())).await??;
    let keep = state.settings.lock().unwrap().keep_previous_version;
    let (mut install, removed) = {
        let mut manifest = state.manifest.lock().unwrap();
        let entry = manifest.tools.entry(id.to_string()).or_default();
        let removed = install::register(
            entry,
            InstalledVersion { version: install::safe_version(&version)?, path: target, installed_at: now_iso(), asset: asset_name, sha256, verified },
            keep,
        );
        (entry.clone(), removed)
    };
    state.save_manifest()?;
    let in_use = install::remove_versions(&paths.tools, id, &removed);
    if !in_use.is_empty() {
        // An old version that still runs stays on the disk and on the list; the next installation tries again
        if let Some(entry) = state.manifest.lock().unwrap().tools.get_mut(id) {
            entry.versions.splice(0..0, in_use);
            install = entry.clone();
        }
        state.save_manifest()?;
    }
    emit(app, id, "done", 0, 0);
    Ok(install)
}

#[tauri::command]
async fn install_tool(app: tauri::AppHandle, state: State<'_, AppState>, id: String) -> AppResult<ToolInstall> {
    let tool = catalog::tool(&id).ok_or_else(|| AppError::new("unknown_tool", id.clone()))?;
    let rule = tool.asset.clone().ok_or_else(|| AppError::new("not_installable", id.clone()))?;
    let _guard = BusyGuard::take(&state, &id)?;
    not_running(&state, &id)?;
    let release = match state.releases.lock().unwrap().get(&id).and_then(|c| c.status.clone()) {
        Some(ReleaseStatus::Available { release }) => release,
        Some(ReleaseStatus::NotPublic) => return Err(AppError::new("not_public", id.clone())),
        _ => return Err(AppError::new("no_release_info", id.clone())),
    };
    let asset = release.assets.iter().find(|a| rule.matches(&a.name)).cloned().ok_or_else(|| AppError::new("no_asset", release.tag.clone()))?;
    // The expected checksum: GitHub's own digest, or the release's SHA256SUMS file
    let mut expected = asset.digest.as_deref().and_then(github::parse_sha256_digest);
    if expected.is_none() {
        if let Some(sums) = release.assets.iter().find(|a| a.name.eq_ignore_ascii_case("SHA256SUMS.txt") || a.name.eq_ignore_ascii_case("SHA256SUMS")) {
            let text = github::fetch_small_text(&state.http, &sums.download_url, 64 * 1024).await?;
            expected = github::digest_from_sums(&text, &asset.name);
        }
    }
    let expected = expected.ok_or_else(|| AppError::new("digest_missing", asset.name.clone()))?;
    let paths = state.paths()?;
    let part = paths.downloads.join(format!("{}.part", asset.name));
    let app2 = app.clone();
    let id2 = id.clone();
    let actual = install::download(&state.http, &asset.download_url, &part, asset.size, move |r, t| emit(&app2, &id2, "download", r, t)).await?;
    emit(&app, &id, "verify", asset.size, asset.size);
    if actual != expected {
        let _ = std::fs::remove_file(&part);
        return Err(AppError::new("digest_mismatch", format!("expected {expected}, got {actual}")));
    }
    let version = rule.version_in(&asset.name).unwrap_or_else(|| release.version.clone());
    let result = finish_install(&app, &state, &id, version, asset.name.clone(), part.clone(), actual, true).await;
    let _ = std::fs::remove_file(&part);
    result
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FileCheck {
    asset_name: String,
    version: Option<String>,
    sha256: String,
    /// `verified` (matches GitHub's digest), `mismatch`, or `unknown` (no release information to compare)
    verdict: &'static str,
}

fn check_local_package(state: &AppState, id: &str, file: &Path) -> AppResult<FileCheck> {
    let tool = catalog::tool(id).ok_or_else(|| AppError::new("unknown_tool", id.to_string()))?;
    let rule = tool.asset.as_ref().ok_or_else(|| AppError::new("not_installable", id.to_string()))?;
    let name = file.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    if !rule.matches(&name) {
        return Err(AppError::new("wrong_package", name));
    }
    let sha256 = install::sha256_file(file)?;
    let release = match state.releases.lock().unwrap().get(id).and_then(|c| c.status.clone()) {
        Some(ReleaseStatus::Available { release }) => Some(release),
        _ => None,
    };
    let (verdict, version) = match release.as_ref().and_then(|r| r.assets.iter().find(|a| a.name == name).map(|a| (r, a))) {
        Some((r, a)) => match a.digest.as_deref().and_then(github::parse_sha256_digest) {
            Some(d) if d == sha256 => ("verified", Some(rule.version_in(&name).unwrap_or_else(|| r.version.clone()))),
            Some(_) => ("mismatch", rule.version_in(&name)),
            None => ("unknown", rule.version_in(&name)),
        },
        None => ("unknown", rule.version_in(&name)),
    };
    Ok(FileCheck { asset_name: name, version, sha256, verdict })
}

#[tauri::command]
async fn check_package_file(state: State<'_, AppState>, id: String, path: String) -> AppResult<FileCheck> {
    let st = state.inner();
    let p = PathBuf::from(&path);
    // Hashing a few hundred MB takes a moment: keep the UI thread free
    tokio::task::block_in_place(|| check_local_package(st, &id, &p))
}

/// Install a package the user downloaded themselves. A package whose checksum differs from the
/// published one is always refused; one that cannot be compared needs the user's explicit consent.
#[tauri::command]
async fn install_from_file(app: tauri::AppHandle, state: State<'_, AppState>, id: String, path: String, version: Option<String>, allow_unverified: bool) -> AppResult<ToolInstall> {
    let _guard = BusyGuard::take(&state, &id)?;
    not_running(&state, &id)?;
    let p = PathBuf::from(&path);
    emit(&app, &id, "verify", 0, 0);
    let check = tokio::task::block_in_place(|| check_local_package(&state, &id, &p))?;
    match check.verdict {
        "mismatch" => return Err(AppError::new("digest_mismatch", check.asset_name)),
        "unknown" if !allow_unverified => return Err(AppError::new("unverified", check.asset_name)),
        _ => {}
    }
    let version = check.version.or(version).unwrap_or_else(|| unknown_version(&check.sha256));
    finish_install(&app, &state, &id, version, check.asset_name, p, check.sha256, check.verdict == "verified").await
}

/// `COYPU.exe` does not say its version, and without release information nothing else does. The checksum tells
/// two such files apart, and every published version counts as newer.
fn unknown_version(sha256: &str) -> String {
    format!("file-{}", &sha256[..8])
}

/// Remove a tool from the disk and from the list. If a version is in use, everything stays in both.
fn uninstall(state: &AppState, paths: &Paths, tool: &Tool) -> AppResult<()> {
    let Some(installed) = state.manifest.lock().unwrap().tools.get(&tool.id).cloned() else { return Ok(()) };
    install::remove_tool(&paths.tools, &tool.id, &installed)?;
    state.manifest.lock().unwrap().tools.remove(&tool.id);
    state.save_manifest()
}

#[tauri::command]
async fn uninstall_tool(state: State<'_, AppState>, id: String) -> AppResult<()> {
    let _guard = BusyGuard::take(&state, &id)?;
    not_running(&state, &id)?;
    let tool = catalog::tool(&id).ok_or_else(|| AppError::new("unknown_tool", id.clone()))?;
    let paths = state.paths()?;
    uninstall(&state, &paths, tool)
}

/// Switch back to another installed version (roll back after a bad update).
#[tauri::command]
fn activate_version(state: State<'_, AppState>, id: String, version: String) -> AppResult<ToolInstall> {
    let inst = {
        let mut manifest = state.manifest.lock().unwrap();
        let entry = manifest.tools.get_mut(&id).ok_or_else(|| AppError::new("not_installed", id.clone()))?;
        if !entry.versions.iter().any(|v| v.version == version) {
            return Err(AppError::new("not_installed", version));
        }
        entry.active = Some(version);
        entry.clone()
    };
    state.save_manifest()?;
    Ok(inst)
}

// ------------------------------------------------------------------ launching

#[tauri::command]
fn launch_tool(state: State<'_, AppState>, id: String, file: Option<String>) -> AppResult<()> {
    let tool = catalog::tool(&id).ok_or_else(|| AppError::new("unknown_tool", id.clone()))?;
    let installed = state.manifest.lock().unwrap().tools.get(&id).and_then(|i| i.active_version().map(|v| v.path.clone()));
    let paths = state.paths()?;
    workspace::ensure(&paths)?;
    let child = match installed {
        Some(install_dir) => launch::start(tool, &install_dir, &paths)?,
        None => {
            let checkout = state.settings.lock().unwrap().dev_checkouts.get(&id).cloned();
            match (checkout, &tool.dev_launch) {
                (Some(dir), Some(_)) => launch::start_dev(tool, &dir, file.as_deref().map(Path::new))?,
                (None, Some(_)) => return Err(AppError::new("no_checkout", id)),
                _ => return Err(AppError::new("not_installed", id)),
            }
        }
    };
    state.running.lock().unwrap().insert(id, child);
    Ok(())
}

#[tauri::command]
fn running_tools(state: State<'_, AppState>) -> Vec<String> {
    let mut running = state.running.lock().unwrap();
    running.retain(|_, child| matches!(child.try_wait(), Ok(None)));
    running.keys().cloned().collect()
}

// ------------------------------------------------------------------ workspace, files, folders

#[tauri::command]
fn ensure_workspace(state: State<'_, AppState>) -> AppResult<String> {
    let paths = state.paths()?;
    workspace::ensure(&paths)?;
    Ok(paths.workspace.display().to_string())
}

#[tauri::command]
async fn folders(state: State<'_, AppState>) -> AppResult<Vec<workspace::FolderInfo>> {
    let paths = state.paths()?;
    let manifest = state.manifest.lock().unwrap().clone();
    Ok(tokio::task::spawn_blocking(move || workspace::folders(&paths, &manifest)).await?)
}

#[tauri::command]
async fn scan_workspace(state: State<'_, AppState>) -> AppResult<Vec<workspace::WorkspaceFile>> {
    let paths = state.paths()?;
    Ok(tokio::task::spawn_blocking(move || workspace::scan(&paths, 2000)).await?)
}

#[tauri::command]
async fn preview_file(path: String) -> AppResult<preview::Preview> {
    tokio::task::spawn_blocking(move || preview::preview(Path::new(&path))).await?
}

#[tauri::command]
fn send_to_karto(state: State<'_, AppState>, path: String) -> AppResult<String> {
    let paths = state.paths()?;
    workspace::ensure(&paths)?;
    Ok(workspace::send_to_karto(&paths, Path::new(&path))?.display().to_string())
}

#[tauri::command]
fn open_folder(path: String) -> AppResult<()> {
    let p = PathBuf::from(&path);
    // Only folders: handing a file path to the shell could start a program
    if !p.is_dir() {
        return Err(AppError::new("not_a_folder", path));
    }
    launch::open_folder(&p)
}

#[tauri::command]
fn reveal_file(path: String) -> AppResult<()> {
    let p = PathBuf::from(&path);
    if !p.is_file() {
        return Err(AppError::new("not_a_file", path));
    }
    launch::reveal(&p)
}

#[tauri::command]
fn open_file(path: String) -> AppResult<()> {
    let p = PathBuf::from(&path);
    if !p.is_file() || !workspace::is_openable(&p) {
        return Err(AppError::new("not_openable", path));
    }
    open::that_detached(&p).map_err(AppError::from)
}

#[tauri::command]
fn open_url(url: String) -> AppResult<()> {
    if !launch::url_allowed(&url) {
        return Err(AppError::new("url_not_allowed", url));
    }
    open::that_detached(&url).map_err(AppError::from)
}

#[tauri::command]
async fn clear_downloads(state: State<'_, AppState>) -> AppResult<u64> {
    let paths = state.paths()?;
    if !state.busy.lock().unwrap().is_empty() {
        return Err(AppError::new("busy", "an installation is running"));
    }
    let dir = paths.downloads.clone();
    tokio::task::spawn_blocking(move || {
        let mut budget = 100_000;
        let (bytes, _) = install::dir_size(&dir, &mut budget);
        if dir.is_dir() {
            std::fs::remove_dir_all(&dir)?;
        }
        Ok(bytes)
    })
    .await?
}

/// Delete everything the launcher itself stored (settings, manifest, caches and, if asked, the installed
/// tools). The workspace with the user's own files is never touched.
#[tauri::command]
fn reset_launcher(state: State<'_, AppState>, remove_tools: bool) -> AppResult<()> {
    if !state.busy.lock().unwrap().is_empty() {
        return Err(AppError::new("busy", "an installation is running"));
    }
    let paths = state.paths()?;
    if remove_tools {
        // Asked for every tool first, so that nothing is removed when one of them is in use
        for tool in &catalog().tools {
            not_running(&state, &tool.id)?;
            if state.manifest.lock().unwrap().tools.get(&tool.id).is_some_and(|i| install::tool_runs(&paths.tools, &tool.id, i)) {
                return Err(AppError::new("running", tool.id.clone()));
            }
        }
        for tool in &catalog().tools {
            uninstall(&state, &paths, tool)?;
        }
        state.manifest.lock().unwrap().tools.clear();
    }
    for f in [paths.settings_file(), paths.release_cache_file()] {
        let _ = std::fs::remove_file(f);
    }
    if remove_tools {
        let _ = std::fs::remove_file(paths.manifest_file());
    }
    let _ = std::fs::remove_dir_all(&paths.downloads);
    // Tools that stay installed can be removed later only if the launcher still knows their folder
    let tools_dir = if remove_tools { None } else { state.settings.lock().unwrap().tools_dir.clone() };
    let settings = Settings { tools_dir, ..Settings::default() };
    if settings.tools_dir.is_some() {
        settings::write_json_atomic(&paths.settings_file(), &settings)?;
    }
    *state.settings.lock().unwrap() = settings;
    state.releases.lock().unwrap().clear();
    Ok(())
}

pub fn run() {
    let settings = settings::load_settings();
    let paths = Paths::resolve(&settings).ok();
    let manifest = paths.as_ref().and_then(|p| settings::read_json::<Manifest>(&p.manifest_file())).unwrap_or_default();
    let releases = paths.as_ref().and_then(|p| settings::read_json::<ReleaseCache>(&p.release_cache_file())).unwrap_or_default();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState {
            settings: Mutex::new(settings),
            manifest: Mutex::new(manifest),
            releases: Mutex::new(releases),
            running: Mutex::new(HashMap::new()),
            busy: Mutex::new(HashSet::new()),
            http: github::client(),
        })
        .invoke_handler(tauri::generate_handler![
            app_info,
            save_settings,
            cached_releases,
            check_releases,
            install_tool,
            check_package_file,
            install_from_file,
            uninstall_tool,
            activate_version,
            launch_tool,
            running_tools,
            ensure_workspace,
            folders,
            scan_workspace,
            preview_file,
            send_to_karto,
            open_folder,
            reveal_file,
            open_file,
            open_url,
            clear_downloads,
            reset_launcher,
        ])
        .run(tauri::generate_context!())
        .expect("error while running the COYPU Launcher");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn state() -> AppState {
        AppState {
            settings: Mutex::new(Settings::default()),
            manifest: Mutex::new(Manifest::default()),
            releases: Mutex::new(ReleaseCache::default()),
            running: Mutex::new(HashMap::new()),
            busy: Mutex::new(HashSet::new()),
            http: github::client(),
        }
    }

    #[test]
    fn app_info_takes_one_lock_at_a_time() {
        // Regression: the settings guard used to outlive its field and deadlock against `paths()`
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let s = state();
            let _ = tx.send(app_info_of(&s).map(|i| i.consent_version));
        });
        let got = rx.recv_timeout(std::time::Duration::from_secs(5)).expect("app_info_of deadlocked");
        assert_eq!(got.unwrap(), settings::CONSENT_VERSION);
    }

    #[test]
    fn a_file_without_a_version_gets_one_that_every_release_replaces() {
        let v = unknown_version(&"ab".repeat(32));
        assert_eq!(install::safe_version(&v).unwrap(), "file-abababab");
    }

    #[test]
    fn a_running_tool_is_not_replaced() {
        let s = state();
        assert!(not_running(&s, "coypu").is_ok());
        let (program, args) = if cfg!(windows) { ("ping", ["-n", "60", "127.0.0.1"].as_slice()) } else { ("sleep", ["60"].as_slice()) };
        let child = std::process::Command::new(program).args(args).stdout(std::process::Stdio::null()).spawn().unwrap();
        s.running.lock().unwrap().insert("coypu".into(), child);
        assert_eq!(not_running(&s, "coypu").unwrap_err().code, "running");
        let mut child = s.running.lock().unwrap().remove("coypu").unwrap();
        child.kill().unwrap();
        child.wait().unwrap();
        s.running.lock().unwrap().insert("coypu".into(), child);
        assert!(not_running(&s, "coypu").is_ok(), "a program that ended is not in the way");
    }
}
