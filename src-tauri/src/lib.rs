//! COYPU Launcher: installs, updates, connects and starts the COYPU railway tools.

mod builder;
mod catalog;
mod error;
mod github;
mod install;
mod launch;
mod preview;
mod process;
mod project;
mod settings;
mod sqlite;
mod workspace;

use catalog::{catalog, Catalog, Tool, ToolStatus};
use error::{AppError, AppResult};
use github::{CacheEntry, ReleaseCache, ReleaseStatus};
use serde::Serialize;
use settings::{InstalledVersion, Manifest, Paths, RecentProject, Settings, ToolInstall};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::process::Child;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, State, Theme};

pub struct AppState {
    settings: Mutex<Settings>,
    manifest: Mutex<Manifest>,
    releases: Mutex<ReleaseCache>,
    running: Mutex<HashMap<String, Child>>,
    busy: Mutex<HashSet<String>>,
    projects: Mutex<Vec<RecentProject>>,
    /// One change of a project at a time in this window
    project_change: Mutex<()>,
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

/// The frame of the window goes with the interface. `auto` leaves both to the operating system.
fn window_theme(settings: &Settings) -> Option<Theme> {
    match settings.theme.as_str() {
        "light" | "paper" | "contrast" => Some(Theme::Light),
        "dark" => Some(Theme::Dark),
        _ => None,
    }
}

#[tauri::command]
fn save_settings(app: AppHandle, state: State<'_, AppState>, settings: Settings) -> AppResult<AppInfo> {
    let settings = settings.sanitize();
    let old = state.paths()?;
    let new = Paths::resolve(&settings)?;
    if (&old.workspace, &old.tools) != (&new.workspace, &new.tools) {
        new.check_separate()?;
    }
    settings::write_json_atomic(&new.settings_file(), &settings)?;
    if state.settings.lock().unwrap().theme != settings.theme {
        app.set_theme(window_theme(&settings));
    }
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
fn launch_tool(state: State<'_, AppState>, id: String, file: Option<String>, read_only: bool) -> AppResult<()> {
    start_tool(&state, id, file.as_deref().map(Path::new), read_only)
}

fn start_tool(state: &AppState, id: String, file: Option<&Path>, read_only: bool) -> AppResult<()> {
    let tool = catalog::tool(&id).ok_or_else(|| AppError::new("unknown_tool", id.clone()))?;
    let installed = state.manifest.lock().unwrap().tools.get(&id).and_then(|i| i.active_version().map(|v| v.path.clone()));
    let paths = state.paths()?;
    workspace::ensure(&paths)?;
    let child = match installed {
        Some(install_dir) => launch::start(tool, &install_dir, &paths)?,
        None => {
            let checkout = state.settings.lock().unwrap().dev_checkouts.get(&id).cloned();
            match (checkout, &tool.dev_launch) {
                (Some(dir), Some(_)) => launch::start_dev(tool, &dir, file, read_only)?,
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

// ------------------------------------------------------------------ COYPU Builder

/// Ask the Builder in the source checkout for its version. Runs its program, so only when the user asks for it.
#[tauri::command]
async fn builder_version(state: State<'_, AppState>) -> AppResult<builder::Version> {
    let checkout = state.settings.lock().unwrap().dev_checkouts.get("builder").cloned().ok_or_else(|| AppError::new("no_checkout", "builder"))?;
    tokio::task::spawn_blocking(move || builder::version(&checkout)).await?
}

/// A project of Builder that was used lately and is still there.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct RecentInBuilder {
    path: String,
    name: String,
    folder: String,
    used_at: Option<String>,
    /// The file in a project of the launcher that this is
    container: Option<Place>,
}

#[derive(Debug, Serialize)]
struct Place {
    project: String,
    name: String,
    id: String,
}

/// A drive that is not connected can take long to answer; its files are then left out.
const DRIVE_TIME: std::time::Duration = std::time::Duration::from_secs(3);

/// The recent projects of Builder that are still there. The list is only read and never kept or sent.
#[tauri::command]
async fn builder_recent(state: State<'_, AppState>) -> AppResult<Vec<RecentInBuilder>> {
    let Some(file) = builder::recent_file(state.paths()?.local.as_deref()) else { return Ok(vec![]) };
    let list = tokio::task::spawn_blocking(move || builder::recent(&file)).await??;
    let projects = state.projects.lock().unwrap().clone();
    let looks = list.into_iter().map(|r| {
        let projects = projects.clone();
        tokio::time::timeout(DRIVE_TIME, tokio::task::spawn_blocking(move || look_at(r, &projects)))
    });
    let found = futures_util::future::join_all(looks).await;
    Ok(found.into_iter().filter_map(|r| r.ok()?.ok()?).collect())
}

fn look_at(r: builder::Recent, projects: &[RecentProject]) -> Option<RecentInBuilder> {
    if !r.path.is_file() {
        return None;
    }
    let container = projects.iter().find_map(|p| {
        let id = project::container_at(&p.path, &builder::below(&p.path, &r.path)?).ok()??;
        Some(Place { project: p.path.display().to_string(), name: p.name.clone(), id })
    });
    Some(RecentInBuilder {
        path: r.path.display().to_string(),
        name: r.path.file_name()?.to_string_lossy().into_owned(),
        folder: r.path.parent()?.display().to_string(),
        used_at: r.used_at,
        container,
    })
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

// ------------------------------------------------------------------ projects

/// The folder of a project that was opened before. The interface cannot name any other folder.
fn known_project(state: &AppState, path: &str) -> AppResult<PathBuf> {
    let wanted = Path::new(path);
    let projects = state.projects.lock().unwrap();
    projects.iter().find(|p| p.path == wanted).map(|p| p.path.clone()).ok_or_else(|| AppError::new("path_not_allowed", path.to_string()))
}

fn save_projects(state: &AppState) -> AppResult<()> {
    let list = state.projects.lock().unwrap().clone();
    settings::write_json_atomic(&state.paths()?.projects_file(), &list)
}

fn author(state: &AppState) -> String {
    state.settings.lock().unwrap().author_name.clone()
}

/// Read a project, off the UI thread: it can lie on a slow network drive.
async fn reading<T: Send + 'static>(state: &AppState, path: &str, f: impl FnOnce(&Path) -> AppResult<T> + Send + 'static) -> AppResult<T> {
    let root = known_project(state, path)?;
    tokio::task::spawn_blocking(move || f(&root)).await?
}

/// Change a project, then return its new state.
fn changing(state: &AppState, path: &str, f: impl FnOnce(&Path, &str) -> AppResult<()>) -> AppResult<project::ProjectView> {
    let root = known_project(state, path)?;
    let author = author(state);
    tokio::task::block_in_place(|| {
        let _one = state.project_change.lock().unwrap_or_else(|e| e.into_inner());
        f(&root, &author)?;
        project::load(&root)
    })
}

/// The list as it was saved. Whether a folder can be reached shows when it is opened: a network drive that
/// does not answer must not hold up the list.
#[tauri::command]
fn projects(state: State<'_, AppState>) -> Vec<RecentProject> {
    state.projects.lock().unwrap().clone()
}

/// Open a project folder the user chose, and remember it.
fn remember(state: &AppState, root: &Path) -> AppResult<project::ProjectView> {
    project::open(root)?;
    let view = project::load(root)?;
    settings::remember_project(&mut state.projects.lock().unwrap(), RecentProject { path: root.to_path_buf(), name: view.info.name.clone(), opened_at: now_iso() });
    save_projects(state)?;
    Ok(view)
}

#[tauri::command]
async fn project_open(state: State<'_, AppState>, path: String) -> AppResult<project::ProjectView> {
    let root = PathBuf::from(&path);
    if !root.is_absolute() {
        return Err(AppError::new("path_not_allowed", path));
    }
    tokio::task::block_in_place(|| remember(&state, &root))
}

#[tauri::command]
async fn project_create(state: State<'_, AppState>, parent: String, info: project::Info) -> AppResult<project::ProjectView> {
    let author = author(&state);
    tokio::task::block_in_place(|| {
        stays(&state, Path::new(&parent))?;
        remember(&state, &project::create(Path::new(&parent), &info, &author)?)
    })
}

/// Whether what the user puts into a folder stays there. The launcher deletes the download cache and the
/// versions of the tools with everything in them.
fn stays(state: &AppState, folder: &Path) -> AppResult<()> {
    let mut deleted = vec![state.paths()?.downloads];
    deleted.extend(state.manifest.lock().unwrap().tools.values().flat_map(|t| t.versions.iter().map(|v| v.path.clone())));
    if deleted.iter().any(|d| settings::contains(d, folder)) {
        return Err(AppError::new("folders_overlap", folder.display().to_string()));
    }
    Ok(())
}

/// Take a project off the list. Its folder stays as it is.
#[tauri::command]
fn project_forget(state: State<'_, AppState>, path: String) -> AppResult<()> {
    state.projects.lock().unwrap().retain(|p| p.path != Path::new(&path));
    save_projects(&state)
}

#[tauri::command]
async fn project_load(state: State<'_, AppState>, path: String) -> AppResult<project::ProjectView> {
    reading(&state, &path, project::load).await
}

#[tauri::command]
async fn project_verify(state: State<'_, AppState>, path: String) -> AppResult<project::Verification> {
    reading(&state, &path, project::verify).await
}

#[tauri::command]
async fn project_configure(state: State<'_, AppState>, path: String, heads: Vec<String>, info: project::Info) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::configure(root, author, &heads, &info))
}

#[tauri::command]
async fn project_inspect_file(state: State<'_, AppState>, path: String, file: String, container: Option<String>) -> AppResult<project::FileFacts> {
    reading(&state, &path, move |root| project::inspect(root, Path::new(&file), container.as_deref())).await
}

#[tauri::command]
async fn container_register(state: State<'_, AppState>, path: String, registration: project::Registration) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::register(root, author, &registration).map(|_| ()))
}

#[tauri::command]
async fn container_record(state: State<'_, AppState>, path: String, id: String, heads: Vec<String>, recording: project::Recording) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::record(root, author, &id, &heads, &recording))
}

#[tauri::command]
async fn container_describe(state: State<'_, AppState>, path: String, id: String, heads: Vec<String>, title: String, description: String, author: String) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, me| project::describe(root, me, &id, &heads, &title, &description, &author))
}

#[tauri::command]
async fn container_rename(state: State<'_, AppState>, path: String, id: String, heads: Vec<String>, fields: BTreeMap<String, String>) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::rename(root, author, &id, &heads, &fields))
}

#[tauri::command]
async fn container_check(state: State<'_, AppState>, path: String, id: String, to: project::MoveTarget, person: String) -> AppResult<Vec<project::Finding>> {
    reading(&state, &path, move |root| project::check(root, &id, to, &person)).await
}

#[tauri::command]
async fn container_move(state: State<'_, AppState>, path: String, id: String, heads: Vec<String>, request: project::MoveRequest) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::advance(root, author, &id, &heads, &request))
}

#[tauri::command]
async fn container_resolve(state: State<'_, AppState>, path: String, id: String, heads: Vec<String>, chosen: String) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::resolve(root, author, &id, &heads, &chosen))
}

#[tauri::command]
async fn container_working(state: State<'_, AppState>, path: String, id: String) -> AppResult<project::WorkingView> {
    reading(&state, &path, move |root| project::working(root, &id)).await
}

/// Put copies of shared or published revisions together for somebody. Nothing is sent.
#[tauri::command]
async fn transmittal_issue(state: State<'_, AppState>, path: String, request: project::TransmittalRequest) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::issue(root, author, &request).map(|_| ()))
}

#[tauri::command]
async fn transmittal_receipt(state: State<'_, AppState>, path: String, id: String, person: String, date: String, note: String) -> AppResult<project::ProjectView> {
    changing(&state, &path, |root, author| project::receive(root, author, &id, &person, &date, &note))
}

/// Show the ZIP or the folder of a transmittal in the file manager.
#[tauri::command]
async fn transmittal_reveal(state: State<'_, AppState>, path: String, id: String) -> AppResult<()> {
    launch::reveal(&reading(&state, &path, move |root| project::place(root, &id)).await?)
}

/// Compare a folder that somebody handed over with its list.
#[tauri::command]
async fn transmittal_inspect(state: State<'_, AppState>, path: String, folder: String) -> AppResult<project::Received> {
    reading(&state, &path, move |root| project::inspect_received(root, Path::new(&folder))).await
}

/// Start COYPU Builder with the working file of a container, or with a recorded version of it for reading only.
#[tauri::command]
async fn container_open_in_builder(state: State<'_, AppState>, path: String, id: String, version: Option<String>) -> AppResult<()> {
    if let Some(v) = version {
        let file = reading(&state, &path, move |root| project::version_to_view(root, &id, &v)).await?;
        return start_tool(&state, "builder".into(), Some(&file), true);
    }
    let (file, type_key) = reading(&state, &path, move |root| project::working_file(root, &id)).await?;
    let opens = catalog::tool("builder").and_then(|t| t.dev_launch.as_ref()).is_some_and(|d| d.file_types.contains(&type_key));
    if !opens {
        return Err(AppError::new("not_openable", type_key));
    }
    start_tool(&state, "builder".into(), Some(&file), false)
}

/// Show a recorded version, or the working file, in the file manager.
#[tauri::command]
async fn container_reveal(state: State<'_, AppState>, path: String, id: String, version: Option<String>) -> AppResult<()> {
    let file = reading(&state, &path, move |root| match version {
        Some(v) => project::version_file(root, &id, &v),
        None => project::working_file(root, &id).map(|(p, _)| p),
    })
    .await?;
    launch::reveal(&file)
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
fn reset_launcher(app: AppHandle, state: State<'_, AppState>, remove_tools: bool) -> AppResult<()> {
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
    for f in [paths.settings_file(), paths.release_cache_file(), paths.projects_file()] {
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
    app.set_theme(window_theme(&settings));
    *state.settings.lock().unwrap() = settings;
    state.releases.lock().unwrap().clear();
    state.projects.lock().unwrap().clear();
    Ok(())
}

pub fn run() {
    let settings = settings::load_settings();
    let theme = window_theme(&settings);
    let paths = Paths::resolve(&settings).ok();
    let manifest = paths.as_ref().and_then(|p| settings::read_json::<Manifest>(&p.manifest_file())).unwrap_or_default();
    let releases = paths.as_ref().and_then(|p| settings::read_json::<ReleaseCache>(&p.release_cache_file())).unwrap_or_default();

    let recent_projects = paths.as_ref().and_then(|p| settings::read_json::<Vec<RecentProject>>(&p.projects_file())).unwrap_or_default();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(move |app| {
            app.set_theme(theme);
            Ok(())
        })
        .manage(AppState {
            settings: Mutex::new(settings),
            manifest: Mutex::new(manifest),
            releases: Mutex::new(releases),
            running: Mutex::new(HashMap::new()),
            busy: Mutex::new(HashSet::new()),
            projects: Mutex::new(recent_projects),
            project_change: Mutex::new(()),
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
            builder_version,
            builder_recent,
            ensure_workspace,
            folders,
            scan_workspace,
            preview_file,
            send_to_karto,
            projects,
            project_open,
            project_create,
            project_forget,
            project_load,
            project_verify,
            project_configure,
            project_inspect_file,
            container_register,
            container_record,
            container_describe,
            container_rename,
            container_check,
            container_move,
            container_resolve,
            container_working,
            container_open_in_builder,
            container_reveal,
            transmittal_issue,
            transmittal_receipt,
            transmittal_reveal,
            transmittal_inspect,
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
            projects: Mutex::new(Vec::new()),
            project_change: Mutex::new(()),
            http: github::client(),
        }
    }

    #[test]
    fn only_opened_projects_can_be_used() {
        let s = state();
        assert_eq!(known_project(&s, "/").unwrap_err().code, "path_not_allowed");
        let p = RecentProject { path: PathBuf::from("/data/demo"), name: "Demo".into(), opened_at: String::new() };
        settings::remember_project(&mut s.projects.lock().unwrap(), p);
        assert!(known_project(&s, "/data/demo").is_ok());
        assert!(known_project(&s, "/data/demo/../other").is_err());
    }

    #[test]
    fn no_project_is_made_where_the_launcher_deletes() {
        let s = state();
        let tools = tempfile::tempdir().unwrap();
        let version = tools.path().join("coypu/0.4.0");
        std::fs::create_dir_all(&version).unwrap();
        let v = InstalledVersion { version: "0.4.0".into(), path: version.clone(), installed_at: String::new(), asset: String::new(), sha256: String::new(), verified: true };
        s.manifest.lock().unwrap().tools.insert("coypu".into(), ToolInstall { active: None, versions: vec![v] });
        for folder in [version.join("My projects"), version, s.paths().unwrap().downloads.join("a")] {
            assert_eq!(stays(&s, &folder).unwrap_err().code, "folders_overlap", "{}", folder.display());
        }
        // Beside the versions nothing is deleted
        assert!(stays(&s, &tools.path().join("coypu")).is_ok());
    }

    #[test]
    fn a_recent_project_of_builder_leads_to_its_place() {
        let t = tempfile::tempdir().unwrap();
        let info = project::Info { name: "Demo".into(), code: "T092".into(), description: String::new(), pattern: "{project}-{type}-{number:4}".into() };
        let root = project::create(t.path(), &info, "Ann").unwrap();
        let demo = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/demo.coypub");
        let r = project::Registration { file: demo.clone(), fields: [("type".to_string(), "M3".to_string()), ("number".to_string(), "1".to_string())].into(), title: "Model".into(), description: String::new(), author: "Ann".into(), note: String::new(), sources: vec![] };
        let id = project::register(&root, "Ann", &r).unwrap();
        // The first one is on a drive that is gone
        let projects = [t.path().join("gone"), root.clone()].map(|path| RecentProject { path, name: "Demo".into(), opened_at: String::new() });
        let look = |path: PathBuf| look_at(builder::Recent { path, used_at: None }, &projects);
        let inside = look(project::working_file(&root, &id).unwrap().0).unwrap().container.unwrap();
        assert_eq!((inside.project, inside.id), (root.display().to_string(), id));
        let outside = look(demo).unwrap();
        assert!(outside.container.is_none() && outside.name == "demo.coypub" && outside.folder.ends_with("fixtures"));
        assert!(look(t.path().join("gone/a.coypub")).is_none(), "a file that is gone is not offered");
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
