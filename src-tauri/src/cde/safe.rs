//! File system access for the CDE. Every path the user interface or an imported file names is relative to
//! the project folder and resolved here: it cannot leave the project, pass through a symbolic link or use a
//! name Windows reserves. Files are never overwritten: shared and published copies are new files.

use crate::error::{AppError, AppResult};
use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};

const RESERVED: &[&str] = &[
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9", "LPT1", "LPT2", "LPT3", "LPT4",
    "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

/// One folder or file name that is safe on Windows, macOS and Linux.
pub fn is_safe_component(s: &str) -> bool {
    if s.is_empty() || s.len() > 120 || s == "." || s == ".." || s.ends_with(['.', ' ']) || s.starts_with(' ') {
        return false;
    }
    if s.chars().any(|c| c.is_control() || "<>:\"/\\|?*".contains(c)) {
        return false;
    }
    let stem = s.split('.').next().unwrap_or("").to_ascii_uppercase();
    !RESERVED.contains(&stem.as_str())
}

/// Make a string usable as a file name: unsafe characters become `_`.
pub fn safe_file_name(s: &str) -> String {
    let mut out: String = s
        .trim()
        .chars()
        .map(|c| if c.is_control() || "<>:\"/\\|?*".contains(c) { '_' } else { c })
        .take(120)
        .collect();
    while out.ends_with(['.', ' ']) {
        out.pop();
    }
    if !is_safe_component(&out) {
        out = format!("_{out}");
    }
    if !is_safe_component(&out) {
        out = "_".into();
    }
    out
}

/// Resolve a `/`-separated relative path inside `root`, refusing anything that could leave it.
pub fn resolve(root: &Path, rel: &str) -> AppResult<PathBuf> {
    let rel = rel.replace('\\', "/");
    if rel.is_empty() || rel.len() > 400 || rel.starts_with('/') {
        return Err(AppError::new("outside_project", rel));
    }
    let mut out = root.to_path_buf();
    for part in rel.split('/').filter(|p| !p.is_empty()) {
        if !is_safe_component(part) {
            return Err(AppError::new("outside_project", rel.clone()));
        }
        out.push(part);
        if fs::symlink_metadata(&out).map(|m| m.file_type().is_symlink()).unwrap_or(false) {
            return Err(AppError::new("symlink", rel.clone()));
        }
    }
    Ok(out)
}

/// The project-relative form (`/`-separated) of an absolute path that must lie inside `root`.
pub fn relative(root: &Path, abs: &Path) -> AppResult<String> {
    let root_c = fs::canonicalize(root)?;
    if fs::symlink_metadata(abs)?.file_type().is_symlink() {
        return Err(AppError::new("symlink", abs.display().to_string()));
    }
    let abs_c = fs::canonicalize(abs)?;
    let rel = abs_c.strip_prefix(&root_c).map_err(|_| AppError::new("outside_project", abs.display().to_string()))?;
    let parts: Vec<String> = rel
        .components()
        .map(|c| match c {
            Component::Normal(s) => Ok(s.to_string_lossy().into_owned()),
            _ => Err(AppError::new("outside_project", abs.display().to_string())),
        })
        .collect::<AppResult<_>>()?;
    if parts.is_empty() || parts.iter().any(|p| !is_safe_component(p)) {
        return Err(AppError::new("outside_project", abs.display().to_string()));
    }
    // Resolving it again also rejects symbolic links on the way
    resolve(root, &parts.join("/"))?;
    Ok(parts.join("/"))
}

/// Copy `src` to `dst`, which must not exist yet. Returns the SHA-256 of what was written.
pub fn copy_new(src: &Path, dst: &Path) -> AppResult<String> {
    use sha2::{Digest, Sha256};
    if let Some(dir) = dst.parent() {
        fs::create_dir_all(dir)?;
    }
    let mut input = fs::File::open(src)?;
    let mut out = fs::OpenOptions::new().write(true).create_new(true).open(dst).map_err(|e| {
        if e.kind() == std::io::ErrorKind::AlreadyExists {
            AppError::new("exists", dst.display().to_string())
        } else {
            AppError::from(e)
        }
    })?;
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; 256 * 1024];
    loop {
        let n = std::io::Read::read(&mut input, &mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
        out.write_all(&buf[..n])?;
    }
    out.sync_all()?;
    Ok(hex::encode(hasher.finalize()))
}

/// Mark a published file read-only, so it is not changed by accident (it can still be unlocked on purpose).
pub fn set_read_only(path: &Path) -> AppResult<()> {
    let mut perm = fs::metadata(path)?.permissions();
    perm.set_readonly(true);
    fs::set_permissions(path, perm)?;
    Ok(())
}

/// Write bytes through a temporary file and a rename.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> AppResult<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("tmp");
    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
    }
    fs::rename(&tmp, path)?;
    Ok(())
}

/// Read a file the user picked, refusing anything larger than `max` bytes.
pub fn read_limited(path: &Path, max: u64) -> AppResult<Vec<u8>> {
    let meta = fs::metadata(path)?;
    if !meta.is_file() {
        return Err(AppError::new("not_a_file", path.display().to_string()));
    }
    if meta.len() > max {
        return Err(AppError::new("too_large", format!("{} bytes (limit {max})", meta.len())));
    }
    Ok(fs::read(path)?)
}

/// A file the user chose to save to: it must carry the expected extension.
pub fn check_save_target(path: &Path, extensions: &[&str]) -> AppResult<()> {
    let ext = path.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default();
    if !path.is_absolute() || !extensions.contains(&ext.as_str()) {
        return Err(AppError::new("bad_target", format!("expected a .{} file", extensions.join(" / ."))));
    }
    if path.is_dir() || fs::symlink_metadata(path).map(|m| m.file_type().is_symlink()).unwrap_or(false) {
        return Err(AppError::new("bad_target", path.display().to_string()));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn components_reject_traversal_and_reserved_names() {
        for bad in ["..", ".", "", "a/b", "a\\b", "CON", "con.txt", "LPT1.pdf", "x:y", "trailing.", "a\u{0}b", " lead"] {
            assert!(!is_safe_component(bad), "{bad:?}");
        }
        for good in ["01_WIP", "Výkres situace.pdf", "TR092-ABC-ZZ-ZZ-DR-C-000001.pdf", "console.log"] {
            assert!(is_safe_component(good), "{good:?}");
        }
        assert_eq!(safe_file_name("a/b:c?"), "a_b_c_");
        assert_eq!(safe_file_name("CON"), "_CON");
    }

    #[test]
    fn resolve_stays_inside_the_project() {
        let t = tempfile::tempdir().unwrap();
        let root = t.path();
        assert!(resolve(root, "01_WIP/a.pdf").is_ok());
        for bad in ["../x", "/etc/passwd", "a/../../x", "C:/Windows", "01_WIP/CON"] {
            assert!(resolve(root, bad).is_err(), "{bad}");
        }
        fs::create_dir_all(root.join("in")).unwrap();
        fs::write(root.join("in/f.txt"), b"x").unwrap();
        assert_eq!(relative(root, &root.join("in/f.txt")).unwrap(), "in/f.txt");
        let other = tempfile::tempdir().unwrap();
        fs::write(other.path().join("g.txt"), b"x").unwrap();
        assert!(relative(root, &other.path().join("g.txt")).is_err());
    }

    #[cfg(unix)]
    #[test]
    fn symbolic_links_are_refused() {
        let t = tempfile::tempdir().unwrap();
        let other = tempfile::tempdir().unwrap();
        std::os::unix::fs::symlink(other.path(), t.path().join("link")).unwrap();
        assert!(resolve(t.path(), "link/x.txt").is_err());
    }

    #[test]
    fn copies_never_overwrite() {
        let t = tempfile::tempdir().unwrap();
        let a = t.path().join("a.txt");
        fs::write(&a, b"hello").unwrap();
        let b = t.path().join("sub/b.txt");
        let h = copy_new(&a, &b).unwrap();
        assert_eq!(h, "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
        assert_eq!(copy_new(&a, &b).unwrap_err().code, "exists");
    }
}
