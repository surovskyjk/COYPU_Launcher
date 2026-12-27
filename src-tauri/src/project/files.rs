//! Copying files into a project: always into a new place, hashed on the way, never over something else.

use super::names;
use crate::error::{AppError, AppResult};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

/// Copy `from` to `to`, which must not exist. Returns the SHA-256 and size of what was written. The copy
/// gets its name only when it is whole, and a source that changes meanwhile is refused.
pub fn copy_new(from: &Path, to: &Path) -> AppResult<(String, u64)> {
    let before = fs::metadata(from)?;
    if !before.is_file() {
        return Err(AppError::new("not_a_file", from.display().to_string()));
    }
    let name = to.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let part = to.with_file_name(format!(".{name}.{}.part", &super::history::unique_id()[..8]));
    let copied = (|| -> AppResult<(String, u64)> {
        let mut src = fs::File::open(from)?;
        let mut dst = fs::OpenOptions::new().write(true).create_new(true).open(&part)?;
        let mut hash = Sha256::new();
        let mut bytes = 0u64;
        let mut buf = vec![0u8; 1 << 20];
        loop {
            let n = src.read(&mut buf)?;
            if n == 0 {
                break;
            }
            hash.update(&buf[..n]);
            dst.write_all(&buf[..n])?;
            bytes += n as u64;
        }
        dst.sync_all()?;
        drop(dst);
        let after = fs::metadata(from)?;
        if after.len() != bytes || after.modified().ok() != before.modified().ok() {
            return Err(AppError::new("file_busy", name.clone()));
        }
        if fs::symlink_metadata(to).is_ok() {
            return Err(AppError::new("changed_meanwhile", ""));
        }
        fs::rename(&part, to)?;
        Ok((hex::encode(hash.finalize()), bytes))
    })();
    if copied.is_err() {
        let _ = fs::remove_file(&part);
    }
    copied
}

/// A recorded copy is marked read-only, so that a tool does not save into it by mistake.
pub fn protect(path: &Path) {
    if let Ok(meta) = fs::metadata(path) {
        let mut p = meta.permissions();
        p.set_readonly(true);
        let _ = fs::set_permissions(path, p);
    }
}

/// A new folder made for one copy. It is removed again unless the copy is kept.
pub struct Claim {
    pub path: PathBuf,
    /// Below the project folder
    pub rel: String,
    keep: bool,
}

impl Claim {
    /// Create `<parent>/<base>_<six random hex digits>`. Two people never get the same folder: not on a shared
    /// drive, and not in a synchronised folder either, where each writes without seeing the other.
    pub fn new(root: &Path, parent: &str, base: &str) -> AppResult<Self> {
        names::ensure_dir(root, parent)?;
        for _ in 0..100 {
            let rel = format!("{parent}/{base}_{}", &super::history::unique_id()[..6]);
            let path = names::inside(root, &rel)?;
            match fs::create_dir(&path) {
                Ok(()) => return Ok(Self { path, rel, keep: false }),
                Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {}
                Err(e) => return Err(e.into()),
            }
        }
        Err(AppError::new("io", format!("{parent}/{base}")))
    }

    pub fn folder(&self) -> &str {
        self.rel.rsplit('/').next().unwrap_or(&self.rel)
    }

    pub fn keep(mut self) {
        self.keep = true;
    }
}

impl Drop for Claim {
    fn drop(&mut self) {
        if !self.keep {
            // Only what this claim created itself a moment ago
            let _ = fs::remove_dir_all(&self.path);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_copy_never_replaces_and_leaves_nothing_behind() {
        let t = tempfile::tempdir().unwrap();
        let (a, b) = (t.path().join("a"), t.path().join("b"));
        fs::write(&a, b"one").unwrap();
        fs::write(&b, b"two").unwrap();
        assert_eq!(copy_new(&a, &b).unwrap_err().code, "changed_meanwhile");
        assert_eq!(fs::read(&b).unwrap(), b"two");
        assert_eq!(fs::read_dir(t.path()).unwrap().count(), 2);
        let (sha, n) = copy_new(&a, &t.path().join("c")).unwrap();
        assert_eq!((sha, n), (crate::install::sha256_file(&a).unwrap(), 3));
        assert!(copy_new(t.path(), &t.path().join("d")).is_err());
    }

    #[test]
    fn claims_are_unique_and_clean_up() {
        let t = tempfile::tempdir().unwrap();
        let first = Claim::new(t.path(), "shared/A", "P01").unwrap();
        assert!(first.folder().starts_with("P01_") && first.folder().len() == 10);
        let kept = first.path.clone();
        first.keep();
        let second = Claim::new(t.path(), "shared/A", "P01").unwrap();
        assert_ne!(second.path, kept);
        let dropped = second.path.clone();
        drop(second);
        assert!(kept.is_dir() && !dropped.exists());
    }
}
