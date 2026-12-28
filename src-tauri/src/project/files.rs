//! Copying files into a project: always into a new place, hashed on the way, never over something else.

use super::names;
use crate::error::{AppError, AppResult};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

/// Copy `from` to `to`, which must not exist. Returns the SHA-256 and size of what was written. The copy
/// gets its name only when it is whole, and a source that changes meanwhile is refused. The mark of a file from
/// outside goes along.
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
        if let Some(zone) = outside_zone(from) {
            set_zone(&part, zone);
        }
        fs::rename(&part, to)?;
        Ok((hex::encode(hash.finalize()), bytes))
    })();
    if copied.is_err() {
        let _ = fs::remove_file(&part);
    }
    copied
}

/// The zone in the mark that Windows puts on a file from the internet or from a mail: 3 (internet) or 4
/// (restricted). Windows and Office are careful with a file that has it, so a copy must not lose it.
#[cfg(windows)]
pub fn outside_zone(file: &Path) -> Option<u8> {
    let mut mark = Vec::new();
    fs::File::open(zone_stream(file)).ok()?.take(64 * 1024).read_to_end(&mut mark).ok()?;
    parse_zone(&mark)
}

#[cfg(not(windows))]
pub fn outside_zone(_: &Path) -> Option<u8> {
    None
}

/// Mark a new file. Only the zone is written: the mark of a browser also holds the address of the download, which
/// is nobody's business in a shared folder. Some drives cannot hold a mark; Explorer copies without it then, too.
#[cfg(windows)]
pub fn set_zone(file: &Path, zone: u8) {
    let _ = fs::write(zone_stream(file), format!("[ZoneTransfer]\r\nZoneId={zone}\r\n"));
}

#[cfg(not(windows))]
pub fn set_zone(_: &Path, _: u8) {}

#[cfg(windows)]
fn zone_stream(file: &Path) -> PathBuf {
    let mut name = file.as_os_str().to_owned();
    name.push(":Zone.Identifier");
    PathBuf::from(name)
}

/// A mark that says nothing readable counts as one from the internet.
#[cfg(any(windows, test))]
fn parse_zone(mark: &[u8]) -> Option<u8> {
    let text = String::from_utf8_lossy(mark);
    let zone = text.lines().find_map(|l| l.trim().split_once('=').filter(|(k, _)| k.trim().eq_ignore_ascii_case("ZoneId")).map(|(_, v)| v.trim().parse::<u8>()));
    match zone {
        Some(Ok(0..=2)) => None,
        Some(Ok(4)) => Some(4),
        _ => Some(3),
    }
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
    fn zones_are_read_from_marks() {
        assert_eq!(parse_zone(b"[ZoneTransfer]\r\nZoneId=3\r\nHostUrl=https://example.org/\r\n"), Some(3));
        assert_eq!(parse_zone(b"[ZoneTransfer]\r\nzoneid = 4"), Some(4));
        assert_eq!(parse_zone(b"[ZoneTransfer]\r\nZoneId=1\r\n"), None);
        assert_eq!(parse_zone(b"ZoneId=many"), Some(3));
        assert_eq!(parse_zone(b"\xff\xfe"), Some(3));
    }

    /// Without it, Windows and Office would no longer be careful with a file from outside.
    #[cfg(windows)]
    #[test]
    fn a_copy_keeps_the_mark_but_not_the_address() {
        let t = tempfile::tempdir().unwrap();
        let (a, b) = (t.path().join("a.csv"), t.path().join("b.csv"));
        fs::write(&a, "x").unwrap();
        copy_new(&a, &b).unwrap();
        assert_eq!(outside_zone(&b), None);
        assert!(fs::metadata(zone_stream(&b)).is_err());
        fs::write(zone_stream(&a), "[ZoneTransfer]\r\nZoneId=3\r\nHostUrl=https://example.org/private\r\n").unwrap();
        let c = t.path().join("c.csv");
        assert_eq!(copy_new(&a, &c).unwrap(), copy_new(&a, &t.path().join("d.csv")).unwrap());
        assert_eq!(fs::read_to_string(zone_stream(&c)).unwrap(), "[ZoneTransfer]\r\nZoneId=3\r\n");
        assert_eq!(fs::read(&c).unwrap(), b"x");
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
