//! Downloading, verifying and unpacking tool packages.
//!
//! Every package is checked against the SHA-256 digest GitHub publishes for the release asset before
//! anything is unpacked. Archives are unpacked into a staging folder with path-traversal, link and
//! size checks, then moved into place in one rename.

use crate::catalog::{AssetKind, Tool};
use crate::error::{AppError, AppResult};
use crate::settings::{InstalledVersion, ToolInstall};
use futures_util::StreamExt;
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use tokio::io::AsyncWriteExt;

const MAX_ENTRIES: usize = 200_000;
const MAX_UNPACKED_BYTES: u64 = 16 * 1024 * 1024 * 1024;
const MAX_DOWNLOAD_BYTES: u64 = 4 * 1024 * 1024 * 1024;

pub fn sha256_file(path: &Path) -> AppResult<String> {
    let mut file = fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; 1 << 20];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

/// Stream `url` into `dest`, hashing on the fly. Returns the SHA-256 (hex) of what was written.
pub async fn download(
    client: &reqwest::Client,
    url: &str,
    dest: &Path,
    expected_size: u64,
    mut progress: impl FnMut(u64, u64),
) -> AppResult<String> {
    crate::github::check_download_url(url)?;
    if expected_size > MAX_DOWNLOAD_BYTES {
        return Err(AppError::new("too_large", "package is larger than the launcher accepts"));
    }
    if let Some(dir) = dest.parent() {
        tokio::fs::create_dir_all(dir).await?;
    }
    let resp = client.get(url).send().await?.error_for_status()?;
    let mut file = tokio::fs::File::create(dest).await?;
    let mut hasher = Sha256::new();
    let mut received: u64 = 0;
    let mut stream = resp.bytes_stream();
    let mut last_report = 0u64;
    while let Some(chunk) = stream.next().await {
        let chunk = chunk?;
        received += chunk.len() as u64;
        if received > expected_size {
            drop(file);
            let _ = tokio::fs::remove_file(dest).await;
            return Err(AppError::new("size_mismatch", "the download is larger than announced"));
        }
        hasher.update(&chunk);
        file.write_all(&chunk).await?;
        if received - last_report >= 512 * 1024 || received == expected_size {
            progress(received, expected_size);
            last_report = received;
        }
    }
    file.flush().await?;
    drop(file);
    if received != expected_size {
        let _ = tokio::fs::remove_file(dest).await;
        return Err(AppError::new("size_mismatch", format!("received {received} of {expected_size} bytes")));
    }
    Ok(hex::encode(hasher.finalize()))
}

/// Unpack a ZIP archive into `dest` (which must not exist yet). Rejects entries that would escape
/// `dest`, symbolic links, and archives that unpack to absurd sizes.
pub fn extract_zip(archive: &Path, dest: &Path) -> AppResult<u64> {
    let file = fs::File::open(archive)?;
    let mut zip = zip::ZipArchive::new(file)?;
    if zip.len() > MAX_ENTRIES {
        return Err(AppError::new("unsafe_archive", "too many entries"));
    }
    fs::create_dir_all(dest)?;
    let mut total: u64 = 0;
    for i in 0..zip.len() {
        let mut entry = zip.by_index(i)?;
        let raw = entry.name().map(|n| n.into_owned()).unwrap_or_default();
        let Some(rel) = safe_entry_path(&raw) else {
            return Err(AppError::new("unsafe_archive", format!("entry escapes the target folder: {raw}")));
        };
        if entry.is_symlink() {
            return Err(AppError::new("unsafe_archive", format!("symbolic link in archive: {raw}")));
        }
        let is_dir = entry.is_dir() || raw.ends_with('\\');
        let out = dest.join(&rel);
        if is_dir {
            fs::create_dir_all(&out)?;
            continue;
        }
        if let Some(parent) = out.parent() {
            fs::create_dir_all(parent)?;
        }
        let remaining = MAX_UNPACKED_BYTES.saturating_sub(total);
        let mut writer = fs::File::create(&out)?;
        let written = std::io::copy(&mut (&mut entry).take(remaining + 1), &mut writer)?;
        writer.flush()?;
        total += written;
        if total > MAX_UNPACKED_BYTES {
            return Err(AppError::new("unsafe_archive", "archive unpacks to more than 16 GiB"));
        }
    }
    Ok(total)
}

/// A relative path inside the target folder for a ZIP entry name, or `None` if the name could escape it.
/// Archives made on Windows may use `\\` as separator; both are accepted.
pub fn safe_entry_path(name: &str) -> Option<PathBuf> {
    let normalized = name.replace('\\', "/");
    if normalized.starts_with('/') || normalized.contains('\0') {
        return None;
    }
    let mut out = PathBuf::new();
    for part in normalized.split('/') {
        match part {
            "" | "." => continue,
            ".." => return None,
            p if p.contains(':') => return None,
            p => out.push(p),
        }
    }
    (!out.as_os_str().is_empty()).then_some(out)
}

/// Folder name for a version: only characters that are safe in every file system.
pub fn safe_version(v: &str) -> AppResult<String> {
    let v = v.trim().trim_start_matches('v');
    if v.is_empty() || v.len() > 40 || !v.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-') || v.starts_with('.') {
        return Err(AppError::new("bad_version", format!("unusable version '{v}'")));
    }
    Ok(v.to_string())
}

/// Put a verified package into `<tools_root>/<tool>/<version>` and carry user files over from the
/// previously active version. Returns the installation folder.
pub fn place_package(
    tool: &Tool,
    version: &str,
    asset_name: &str,
    payload: &Path,
    tools_root: &Path,
    previous: Option<&InstalledVersion>,
) -> AppResult<PathBuf> {
    let asset = tool.asset.as_ref().ok_or_else(|| AppError::new("not_installable", tool.id.clone()))?;
    let version = safe_version(version)?;
    let tool_root = tools_root.join(&tool.id);
    fs::create_dir_all(&tool_root)?;
    let staging = tool_root.join(format!(".staging-{version}"));
    let target = tool_root.join(&version);
    let replaced = tool_root.join(format!(".replaced-{version}"));
    // An earlier replacement was interrupted: the version that was moved aside is still the good one
    if replaced.exists() {
        if target.exists() {
            fs::remove_dir_all(&replaced)?;
        } else {
            fs::rename(&replaced, &target)?;
        }
    }
    if staging.exists() {
        fs::remove_dir_all(&staging)?;
    }
    let result = (|| -> AppResult<()> {
        match asset.kind {
            AssetKind::Zip => {
                extract_zip(payload, &staging)?;
            }
            AssetKind::Exe => {
                if asset_name.contains(['/', '\\']) || asset_name.starts_with('.') {
                    return Err(AppError::new("unsafe_archive", "unexpected file name"));
                }
                fs::create_dir_all(&staging)?;
                fs::copy(payload, staging.join(asset_name))?;
            }
        }
        if let Some(prev) = previous {
            carry_over(tool, &prev.path, &staging)?;
        }
        if runs_from(&target) {
            return Err(AppError::new("running", tool.id.clone()));
        }
        swap_in(&staging, &target, &replaced)
    })();
    if let Err(e) = result {
        let _ = fs::remove_dir_all(&staging);
        return Err(e);
    }
    Ok(target)
}

/// Put `staging` in the place of `target`. The present version is moved aside in one step and deleted only
/// when the new one is in place; if anything fails, it stays complete, with the settings and catalogues the
/// tool keeps there.
fn swap_in(staging: &Path, target: &Path, replaced: &Path) -> AppResult<()> {
    let had_one = target.exists();
    if had_one {
        fs::rename(target, replaced)?;
    }
    if let Err(e) = fs::rename(staging, target) {
        if had_one {
            fs::rename(replaced, target)?;
        }
        return Err(e.into());
    }
    if had_one {
        let _ = fs::remove_dir_all(replaced);
    }
    Ok(())
}

/// Whether a program in `dir` runs. Windows moves a folder even then, and only deleting it stops, when a part of
/// the files is gone. It does refuse to open a running program for writing, so that is tried first with every
/// file. Nothing is written.
fn runs_from(dir: &Path) -> bool {
    // ERROR_SHARING_VIOLATION on Windows, ETXTBSY elsewhere
    let busy = if cfg!(windows) { 32 } else { 26 };
    fs::read_dir(dir).into_iter().flatten().flatten().any(|e| match e.file_type() {
        Ok(t) if t.is_dir() => runs_from(&e.path()),
        Ok(t) if t.is_file() => fs::OpenOptions::new().write(true).open(e.path()).is_err_and(|e| e.raw_os_error() == Some(busy)),
        _ => false,
    })
}

/// Copy the files a tool writes next to its program (settings, catalogues) into a new version,
/// without overwriting anything the new package ships.
pub fn carry_over(tool: &Tool, from: &Path, to: &Path) -> AppResult<()> {
    for rel in &tool.carry_over {
        let rel_path = Path::new(rel);
        if rel_path.is_absolute() || rel_path.components().any(|c| matches!(c, std::path::Component::ParentDir)) {
            continue;
        }
        let src = join_rel(from, rel);
        if src.exists() {
            copy_missing(&src, &join_rel(to, rel))?;
        }
    }
    Ok(())
}

fn copy_missing(src: &Path, dst: &Path) -> AppResult<()> {
    let meta = fs::symlink_metadata(src)?;
    if meta.file_type().is_symlink() {
        return Ok(());
    }
    if meta.is_dir() {
        fs::create_dir_all(dst)?;
        for entry in fs::read_dir(src)? {
            let entry = entry?;
            copy_missing(&entry.path(), &dst.join(entry.file_name()))?;
        }
    } else if !dst.exists() {
        if let Some(parent) = dst.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::copy(src, dst)?;
    }
    Ok(())
}

/// Join a catalogue path written with `/` component by component, so Windows paths keep one separator
/// (cmd.exe and the scripts it runs expect backslashes).
pub fn join_rel(base: &Path, rel: &str) -> PathBuf {
    rel.split('/').filter(|c| !c.is_empty()).fold(base.to_path_buf(), |p, c| p.join(c))
}

/// The program to start inside an installation folder.
pub fn launch_target(tool: &Tool, install_dir: &Path) -> Option<PathBuf> {
    let spec = tool.launch.as_ref()?;
    for c in &spec.candidates {
        let p = join_rel(install_dir, c);
        if p.is_file() {
            return Some(p);
        }
    }
    find_file(install_dir, &spec.search, 3)
}

fn find_file(dir: &Path, name: &str, depth: u32) -> Option<PathBuf> {
    let entries: Vec<_> = fs::read_dir(dir).ok()?.flatten().collect();
    for e in &entries {
        if e.file_type().ok()?.is_file() && e.file_name().to_string_lossy().eq_ignore_ascii_case(name) {
            return Some(e.path());
        }
    }
    if depth == 0 {
        return None;
    }
    entries
        .iter()
        .filter(|e| e.file_type().map(|t| t.is_dir()).unwrap_or(false))
        .find_map(|e| find_file(&e.path(), name, depth - 1))
}

/// Record a new installation and decide which older versions to delete.
/// Returns the versions that should be removed.
pub fn register(install: &mut ToolInstall, new: InstalledVersion, keep_previous: bool) -> Vec<InstalledVersion> {
    let previous_active = install.active.clone();
    install.versions.retain(|v| v.version != new.version);
    install.active = Some(new.version.clone());
    install.versions.push(new);
    let keep: Vec<String> = install
        .versions
        .iter()
        .filter(|v| Some(&v.version) == install.active.as_ref() || (keep_previous && Some(&v.version) == previous_active.as_ref()))
        .map(|v| v.version.clone())
        .collect();
    let (kept, removed): (Vec<_>, Vec<_>) = install.versions.drain(..).partition(|v| keep.contains(&v.version));
    install.versions = kept;
    removed
}

/// Remove a folder only if it lies inside `root` (defence against a corrupted manifest).
fn remove_inside(root: &Path, dir: &Path) -> AppResult<()> {
    let root = fs::canonicalize(root)?;
    let Ok(dir) = fs::canonicalize(dir) else { return Ok(()) };
    if dir == root || !dir.starts_with(&root) {
        return Err(AppError::new("path_not_allowed", "refusing to delete outside the tools folder"));
    }
    fs::remove_dir_all(dir)?;
    Ok(())
}

/// The listed versions that are on the disk. A path outside the folder of the tool can come only from a damaged list.
fn on_disk<'a>(tool_root: &Path, versions: &'a [InstalledVersion]) -> Vec<&'a InstalledVersion> {
    versions.iter().filter(|v| v.path.parent() == Some(tool_root) && v.path.is_dir()).collect()
}

/// Where a version waits to be deleted. It is moved first, because a folder moves in one step or not at all.
fn aside(tool_root: &Path, v: &InstalledVersion) -> PathBuf {
    tool_root.join(format!(".removed-{}", v.version))
}

/// Delete what was moved aside, and the folder of the tool if nothing else is in it. The folder can hold
/// files of the user: `coypu` in a tools folder such as `Documents` is the workspace `COYPU` on Windows.
fn sweep(tools_root: &Path, tool_root: &Path) {
    for e in fs::read_dir(tool_root).into_iter().flatten().flatten() {
        let name = e.file_name().to_string_lossy().into_owned();
        if [".staging-", ".replaced-", ".removed-"].iter().any(|p| name.starts_with(p)) {
            let _ = remove_inside(tools_root, &e.path());
        }
    }
    let _ = fs::remove_dir(tool_root);
}

/// Remove old versions after an update, each one for itself. Returns the versions that are in use;
/// nothing in them is deleted.
pub fn remove_versions(tools_root: &Path, id: &str, versions: &[InstalledVersion]) -> Vec<InstalledVersion> {
    let tool_root = tools_root.join(id);
    let mut in_use = Vec::new();
    for v in on_disk(&tool_root, versions) {
        // The move is refused too when a program holds a file open or works in the folder
        if runs_from(&v.path) || fs::rename(&v.path, aside(&tool_root, v)).is_err() {
            in_use.push(v.clone());
        }
    }
    sweep(tools_root, &tool_root);
    in_use
}

/// Whether a version of the tool runs, also one that was not started by the launcher.
pub fn tool_runs(tools_root: &Path, id: &str, install: &ToolInstall) -> bool {
    on_disk(&tools_root.join(id), &install.versions).iter().any(|v| runs_from(&v.path))
}

/// Uninstall a tool: every version goes, or none if one of them is in use. Without that, an old version that
/// still runs would stay, and the active one would be gone with the settings and catalogues kept in it.
pub fn remove_tool(tools_root: &Path, id: &str, install: &ToolInstall) -> AppResult<()> {
    let in_use = || AppError::new("running", id);
    if tool_runs(tools_root, id, install) {
        return Err(in_use());
    }
    let tool_root = tools_root.join(id);
    let mut versions = on_disk(&tool_root, &install.versions);
    // The active version goes last, so it never has to be moved back
    versions.sort_by_key(|v| Some(&v.version) == install.active.as_ref());
    for (i, v) in versions.iter().enumerate() {
        // What an earlier removal could not delete would be in the way
        let _ = remove_inside(tools_root, &aside(&tool_root, v));
        // Refused when a program holds a file open or works in the folder
        if fs::rename(&v.path, aside(&tool_root, v)).is_err() {
            for moved in &versions[..i] {
                fs::rename(aside(&tool_root, moved), &moved.path)?;
            }
            return Err(in_use());
        }
    }
    sweep(tools_root, &tool_root);
    Ok(())
}

pub fn dir_size(path: &Path, budget: &mut u32) -> (u64, u64) {
    let mut bytes = 0;
    let mut files = 0;
    let Ok(rd) = fs::read_dir(path) else { return (0, 0) };
    for e in rd.flatten() {
        if *budget == 0 {
            break;
        }
        *budget -= 1;
        let Ok(meta) = fs::symlink_metadata(e.path()) else { continue };
        if meta.is_dir() {
            let (b, f) = dir_size(&e.path(), budget);
            bytes += b;
            files += f;
        } else if meta.is_file() {
            bytes += meta.len();
            files += 1;
        }
    }
    (bytes, files)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::catalog::tool;
    use std::io::Write;
    use zip::write::SimpleFileOptions;

    fn make_zip(path: &Path, entries: &[(&str, &[u8])]) {
        let f = fs::File::create(path).unwrap();
        let mut z = zip::ZipWriter::new(f);
        for (name, data) in entries {
            z.start_file(*name, SimpleFileOptions::default()).unwrap();
            z.write_all(data).unwrap();
        }
        z.finish().unwrap();
    }

    #[test]
    fn extracts_a_normal_archive() {
        let t = tempfile::tempdir().unwrap();
        let zp = t.path().join("a.zip");
        make_zip(&zp, &[("COYPU Karto/Code/Karto.cmd", b"@echo off"), ("COYPU Karto/README.md", b"x")]);
        let out = t.path().join("out");
        let n = extract_zip(&zp, &out).unwrap();
        assert_eq!(n, 10);
        assert!(out.join("COYPU Karto/Code/Karto.cmd").is_file());
        let karto = tool("karto").unwrap();
        assert_eq!(launch_target(karto, &out).unwrap(), out.join("COYPU Karto/Code/Karto.cmd"));
    }

    #[test]
    fn rejects_path_traversal() {
        let t = tempfile::tempdir().unwrap();
        let zp = t.path().join("evil.zip");
        make_zip(&zp, &[("../../escaped.txt", b"x")]);
        let err = extract_zip(&zp, &t.path().join("out")).unwrap_err();
        assert_eq!(err.code, "unsafe_archive");
        assert!(!t.path().join("escaped.txt").exists());
    }

    #[test]
    fn windows_separators_are_normalised_and_escapes_refused() {
        assert_eq!(safe_entry_path("Coypu-Feeder\\Coypu-Feeder.exe"), Some(PathBuf::from("Coypu-Feeder").join("Coypu-Feeder.exe")));
        assert_eq!(safe_entry_path("a/./b"), Some(PathBuf::from("a").join("b")));
        for bad in ["..\\x", "a/../../x", "/etc/passwd", "\\x", "C:\\Windows\\x", "c:x", ""] {
            assert!(safe_entry_path(bad).is_none(), "{bad}");
        }
        let t = tempfile::tempdir().unwrap();
        let zp = t.path().join("win.zip");
        make_zip(&zp, &[("Coypu-Feeder\\_internal\\base.dll", b"x"), ("Coypu-Feeder\\Coypu-Feeder.exe", b"MZ")]);
        let out = t.path().join("out");
        extract_zip(&zp, &out).unwrap();
        let feeder = tool("feeder").unwrap();
        assert_eq!(launch_target(feeder, &out).unwrap(), out.join("Coypu-Feeder").join("Coypu-Feeder.exe"));
    }

    /// Optional check against a real release package: COYPU_ZIP_SAMPLE=<tool id>:<path to zip>
    #[test]
    fn real_package_if_configured() {
        let Ok(spec) = std::env::var("COYPU_ZIP_SAMPLE") else { return };
        let (id, path) = spec.split_once(':').unwrap();
        let t = tempfile::tempdir().unwrap();
        extract_zip(Path::new(path), &t.path().join("x")).unwrap();
        assert!(launch_target(tool(id).unwrap(), &t.path().join("x")).is_some());
    }

    #[test]
    fn version_names_are_restricted() {
        assert_eq!(safe_version("v1.3.0").unwrap(), "1.3.0");
        assert!(safe_version("../x").is_err());
        assert!(safe_version("1.0/../../x").is_err());
        assert!(safe_version("").is_err());
    }

    #[test]
    fn placing_a_package_carries_user_files_over() {
        let t = tempfile::tempdir().unwrap();
        let tools = t.path().join("Tools");
        let coypu = tool("coypu").unwrap();
        let exe = t.path().join("COYPU.exe");
        fs::write(&exe, b"v1").unwrap();
        let v1 = place_package(coypu, "0.3.0", "COYPU.exe", &exe, &tools, None).unwrap();
        fs::create_dir_all(v1.join("config")).unwrap();
        fs::write(v1.join("config/presets.json"), b"{}").unwrap();
        let prev = InstalledVersion {
            version: "0.3.0".into(),
            path: v1.clone(),
            installed_at: String::new(),
            asset: "COYPU.exe".into(),
            sha256: String::new(),
            verified: true,
        };
        fs::write(&exe, b"v2").unwrap();
        let v2 = place_package(coypu, "0.4.0", "COYPU.exe", &exe, &tools, Some(&prev)).unwrap();
        assert_eq!(fs::read(v2.join("COYPU.exe")).unwrap(), b"v2");
        assert!(v2.join("config/presets.json").is_file());
    }

    fn installed(version: &str, path: PathBuf) -> InstalledVersion {
        InstalledVersion { version: version.into(), path, installed_at: String::new(), asset: "COYPU.exe".into(), sha256: String::new(), verified: true }
    }

    /// A tool with these versions, the last one active.
    fn tool_with(versions: &[InstalledVersion]) -> ToolInstall {
        ToolInstall { active: versions.last().map(|v| v.version.clone()), versions: versions.to_vec() }
    }

    #[test]
    fn a_failed_replacement_keeps_the_installed_version() {
        let t = tempfile::tempdir().unwrap();
        let (staging, target, replaced) = (t.path().join("s"), t.path().join("1.0"), t.path().join("r"));
        fs::create_dir_all(target.join("vehicles")).unwrap();
        fs::write(target.join("vehicles/mine.json"), b"{}").unwrap();
        // No staging folder: the second step fails
        assert!(swap_in(&staging, &target, &replaced).is_err());
        assert!(target.join("vehicles/mine.json").is_file());
        assert!(!replaced.exists());
    }

    #[test]
    fn an_interrupted_replacement_is_undone_before_the_next_one() {
        let t = tempfile::tempdir().unwrap();
        let tools = t.path().join("Tools");
        let coypu = tool("coypu").unwrap();
        let exe = t.path().join("COYPU.exe");
        fs::write(&exe, b"new").unwrap();
        // The launcher stopped after it had moved the version aside
        let aside = tools.join("coypu/.replaced-0.3.0");
        fs::create_dir_all(aside.join("vehicles")).unwrap();
        fs::write(aside.join("vehicles/mine.json"), b"{}").unwrap();
        let prev = installed("0.3.0", tools.join("coypu/0.3.0"));
        let v = place_package(coypu, "0.3.0", "COYPU.exe", &exe, &tools, Some(&prev)).unwrap();
        assert_eq!(fs::read(v.join("COYPU.exe")).unwrap(), b"new");
        assert!(v.join("vehicles/mine.json").is_file());
        assert_eq!(fs::read_dir(tools.join("coypu")).unwrap().count(), 1, "nothing is left beside the version");
    }

    #[test]
    fn removing_a_tool_leaves_files_of_the_user() {
        let t = tempfile::tempdir().unwrap();
        // The tools folder is `Documents`, where the workspace is `COYPU`
        let docs = t.path().join("Documents");
        let workspace = docs.join(if cfg!(windows) { "COYPU" } else { "coypu" });
        fs::create_dir_all(workspace.join("Feeder")).unwrap();
        fs::write(workspace.join("Feeder/line.xml"), b"<LandXML/>").unwrap();
        let exe = t.path().join("COYPU.exe");
        fs::write(&exe, b"MZ").unwrap();
        let path = place_package(tool("coypu").unwrap(), "0.4.0", "COYPU.exe", &exe, &docs, None).unwrap();
        fs::create_dir_all(docs.join("coypu/.staging-0.5.0")).unwrap();
        // A path outside the folder of the tool can come only from a damaged list
        let elsewhere = installed("0.1.0", workspace.clone());
        remove_tool(&docs, "coypu", &tool_with(&[elsewhere, installed("0.4.0", path.clone())])).unwrap();
        assert!(!path.exists() && !docs.join("coypu/.staging-0.5.0").exists());
        assert!(workspace.join("Feeder/line.xml").is_file());
        // A folder with nothing else in it goes too
        let path = place_package(tool("feeder").unwrap(), "1", "x", &empty_zip(t.path()), &docs, None).unwrap();
        remove_tool(&docs, "feeder", &tool_with(&[installed("1", path)])).unwrap();
        assert!(!docs.join("feeder").exists());
    }

    #[test]
    fn a_tool_is_removed_whole_or_not_at_all() {
        let t = tempfile::tempdir().unwrap();
        let root = t.path().join("coypu");
        let versions = ["0.3.0", "0.4.0", "0.5.0"].map(|v| installed(v, root.join(v)));
        for v in &versions {
            fs::create_dir_all(v.path.join("vehicles")).unwrap();
            fs::write(v.path.join("vehicles/mine.json"), &v.version).unwrap();
        }
        // The active version need not be the newest one
        let tool = ToolInstall { active: Some("0.3.0".into()), versions: versions.to_vec() };
        for blocked in ["0.5.0", "0.3.0"] {
            // One version cannot be moved: another program works in its folder, or a file is in the way
            #[cfg(windows)]
            let mut program = start_waiting(&command_processor(), &root.join(blocked));
            #[cfg(not(windows))]
            let file = root.join(format!(".removed-{blocked}"));
            #[cfg(not(windows))]
            fs::write(&file, b"").unwrap();
            assert_eq!(remove_tool(t.path(), "coypu", &tool).unwrap_err().code, "running");
            for v in &versions {
                assert_eq!(fs::read_to_string(v.path.join("vehicles/mine.json")).unwrap(), v.version);
            }
            #[cfg(windows)]
            stop(&mut program);
            #[cfg(not(windows))]
            fs::remove_file(file).unwrap();
        }
        // The rest of an earlier removal is not in the way
        fs::create_dir_all(root.join(".removed-0.5.0/vehicles")).unwrap();
        remove_tool(t.path(), "coypu", &tool).unwrap();
        assert!(!root.exists());
    }

    /// Any program that waits: the command processor does until its input ends. It takes `/c` in its own path
    /// for a switch, so the path must have no `/`.
    #[cfg(windows)]
    fn command_processor() -> PathBuf {
        PathBuf::from(std::env::var_os("SystemRoot").unwrap()).join("System32").join("cmd.exe")
    }

    #[cfg(windows)]
    fn start_waiting(program: &Path, folder: &Path) -> std::process::Child {
        let (null, piped) = (std::process::Stdio::null, std::process::Stdio::piped);
        let mut child = std::process::Command::new(program).current_dir(folder).stdin(piped()).stdout(null()).stderr(null()).spawn().unwrap();
        std::thread::sleep(std::time::Duration::from_millis(500));
        assert!(child.try_wait().unwrap().is_none());
        child
    }

    #[cfg(windows)]
    fn stop(child: &mut std::process::Child) {
        child.kill().unwrap();
        child.wait().unwrap();
    }

    /// The tool was started outside the launcher, so the launcher does not know that it runs.
    #[cfg(windows)]
    #[test]
    fn a_program_in_use_loses_nothing() {
        let t = tempfile::tempdir().unwrap();
        let tools = t.path().join("Tools");
        let coypu = tool("coypu").unwrap();
        let v = installed("0.4.0", place_package(coypu, "0.4.0", "COYPU.exe", &command_processor(), &tools, None).unwrap());
        fs::create_dir_all(v.path.join("vehicles")).unwrap();
        fs::write(v.path.join("vehicles/mine.json"), b"{}").unwrap();
        let new = t.path().join("COYPU.exe");
        fs::write(&new, b"new").unwrap();
        // An update came while the old version was running
        let updated = installed("0.5.0", place_package(coypu, "0.5.0", "COYPU.exe", &new, &tools, Some(&v)).unwrap());
        let both = tool_with(&[v.clone(), updated.clone()]);
        // Windows itself refuses to move the folder only when the program also works in it
        for folder in [t.path(), v.path.as_path()] {
            let mut child = start_waiting(&v.path.join("COYPU.exe"), folder);
            assert_eq!(place_package(coypu, "0.4.0", "COYPU.exe", &new, &tools, Some(&v)).unwrap_err().code, "running");
            assert_eq!(remove_versions(&tools, "coypu", std::slice::from_ref(&v)).len(), 1);
            assert!(tool_runs(&tools, "coypu", &both));
            assert_eq!(remove_tool(&tools, "coypu", &both).unwrap_err().code, "running");
            for v in &both.versions {
                assert!(v.path.join("vehicles/mine.json").is_file() && v.path.join("COYPU.exe").is_file());
            }
            stop(&mut child);
        }
        assert!(remove_versions(&tools, "coypu", &[v]).is_empty());
        assert!(updated.path.join("vehicles/mine.json").is_file());
        remove_tool(&tools, "coypu", &both).unwrap();
        assert!(!tools.join("coypu").exists());
    }

    fn empty_zip(dir: &Path) -> PathBuf {
        let p = dir.join("empty.zip");
        make_zip(&p, &[("Coypu-Feeder.exe", b"MZ")]);
        p
    }

    #[test]
    fn register_keeps_only_the_previous_version() {
        let mk = |v: &str| InstalledVersion {
            version: v.into(),
            path: PathBuf::from(v),
            installed_at: String::new(),
            asset: String::new(),
            sha256: String::new(),
            verified: true,
        };
        let mut inst = ToolInstall::default();
        assert!(register(&mut inst, mk("1"), true).is_empty());
        assert!(register(&mut inst, mk("2"), true).is_empty());
        let removed = register(&mut inst, mk("3"), true);
        assert_eq!(removed.iter().map(|v| v.version.as_str()).collect::<Vec<_>>(), ["1"]);
        assert_eq!(inst.active.as_deref(), Some("3"));
        let removed = register(&mut inst, mk("4"), false);
        assert_eq!(removed.len(), 2);
        assert_eq!(inst.versions.len(), 1);
    }
}
