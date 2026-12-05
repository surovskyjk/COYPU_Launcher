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
        Ok(())
    })();
    if let Err(e) = result {
        let _ = fs::remove_dir_all(&staging);
        return Err(e);
    }
    let target = tool_root.join(&version);
    if target.exists() {
        fs::remove_dir_all(&target)?;
    }
    fs::rename(&staging, &target)?;
    Ok(target)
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
/// Returns the folders that should be removed.
pub fn register(install: &mut ToolInstall, new: InstalledVersion, keep_previous: bool) -> Vec<PathBuf> {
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
    removed.into_iter().map(|v| v.path).collect()
}

/// Remove a folder only if it lies inside `root` (defence against a corrupted manifest).
pub fn remove_inside(root: &Path, dir: &Path) -> AppResult<()> {
    let root = fs::canonicalize(root)?;
    let Ok(dir) = fs::canonicalize(dir) else { return Ok(()) };
    if dir == root || !dir.starts_with(&root) {
        return Err(AppError::new("path_not_allowed", "refusing to delete outside the tools folder"));
    }
    fs::remove_dir_all(dir)?;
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
        assert_eq!(removed, vec![PathBuf::from("1")]);
        assert_eq!(inst.active.as_deref(), Some("3"));
        let removed = register(&mut inst, mk("4"), false);
        assert_eq!(removed.len(), 2);
        assert_eq!(inst.versions.len(), 1);
    }
}
