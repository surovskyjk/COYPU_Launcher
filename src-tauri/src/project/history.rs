//! The history of a project: small event files that are written once and never changed.
//!
//! The name of an event file is the SHA-256 of its bytes and every event names the ones before it, so damage
//! shows, and two people who write at the same time make two ends of a chain instead of losing a change.

use super::names::{self, known_type, safe_component, safe_name};
use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fs;
use std::io::Write;
use std::path::Path;

/// Rises when an older launcher could misread an event.
pub const FORMAT: u32 = 1;
pub const PROJECT: &str = "project";
/// The folder of the history that holds one folder for each transmittal
pub const TRANSMITTALS: &str = "transmittals";
/// Files in one transmittal: an event with that many still fits into its limit.
pub const MAX_ITEMS: usize = 400;
const MAX_EVENT_BYTES: u64 = 256 * 1024;
const MAX_EVENTS: usize = 20_000;
/// Room for people who write at the same moment, so that a full history can still be read.
const MARGIN: usize = 100;
/// Files of any kind in one history folder
pub const MAX_ENTRIES: usize = if cfg!(test) { 2_000 } else { 100_000 };
/// Versions that are copied while a history with many forks is added up. Real histories need a few hundred.
const MAX_COPIED: usize = 200_000;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Stage {
    Wip,
    Shared,
    Published,
}

impl Stage {
    pub fn folder(self) -> &'static str {
        match self {
            Stage::Wip => "wip",
            Stage::Shared => "shared",
            Stage::Published => "published",
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectInfo {
    pub name: String,
    pub code: String,
    pub description: String,
    pub pattern: String,
}

/// The exact version something was made from.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceRef {
    pub container: String,
    /// The event that recorded the version
    pub version: String,
    pub revision: String,
    pub sha256: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Content {
    pub revision: String,
    pub suitability: String,
    pub sha256: String,
    pub bytes: u64,
    /// Below the project folder, parts separated by `/`
    pub path: String,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub sources: Vec<SourceRef>,
}

/// One file that was handed over: a version of a container under the name and revision it had then.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Item {
    pub container: String,
    /// The event that recorded the version
    pub version: String,
    pub name: String,
    pub revision: String,
    pub sha256: String,
    /// In the folder of the transmittal
    pub file: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Body {
    Create { info: ProjectInfo },
    Configure { info: ProjectInfo },
    Register {
        name: String,
        fields: BTreeMap<String, String>,
        /// The container's folder below `wip`
        folder: String,
        file_name: String,
        type_key: String,
        original_name: String,
        title: String,
        description: String,
        author: String,
        content: Content,
    },
    Record { content: Content },
    Describe { title: String, description: String, author: String },
    /// Another name, for a container that nobody relies on yet
    Rename { name: String, fields: BTreeMap<String, String>, folder: String, file_name: String },
    Move {
        to: Stage,
        /// The version (its event) that was moved on
        from: String,
        /// Who checked (shared) or approved (published) it
        person: String,
        /// Warnings the person accepted
        accepted: Vec<String>,
        content: Content,
    },
    Resolve { chosen: String },
    /// Files were put together for somebody. The first event of a transmittal
    Issue {
        number: String,
        to: String,
        purpose: String,
        note: String,
        /// The folder that is handed over, below the project folder
        path: String,
        /// Of the list for programs in that folder
        list_sha256: String,
        items: Vec<Item>,
    },
    /// The other side confirmed that it has the files
    Receipt { person: String, date: String, note: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub format: u32,
    pub subject: String,
    pub parents: Vec<String>,
    pub time: String,
    pub author: String,
    pub app: String,
    pub nonce: String,
    pub body: Body,
}

pub fn is_id(s: &str, len: usize) -> bool {
    s.len() == len && s.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

/// 32 random hex digits. The randomness is what the standard library takes from the system for its hash maps;
/// ids only have to be unique, nothing relies on them being secret.
pub fn unique_id() -> String {
    use std::hash::{BuildHasher, Hasher};
    use std::sync::atomic::{AtomicU64, Ordering};
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let mut h = Sha256::new();
    for _ in 0..4 {
        h.update(std::collections::hash_map::RandomState::new().build_hasher().finish().to_le_bytes());
    }
    h.update(COUNTER.fetch_add(1, Ordering::Relaxed).to_le_bytes());
    h.update(std::process::id().to_le_bytes());
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    h.update(now.to_le_bytes());
    hex::encode(h.finalize())[..32].to_string()
}

/// `P01.02`, `P03` or `C01` → the letter's stage, major and minor number.
pub fn parse_revision(r: &str) -> Option<(Stage, u32, u32)> {
    let number = |s: &str| (2..=4).contains(&s.len()).then(|| s.bytes().all(|b| b.is_ascii_digit()).then(|| s.parse().ok()).flatten()).flatten();
    if let Some(c) = r.strip_prefix('C') {
        return Some((Stage::Published, number(c)?, 0));
    }
    let p = r.strip_prefix('P')?;
    match p.split_once('.') {
        Some((major, minor)) => Some((Stage::Wip, number(major)?, number(minor)?)),
        None => Some((Stage::Shared, number(p)?, 0)),
    }
}

/// The last part of a path that uses `/`.
fn file_of(path: &str) -> &str {
    path.rsplit('/').next().unwrap_or(path)
}

/// The launcher never writes texts longer than these: one line, and a description or note.
fn texts_ok(lines: &[&str], long: &[&str]) -> bool {
    lines.iter().all(|t| t.len() <= 1000) && long.iter().all(|t| t.len() <= 20_000)
}

fn fields_ok(fields: &BTreeMap<String, String>) -> bool {
    fields.len() <= 20 && fields.iter().all(|(k, v)| texts_ok(&[k, v], &[]))
}

fn content_ok(c: &Content, stage: Stage) -> bool {
    texts_ok(&[&c.suitability], &[&c.note]) && known_type(file_of(&c.path), None) && parse_revision(&c.revision).is_some_and(|(s, _, _)| s == stage)
        && is_id(&c.sha256, 64)
        && c.path.split('/').next() == Some(stage.folder())
        && c.path.split('/').all(safe_component)
        && c.sources.len() <= 200
        && c.sources.iter().all(|s| is_id(&s.container, 32) && is_id(&s.version, 64) && is_id(&s.sha256, 64) && s.revision.len() <= 12)
}

/// `T-0001`
pub fn parse_number(number: &str) -> Option<u32> {
    let n = number.strip_prefix("T-").filter(|n| (4..=6).contains(&n.len()) && n.bytes().all(|b| b.is_ascii_digit()))?;
    n.parse().ok()
}

/// `2026-12-27`
pub fn is_date(date: &str) -> bool {
    let parts: Vec<&str> = date.split('-').collect();
    let number = |i: usize, len: usize| parts.get(i).filter(|p| p.len() == len && p.bytes().all(|b| b.is_ascii_digit())).and_then(|p| p.parse::<u32>().ok());
    let (Some(y), Some(m), Some(d), 3) = (number(0, 4), number(1, 2), number(2, 2), parts.len()) else { return false };
    let days = match m {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if y % 4 == 0 && (y % 100 != 0 || y % 400 == 0) => 29,
        2 => 28,
        _ => 0,
    };
    (1..=days).contains(&d)
}

fn item_ok(i: &Item) -> bool {
    is_id(&i.container, 32)
        && is_id(&i.version, 64)
        && is_id(&i.sha256, 64)
        && safe_name(&i.name)
        && parse_revision(&i.revision).is_some_and(|(s, _, _)| s != Stage::Wip)
        && safe_component(&i.file)
        && known_type(&i.file, None)
}

/// Whether an event from a shared folder is well formed. Names and paths in it are used for files later.
fn event_ok(e: &Event, subject: &str) -> bool {
    let transmittal = subject.starts_with(TRANSMITTALS);
    let fits = match e.body {
        Body::Create { .. } | Body::Configure { .. } => subject == PROJECT,
        Body::Issue { .. } | Body::Receipt { .. } => transmittal,
        _ => subject != PROJECT && !transmittal,
    };
    fits && e.subject == subject
        && e.parents.iter().all(|p| is_id(p, 64))
        && texts_ok(&[&e.time, &e.author, &e.app, &e.nonce], &[])
        && match &e.body {
            Body::Create { info } | Body::Configure { info } => names::Pattern::parse(&info.pattern).is_ok() && texts_ok(&[&info.name, &info.code], &[&info.description]),
            Body::Register { name, fields, folder, file_name, type_key, original_name, title, description, author, content } => {
                e.parents.is_empty()
                    && safe_name(name)
                    && safe_component(folder)
                    && safe_component(file_name)
                    && known_type(file_name, Some(type_key))
                    && file_of(&content.path) == file_name
                    && content_ok(content, Stage::Wip)
                    && fields_ok(fields)
                    && texts_ok(&[original_name, title, author], &[description])
            }
            Body::Record { content } => e.parents.len() == 1 && content_ok(content, Stage::Wip),
            Body::Describe { title, description, author } => e.parents.len() == 1 && texts_ok(&[title, author], &[description]),
            Body::Rename { name, fields, folder, file_name } => {
                e.parents.len() == 1 && safe_name(name) && safe_component(folder) && safe_component(file_name) && known_type(file_name, None) && fields_ok(fields)
            }
            Body::Move { to, person, accepted, content, .. } => {
                let codes: Vec<&str> = accepted.iter().map(String::as_str).collect();
                e.parents.len() == 1 && *to != Stage::Wip && content_ok(content, *to) && accepted.len() <= 50 && texts_ok(&codes, &[]) && texts_ok(&[person], &[])
            }
            Body::Resolve { chosen } => e.parents.len() >= 2 && e.parents.contains(chosen),
            Body::Issue { number, to, purpose, note, path, list_sha256, items } => {
                let parts: Vec<&str> = path.split('/').collect();
                e.parents.is_empty()
                    && parse_number(number).is_some()
                    && texts_ok(&[to, purpose], &[note])
                    && parts.len() == 3
                    && parts[0] == TRANSMITTALS
                    && parts.into_iter().all(safe_component)
                    && is_id(list_sha256, 64)
                    && (1..=MAX_ITEMS).contains(&items.len())
                    && items.iter().all(item_ok)
            }
            Body::Receipt { person, date, note } => !e.parents.is_empty() && texts_ok(&[person], &[note]) && is_date(date),
        }
}

/// The events of one subject, in an order in which every event comes after its parents.
#[derive(Debug, Default)]
pub struct Chain {
    pub events: Vec<(String, Event)>,
    /// Events that no other event follows. More than one means a conflict.
    pub heads: Vec<String>,
    /// Files that are damaged or do not fit their name
    pub damaged: Vec<String>,
    /// Events whose predecessor is not here (yet)
    pub incomplete: bool,
    /// Events written by a newer launcher
    pub newer: bool,
}

impl Chain {
    pub fn writable(&self) -> AppResult<()> {
        if self.newer {
            return Err(AppError::new("project_newer", ""));
        }
        if self.incomplete || !self.damaged.is_empty() {
            return Err(AppError::new("history_incomplete", ""));
        }
        if self.events.len() + MARGIN > MAX_EVENTS {
            return Err(AppError::new("project_full", ""));
        }
        Ok(())
    }

    /// Refuse a change that was based on something else than what is there now.
    pub fn expect_heads(&self, seen: &[String]) -> AppResult<()> {
        let (a, b): (BTreeSet<_>, BTreeSet<_>) = (self.heads.iter().collect(), seen.iter().collect());
        if a == b { Ok(()) } else { Err(AppError::new("changed_meanwhile", "")) }
    }

    /// The head that is shown first while there is a conflict: the newest one.
    pub fn last_head(&self) -> Option<&str> {
        let time = |id: &String| self.events.iter().find(|(i, _)| i == id).map(|(_, e)| e.time.clone()).unwrap_or_default();
        self.heads.iter().max_by_key(|id| (time(id), (*id).clone())).map(String::as_str)
    }
}

pub fn read_chain(root: &Path, subject: &str) -> AppResult<Chain> {
    let dir = names::inside(root, &format!("history/{subject}"))?;
    let mut chain = Chain::default();
    let mut found: BTreeMap<String, Event> = BTreeMap::new();
    for (n, entry) in fs::read_dir(&dir)?.enumerate() {
        if n >= MAX_ENTRIES {
            return Err(AppError::new("too_large", dir.display().to_string()));
        }
        let entry = entry?;
        let name = entry.file_name().to_string_lossy().into_owned();
        // Temporary files and copies a synchronising program makes have other names
        let Some(id) = name.strip_suffix(".json").filter(|n| is_id(n, 64)) else { continue };
        if found.len() >= MAX_EVENTS {
            return Err(AppError::new("too_large", dir.display().to_string()));
        }
        let meta = fs::symlink_metadata(entry.path())?;
        if !meta.is_file() || meta.len() > MAX_EVENT_BYTES {
            chain.damaged.push(name);
            continue;
        }
        let bytes = fs::read(entry.path())?;
        if hex::encode(Sha256::digest(&bytes)) != id {
            chain.damaged.push(name);
            continue;
        }
        let format = serde_json::from_slice::<serde_json::Value>(&bytes).ok().and_then(|v| v.get("format").and_then(|f| f.as_u64()));
        if format.is_some_and(|f| f > u64::from(FORMAT)) {
            chain.newer = true;
            continue;
        }
        match serde_json::from_slice::<Event>(&bytes) {
            Ok(e) if event_ok(&e, subject) => {
                found.insert(id.to_string(), e);
            }
            _ => chain.damaged.push(name),
        }
    }
    order(found, &mut chain);
    chain.damaged.sort();
    Ok(chain)
}

/// Sort the events so that parents come first; the time only decides between independent ones.
fn order(found: BTreeMap<String, Event>, chain: &mut Chain) {
    let total = found.len();
    let mut waiting: HashMap<String, usize> = HashMap::new();
    let mut children: HashMap<String, Vec<String>> = HashMap::new();
    let mut ready: BTreeSet<(String, String)> = BTreeSet::new();
    for (id, e) in &found {
        let parents: BTreeSet<_> = e.parents.iter().collect();
        if parents.is_empty() {
            ready.insert((e.time.clone(), id.clone()));
        }
        waiting.insert(id.clone(), parents.len());
        for p in parents {
            children.entry(p.clone()).or_default().push(id.clone());
        }
    }
    let mut found = found;
    while let Some((_, id)) = ready.pop_first() {
        let Some(e) = found.remove(&id) else { continue };
        for child in children.get(&id).into_iter().flatten() {
            if let Some(n) = waiting.get_mut(child) {
                *n -= 1;
                if *n == 0 {
                    if let Some(c) = found.get(child) {
                        ready.insert((c.time.clone(), child.clone()));
                    }
                }
            }
        }
        chain.events.push((id, e));
    }
    chain.incomplete = chain.events.len() < total;
    let followed: BTreeSet<&String> = chain.events.iter().flat_map(|(_, e)| &e.parents).collect();
    chain.heads = chain.events.iter().map(|(id, _)| id).filter(|id| !followed.contains(id)).cloned().collect();
}

/// Write one event. Returns its id. The bytes are flushed before the file gets its name.
pub fn write_event(root: &Path, subject: &str, parents: Vec<String>, author: &str, body: Body) -> AppResult<String> {
    let event = Event {
        format: FORMAT,
        subject: subject.to_string(),
        parents,
        time: crate::preview::iso_time(std::time::SystemTime::now()),
        author: author.to_string(),
        app: env!("CARGO_PKG_VERSION").to_string(),
        nonce: unique_id(),
        body,
    };
    if !event_ok(&event, subject) {
        return Err(AppError::new("internal", "event"));
    }
    let bytes = serde_json::to_vec_pretty(&event)?;
    if bytes.len() as u64 > MAX_EVENT_BYTES {
        return Err(AppError::new("too_large", ""));
    }
    let id = hex::encode(Sha256::digest(&bytes));
    let dir = names::ensure_dir(root, &format!("history/{subject}"))?;
    let part = dir.join(format!("{}.part", event.nonce));
    let written = (|| {
        let mut f = fs::OpenOptions::new().write(true).create_new(true).open(&part)?;
        f.write_all(&bytes)?;
        f.sync_all()?;
        drop(f);
        fs::rename(&part, dir.join(format!("{id}.json")))
    })();
    if let Err(e) = written {
        let _ = fs::remove_file(&part);
        return Err(e.into());
    }
    Ok(id)
}

// ------------------------------------------------------------------ what the events add up to

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Version {
    /// The event that recorded it
    pub id: String,
    pub stage: Stage,
    #[serde(flatten)]
    pub content: Content,
    pub time: String,
    pub by: String,
    pub person: Option<String>,
    pub accepted: Vec<String>,
    /// Belongs to the end of a conflict that was not chosen
    pub set_aside: bool,
}

#[derive(Debug, Clone, Default)]
pub struct ContainerState {
    pub name: String,
    pub fields: BTreeMap<String, String>,
    pub folder: String,
    pub file_name: String,
    pub type_key: String,
    pub original_name: String,
    pub title: String,
    pub description: String,
    pub author: String,
    pub versions: Vec<Version>,
}

impl ContainerState {
    pub fn latest(&self, stage: Stage) -> Option<&Version> {
        self.versions.iter().rev().find(|v| v.stage == stage && !v.set_aside)
    }

    pub fn version(&self, id: &str) -> Option<&Version> {
        self.versions.iter().find(|v| v.id == id)
    }

    /// The working file, below the project folder.
    pub fn working_path(&self) -> String {
        format!("wip/{}/{}", self.folder, self.file_name)
    }

    /// The next free revision. Versions that were set aside count too, so no number is given again.
    pub fn next_revision(&self, stage: Stage) -> String {
        let numbers = || self.versions.iter().filter_map(|v| parse_revision(&v.content.revision));
        let major = |s: Stage| numbers().filter(|n| n.0 == s).map(|n| n.1).max().unwrap_or(0) + 1;
        match stage {
            Stage::Published => format!("C{:02}", major(Stage::Published)),
            Stage::Shared => format!("P{:02}", major(Stage::Shared)),
            Stage::Wip => {
                let p = major(Stage::Shared);
                let minor = numbers().filter(|n| n.0 == Stage::Wip && n.1 == p).map(|n| n.2).max().unwrap_or(0) + 1;
                format!("P{p:02}.{minor:02}")
            }
        }
    }

    /// Keep the versions of other ends too, marked as set aside.
    fn add_from(&mut self, others: Vec<ContainerState>) {
        let mut known: HashSet<String> = self.versions.iter().map(|v| v.id.clone()).collect();
        for v in others.into_iter().flat_map(|o| o.versions) {
            if known.insert(v.id.clone()) {
                self.versions.push(Version { set_aside: true, ..v });
            }
        }
    }
}

/// The state of a container after all its events. In a conflict: the newest end, with the versions of the
/// other ends marked as set aside. `None` when there is nothing to add up, or far too much.
pub fn fold(chain: &Chain) -> Option<ContainerState> {
    let mut uses: HashMap<&str, usize> = HashMap::new();
    for (_, e) in &chain.events {
        for p in &e.parents {
            *uses.entry(p).or_default() += 1;
        }
    }
    let mut states: HashMap<&str, ContainerState> = HashMap::new();
    let mut copied = 0;
    for (id, e) in &chain.events {
        let mut take = |p: &str| -> Option<ContainerState> {
            let n = uses.get_mut(p)?;
            *n -= 1;
            // The last one who needs a state takes it, so a long history is not copied again and again
            if *n == 0 {
                return states.remove(p);
            }
            copied += states.get(p)?.versions.len();
            if copied > MAX_COPIED { None } else { states.get(p).cloned() }
        };
        let version = |stage, content: &Content, person: Option<&String>, accepted: &[String]| Version {
            id: id.clone(),
            stage,
            content: content.clone(),
            time: e.time.clone(),
            by: e.author.clone(),
            person: person.cloned(),
            accepted: accepted.to_vec(),
            set_aside: false,
        };
        let state = match &e.body {
            Body::Register { name, fields, folder, file_name, type_key, original_name, title, description, author, content } => ContainerState {
                name: name.clone(),
                fields: fields.clone(),
                folder: folder.clone(),
                file_name: file_name.clone(),
                type_key: type_key.clone(),
                original_name: original_name.clone(),
                title: title.clone(),
                description: description.clone(),
                author: author.clone(),
                versions: vec![version(Stage::Wip, content, None, &[])],
            },
            Body::Resolve { chosen } => {
                let mut s = take(chosen)?;
                s.add_from(e.parents.iter().filter(|p| *p != chosen).map(|p| take(p)).collect::<Option<_>>()?);
                s
            }
            body => {
                let mut s = take(e.parents.first()?)?;
                // A container keeps its type, whatever an event says
                let name = match body {
                    Body::Record { content } | Body::Move { content, .. } => file_of(&content.path),
                    Body::Rename { file_name, .. } => file_name,
                    _ => &s.file_name,
                };
                if !known_type(name, Some(&s.type_key)) {
                    return None;
                }
                match body {
                    Body::Record { content } => s.versions.push(version(Stage::Wip, content, None, &[])),
                    Body::Move { to, person, accepted, content, .. } => s.versions.push(version(*to, content, Some(person), accepted)),
                    Body::Describe { title, description, author } => {
                        s.title.clone_from(title);
                        s.description.clone_from(description);
                        s.author.clone_from(author);
                    }
                    Body::Rename { name, fields, folder, file_name } => {
                        s.name.clone_from(name);
                        s.fields.clone_from(fields);
                        s.folder.clone_from(folder);
                        s.file_name.clone_from(file_name);
                    }
                    _ => return None,
                }
                s
            }
        };
        states.insert(id, state);
    }
    let mut out = states.remove(chain.last_head()?)?;
    out.add_from(chain.heads.iter().filter_map(|h| states.remove(h.as_str())).collect());
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn revisions_are_read_strictly() {
        assert_eq!(parse_revision("P01.02"), Some((Stage::Wip, 1, 2)));
        assert_eq!(parse_revision("P12"), Some((Stage::Shared, 12, 0)));
        assert_eq!(parse_revision("C01"), Some((Stage::Published, 1, 0)));
        for bad in ["", "P", "P1", "X01", "P01.", "P01.1", "C01.01", "P+1", "P00001", "P01/.."] {
            assert_eq!(parse_revision(bad), None, "{bad}");
        }
    }

    #[test]
    fn ids_do_not_repeat() {
        let ids: BTreeSet<_> = (0..1000).map(|_| unique_id()).collect();
        assert_eq!(ids.len(), 1000);
        assert!(ids.iter().all(|i| is_id(i, 32)));
    }
}
