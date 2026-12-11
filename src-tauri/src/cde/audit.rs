//! The project log: one JSON line per change, each carrying the SHA-256 of the line before it. A line that
//! is edited or removed breaks the chain, which [`verify`] reports. This makes accidental or casual changes
//! visible; it is not a signature (anyone who can write the file can rebuild the chain).

use crate::error::AppResult;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Read, Seek, SeekFrom, Write};
use std::path::Path;

pub const FILE: &str = "log.jsonl";
const GENESIS: &str = "0000000000000000000000000000000000000000000000000000000000000000";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub seq: u64,
    pub at: String,
    pub by: String,
    pub action: String,
    pub target: String,
    #[serde(default)]
    pub detail: String,
    pub prev: String,
    #[serde(default)]
    pub hash: String,
}

fn digest(e: &Entry) -> String {
    let body = serde_json::json!({
        "seq": e.seq, "at": e.at, "by": e.by, "action": e.action, "target": e.target, "detail": e.detail, "prev": e.prev,
    });
    hex::encode(Sha256::digest(body.to_string().as_bytes()))
}

/// The last line of the log, read from the end of the file.
fn last_entry(path: &Path) -> Option<Entry> {
    let mut f = fs::File::open(path).ok()?;
    let len = f.metadata().ok()?.len();
    let start = len.saturating_sub(64 * 1024);
    f.seek(SeekFrom::Start(start)).ok()?;
    let mut tail = String::new();
    f.read_to_string(&mut tail).ok()?;
    tail.lines().rev().find(|l| !l.trim().is_empty()).and_then(|l| serde_json::from_str(l).ok())
}

pub fn append(meta_dir: &Path, at: &str, by: &str, action: &str, target: &str, detail: &str) -> AppResult<Entry> {
    fs::create_dir_all(meta_dir)?;
    let path = meta_dir.join(FILE);
    let last = last_entry(&path);
    let mut e = Entry {
        seq: last.as_ref().map(|l| l.seq + 1).unwrap_or(1),
        at: at.into(),
        by: by.into(),
        action: action.into(),
        target: target.into(),
        detail: detail.into(),
        prev: last.map(|l| l.hash).unwrap_or_else(|| GENESIS.into()),
        hash: String::new(),
    };
    e.hash = digest(&e);
    let mut f = fs::OpenOptions::new().create(true).append(true).open(&path)?;
    writeln!(f, "{}", serde_json::to_string(&e)?)?;
    f.sync_data()?;
    Ok(e)
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Verification {
    pub entries: u64,
    pub intact: bool,
    /// The first line (1-based) where the chain breaks
    pub broken_at: Option<u64>,
}

pub fn verify(meta_dir: &Path) -> AppResult<Verification> {
    let path = meta_dir.join(FILE);
    if !path.exists() {
        return Ok(Verification { entries: 0, intact: true, broken_at: None });
    }
    let text = fs::read_to_string(&path)?;
    let mut prev = GENESIS.to_string();
    let mut n = 0u64;
    for (i, line) in text.lines().filter(|l| !l.trim().is_empty()).enumerate() {
        n += 1;
        let ok = serde_json::from_str::<Entry>(line).ok().is_some_and(|e| e.prev == prev && e.seq == n && digest(&e) == e.hash && {
            prev = e.hash.clone();
            true
        });
        if !ok {
            return Ok(Verification { entries: text.lines().filter(|l| !l.trim().is_empty()).count() as u64, intact: false, broken_at: Some(i as u64 + 1) });
        }
    }
    Ok(Verification { entries: n, intact: true, broken_at: None })
}

/// The newest `n` entries, newest first.
pub fn tail(meta_dir: &Path, n: usize) -> Vec<Entry> {
    let Ok(text) = fs::read_to_string(meta_dir.join(FILE)) else { return Vec::new() };
    text.lines().rev().filter_map(|l| serde_json::from_str(l).ok()).take(n).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_chain_detects_edited_lines() {
        let t = tempfile::tempdir().unwrap();
        for i in 0..5 {
            append(t.path(), "2026-12-11T10:00:00Z", "JS", "deliverable.saved", &format!("D{i}"), "").unwrap();
        }
        assert_eq!(verify(t.path()).unwrap(), Verification { entries: 5, intact: true, broken_at: None });
        assert_eq!(tail(t.path(), 2)[0].target, "D4");
        let p = t.path().join(FILE);
        let text = fs::read_to_string(&p).unwrap().replace("\"D2\"", "\"D9\"");
        fs::write(&p, text).unwrap();
        let v = verify(t.path()).unwrap();
        assert!(!v.intact);
        assert_eq!(v.broken_at, Some(3));
    }
}
