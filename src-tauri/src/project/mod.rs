//! Projects: information containers with a state, a revision and a history, kept in an ordinary folder.
//!
//! The design is in `docs/design/project-cde.md`. The launcher supports work by ISO 19650; nothing here
//! needs a server, and nothing leaves the project folder.

mod files;
mod history;
mod names;
mod transmittal;

use crate::error::{AppError, AppResult};
use crate::install::sha256_file;
use crate::preview::{iso_time, type_key};
use crate::process;
use crate::sqlite;
use files::{copy_new, protect, Claim};
use history::{fold, is_id, read_chain, unique_id, write_event, Body, Chain, ContainerState, Content, ProjectInfo, SourceRef, Stage, Version, PROJECT};
use names::{inside, Pattern};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

pub const MARKER: &str = "coypu-project.json";
const MARKER_FORMAT: &str = "coypu-project";
const MARKER_VERSION: u32 = 1;
const MAX_CONTAINERS: usize = 5000;
/// Room for people who add files at the same moment, so that a full project can still be read.
const MARGIN: usize = 100;

#[derive(Debug, Serialize, Deserialize)]
struct Marker {
    format: String,
    version: u32,
    id: String,
    created: String,
}

const README: &str = "COYPU project / projekt COYPU / COYPU-Projekt\r\n\
\r\n\
EN  This folder is kept by COYPU Launcher. Open it there: Projects > Open a project.\r\n\
    wip = work in progress, shared = for the project team, published = approved.\r\n\
    history = the record of all changes. Do not edit, rename or delete files in it.\r\n\
CS  Tuto slozku spravuje COYPU Launcher. Otevrete ji v nem: Projekty > Otevrit projekt.\r\n\
    wip = rozpracovano, shared = sdileno s tymem, published = schvaleno a vydano.\r\n\
    history = zaznam vsech zmen. Soubory v ni neupravujte, neprejmenovavejte a nemazte.\r\n\
DE  Dieser Ordner wird vom COYPU Launcher verwaltet. Dort oeffnen: Projekte > Projekt oeffnen.\r\n\
    wip = in Bearbeitung, shared = im Team geteilt, published = freigegeben.\r\n\
    history = Protokoll aller Aenderungen. Dateien darin nicht aendern, umbenennen oder loeschen.\r\n";

// ------------------------------------------------------------------ what the interface gets

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectView {
    pub path: String,
    pub id: String,
    #[serde(flatten)]
    pub info: ProjectInfo,
    pub fields: Vec<names::Field>,
    pub heads: Vec<String>,
    /// Two people changed the project's details at the same time
    pub conflict: bool,
    pub containers: Vec<ContainerView>,
    /// The newest first
    pub transmittals: Vec<TransmittalView>,
    pub issues: Vec<Issue>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Issue {
    pub code: &'static str,
    /// The container or the transmittal it is about; the project itself when there is none
    pub container: Option<String>,
    pub detail: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Freshness {
    Current,
    /// The source has a newer version with another content
    Newer,
    /// The source itself was made from something that has a newer version
    Upstream,
    /// The source is not in this project (any more)
    Missing,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceView {
    pub container: String,
    pub version: String,
    pub name: String,
    pub revision: String,
    pub status: Freshness,
    pub newer: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionView {
    pub id: String,
    pub stage: Stage,
    /// `wip`, `shared`, `published` or `archived`
    pub state: &'static str,
    pub revision: String,
    pub suitability: String,
    pub sha256: String,
    pub bytes: u64,
    pub path: String,
    pub note: String,
    pub time: String,
    pub by: String,
    pub person: Option<String>,
    pub accepted: Vec<String>,
    pub set_aside: bool,
    pub sources: Vec<SourceView>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EventView {
    pub id: String,
    pub time: String,
    pub author: String,
    pub kind: &'static str,
    pub revision: Option<String>,
    pub to: Option<Stage>,
    pub person: Option<String>,
    pub accepted: Vec<String>,
    pub note: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ContainerView {
    pub id: String,
    pub name: String,
    pub fields: BTreeMap<String, String>,
    pub type_key: String,
    pub original_name: String,
    pub title: String,
    pub description: String,
    pub author: String,
    pub heads: Vec<String>,
    /// The ends of a conflict, empty when there is none
    pub conflict: Vec<EventView>,
    pub versions: Vec<VersionView>,
    pub history: Vec<EventView>,
    /// Whether the newest version is out of date: `current`, `newer` or `upstream`
    pub freshness: Freshness,
    /// Changes are refused: the history is damaged, incomplete or from a newer launcher
    pub locked: bool,
}

/// The project as read from its folder.
struct Loaded {
    id: String,
    info: ProjectInfo,
    project: Chain,
    containers: BTreeMap<String, (Chain, ContainerState)>,
    transmittals: BTreeMap<String, Transmittal>,
    issues: Vec<Issue>,
    marks: Marks,
}

/// What is out of date, worked out once for all versions.
#[derive(Default)]
struct Marks {
    /// The container of each version
    place: HashMap<String, String>,
    /// Versions whose container has a newer one with another content, and its revision
    newer: HashMap<String, String>,
    /// Versions made from something out of date, directly or further back
    stale: HashSet<String>,
}

impl Marks {
    /// Goes along the sources in a loop and looks at each version once. The sources come from files that others
    /// can write, so a long chain or a circle of them must end well.
    fn new(containers: &BTreeMap<String, (Chain, ContainerState)>) -> Self {
        let mut marks = Self::default();
        for (cid, (_, state)) in containers {
            // The last version that counts at least as much as work in progress, shared, published
            let mut last: [Option<&Version>; 3] = [None; 3];
            for v in state.versions.iter().rev() {
                marks.place.insert(v.id.clone(), cid.clone());
                // What counts less than the version that was used (a draft after a shared revision) does not matter
                if let Some(n) = last[v.stage as usize].filter(|n| !v.set_aside && n.content.sha256 != v.content.sha256) {
                    marks.newer.insert(v.id.clone(), n.content.revision.clone());
                }
                if !v.set_aside {
                    for l in &mut last[..=v.stage as usize] {
                        l.get_or_insert(v);
                    }
                }
            }
            // A version that was set aside does not count, whatever came after it. The one that counts instead can
            // stand before it in the list, and can be a draft when the other side shared nothing.
            for v in state.versions.iter().filter(|v| v.set_aside) {
                if let Some(n) = last[v.stage as usize].or(last[0]).filter(|n| n.content.sha256 != v.content.sha256) {
                    marks.newer.insert(v.id.clone(), n.content.revision.clone());
                }
            }
        }
        let mut made_from: HashMap<&str, Vec<&str>> = HashMap::new();
        let mut reached: Vec<&str> = Vec::new();
        for v in containers.values().flat_map(|(_, s)| &s.versions) {
            for s in v.content.sources.iter().filter(|s| marks.place.get(&s.version) == Some(&s.container)) {
                made_from.entry(&s.version).or_default().push(&v.id);
                if marks.newer.contains_key(&s.version) {
                    reached.push(&v.id);
                }
            }
        }
        while let Some(id) = reached.pop() {
            if marks.stale.insert(id.to_string()) {
                reached.extend(made_from.get(id).into_iter().flatten());
            }
        }
        marks
    }
}

fn event_view(id: &str, e: &history::Event) -> EventView {
    let mut v = EventView { id: id.into(), time: e.time.clone(), author: e.author.clone(), kind: "", revision: None, to: None, person: None, accepted: vec![], note: String::new() };
    let content = |v: &mut EventView, c: &Content| {
        v.revision = Some(c.revision.clone());
        v.note.clone_from(&c.note);
    };
    match &e.body {
        Body::Create { .. } => v.kind = "create",
        Body::Configure { .. } => v.kind = "configure",
        Body::Register { content: c, .. } => {
            v.kind = "register";
            content(&mut v, c);
        }
        Body::Record { content: c } => {
            v.kind = "record";
            content(&mut v, c);
        }
        Body::Describe { title, .. } => {
            v.kind = "describe";
            v.note.clone_from(title);
        }
        Body::Rename { name, .. } => {
            v.kind = "rename";
            v.note.clone_from(name);
        }
        Body::Move { to, person, accepted, content: c, .. } => {
            v.kind = "move";
            content(&mut v, c);
            v.to = Some(*to);
            v.person = Some(person.clone());
            v.accepted.clone_from(accepted);
        }
        Body::Resolve { .. } => v.kind = "resolve",
        // These belong to a transmittal, which has a view of its own
        Body::Issue { .. } | Body::Receipt { .. } => {}
    }
    v
}

// ------------------------------------------------------------------ reading

/// Check that `root` is a project folder. Returns its id.
pub fn open(root: &Path) -> AppResult<String> {
    let file = inside(root, MARKER)?;
    let meta = fs::metadata(&file).map_err(|_| AppError::new("not_a_project", root.display().to_string()))?;
    let marker = (meta.len() < 64 * 1024).then(|| crate::settings::read_json::<Marker>(&file)).flatten();
    match marker {
        Some(m) if m.format == MARKER_FORMAT && m.version > MARKER_VERSION => Err(AppError::new("project_newer", "")),
        Some(m) if m.format == MARKER_FORMAT && is_id(&m.id, 32) => Ok(m.id),
        _ => Err(AppError::new("not_a_project", root.display().to_string())),
    }
}

fn chain_issues(chain: &Chain, container: Option<&str>, issues: &mut Vec<Issue>) {
    let mut add = |code, detail: String| issues.push(Issue { code, container: container.map(String::from), detail });
    if !chain.damaged.is_empty() {
        add("damaged", chain.damaged.join(", "));
    }
    if chain.newer {
        add("newer", String::new());
    }
    if chain.incomplete {
        add("incomplete", String::new());
    }
}

/// The histories in one folder, each with its id. One that cannot be read must not hide the others.
fn chains(root: &Path, folder: &str, max: usize, issues: &mut Vec<Issue>) -> AppResult<Vec<(String, Chain)>> {
    let mut out = Vec::new();
    let entries = match fs::read_dir(inside(root, folder)?) {
        // No transmittal was made yet
        Err(e) if e.kind() == std::io::ErrorKind::NotFound && folder != "history" => return Ok(out),
        entries => entries?,
    };
    for entry in entries {
        let entry = entry?;
        let id = entry.file_name().to_string_lossy().into_owned();
        if !is_id(&id, 32) || !fs::symlink_metadata(entry.path())?.is_dir() {
            continue;
        }
        if out.len() >= max {
            return Err(AppError::new("too_large", root.display().to_string()));
        }
        let subject = format!("{folder}/{id}").trim_start_matches("history/").to_string();
        match read_chain(root, &subject) {
            Ok(chain) => {
                chain_issues(&chain, Some(&id), issues);
                out.push((id, chain));
            }
            Err(e) if e.code == "too_large" => issues.push(Issue { code: "damaged", container: Some(id), detail: e.detail }),
            Err(e) => return Err(e),
        }
    }
    Ok(out)
}

fn read(root: &Path) -> AppResult<Loaded> {
    let id = open(root)?;
    let mut issues = Vec::new();
    let project = read_chain(root, PROJECT)?;
    chain_issues(&project, None, &mut issues);
    let info = project
        .last_head()
        .and_then(|h| project.events.iter().find(|(i, _)| i == h))
        .and_then(|(_, e)| match &e.body {
            Body::Create { info } | Body::Configure { info } => Some(info.clone()),
            _ => None,
        })
        .ok_or_else(|| AppError::new(if project.newer { "project_newer" } else { "history_incomplete" }, ""))?;
    let mut containers = BTreeMap::new();
    for (name, chain) in chains(root, "history", MAX_CONTAINERS, &mut issues)? {
        // A folder without any event is an attempt that did not finish
        if let Some(state) = fold(&chain) {
            containers.insert(name, (chain, state));
        } else if !chain.events.is_empty() {
            issues.push(Issue { code: "damaged", container: Some(name), detail: String::new() });
        }
    }
    let mut names: HashMap<String, Vec<&String>> = HashMap::new();
    for (cid, (_, s)) in &containers {
        names.entry(s.name.to_ascii_lowercase()).or_default().push(cid);
    }
    for ids in names.values().filter(|v| v.len() > 1) {
        for cid in ids {
            issues.push(Issue { code: "duplicateName", container: Some((*cid).clone()), detail: containers[*cid].1.name.clone() });
        }
    }
    let marks = Marks::new(&containers);
    let transmittals = transmittal::read_all(root, &mut issues)?;
    Ok(Loaded { id, info, project, containers, transmittals, issues, marks })
}

impl Loaded {
    fn container(&self, id: &str) -> AppResult<&(Chain, ContainerState)> {
        self.containers.get(id).ok_or_else(|| AppError::new("unknown_container", ""))
    }

    /// Another container has the same name
    fn name_doubled(&self, id: &str) -> bool {
        self.issues.iter().any(|i| i.code == "duplicateName" && i.container.as_deref() == Some(id))
    }

    /// The name that the project's pattern makes of these values, and the values it used
    fn name_for(&self, values: &BTreeMap<String, String>) -> AppResult<(String, BTreeMap<String, String>)> {
        let pattern = Pattern::parse(&self.info.pattern)?;
        let mut fields = BTreeMap::new();
        for f in pattern.fields() {
            let v = if f.name == "project" { self.info.code.clone() } else { values.get(&f.name).map(|v| v.trim().to_string()).unwrap_or_default() };
            fields.insert(f.name, v);
        }
        Ok((pattern.render(&fields)?, fields))
    }

    fn name_taken(&self, name: &str) -> bool {
        self.containers.values().any(|(_, s)| s.name.eq_ignore_ascii_case(name))
    }

    fn source_status(&self, s: &SourceRef) -> (Freshness, Option<String>) {
        if self.marks.place.get(&s.version) != Some(&s.container) {
            (Freshness::Missing, None)
        } else if let Some(n) = self.marks.newer.get(&s.version) {
            (Freshness::Newer, Some(n.clone()))
        } else if self.marks.stale.contains(&s.version) {
            (Freshness::Upstream, None)
        } else {
            (Freshness::Current, None)
        }
    }

    fn sources(&self, v: &Version) -> Vec<SourceView> {
        v.content
            .sources
            .iter()
            .map(|s| {
                let (status, newer) = self.source_status(s);
                let name = self.containers.get(&s.container).map(|(_, c)| c.name.clone()).unwrap_or_default();
                SourceView { container: s.container.clone(), version: s.version.clone(), name, revision: s.revision.clone(), status, newer }
            })
            .collect()
    }

    fn view(self, root: &Path) -> AppResult<ProjectView> {
        let mut containers: Vec<ContainerView> = self.containers.iter().map(|(id, (chain, s))| self.container_view(id, chain, s)).collect();
        containers.sort_by_key(|c| c.name.to_lowercase());
        let mut transmittals: Vec<TransmittalView> = self.transmittals.iter().map(|(id, t)| t.view(id, &self)).collect();
        transmittals.sort_by(|a, b| (&b.number, &b.time).cmp(&(&a.number, &a.time)));
        Ok(ProjectView {
            path: root.display().to_string(),
            fields: Pattern::parse(&self.info.pattern)?.fields(),
            conflict: self.project.heads.len() > 1,
            id: self.id,
            info: self.info,
            heads: self.project.heads,
            containers,
            transmittals,
            issues: self.issues,
        })
    }

    fn container_view(&self, id: &str, chain: &Chain, s: &ContainerState) -> ContainerView {
        let versions: Vec<VersionView> = s
            .versions
            .iter()
            .map(|v| {
                let replaced = v.set_aside || (v.stage != Stage::Wip && s.latest(v.stage).is_some_and(|l| l.id != v.id));
                VersionView {
                    id: v.id.clone(),
                    stage: v.stage,
                    state: if replaced { "archived" } else { v.stage.folder() },
                    revision: v.content.revision.clone(),
                    suitability: v.content.suitability.clone(),
                    sha256: v.content.sha256.clone(),
                    bytes: v.content.bytes,
                    path: v.content.path.clone(),
                    note: v.content.note.clone(),
                    time: v.time.clone(),
                    by: v.by.clone(),
                    person: v.person.clone(),
                    accepted: v.accepted.clone(),
                    set_aside: v.set_aside,
                    sources: self.sources(v),
                }
            })
            .collect();
        let has = |f: Freshness| versions.iter().rev().find(|v| !v.set_aside).is_some_and(|v| v.sources.iter().any(|x| x.status == f));
        let freshness = if has(Freshness::Newer) {
            Freshness::Newer
        } else if has(Freshness::Upstream) {
            Freshness::Upstream
        } else {
            Freshness::Current
        };
        let ends = if chain.heads.len() > 1 { chain.heads.as_slice() } else { &[] };
        ContainerView {
            id: id.to_string(),
            name: s.name.clone(),
            fields: s.fields.clone(),
            type_key: s.type_key.clone(),
            original_name: s.original_name.clone(),
            title: s.title.clone(),
            description: s.description.clone(),
            author: s.author.clone(),
            heads: chain.heads.clone(),
            conflict: chain.events.iter().filter(|(i, _)| ends.contains(i)).map(|(i, e)| event_view(i, e)).collect(),
            history: chain.events.iter().rev().map(|(i, e)| event_view(i, e)).collect(),
            versions,
            freshness,
            locked: chain.writable().is_err(),
        }
    }
}

pub fn load(root: &Path) -> AppResult<ProjectView> {
    read(root)?.view(root)
}

// ------------------------------------------------------------------ writing

/// One line of text from the interface: no control characters, not longer than `max`.
fn line(field: &'static str, text: &str, max: usize, required: bool) -> AppResult<String> {
    let t: String = text.trim().chars().map(|c| if names::deceptive(c) { ' ' } else { c }).collect();
    if t.chars().count() > max {
        return Err(AppError::new("text_too_long", field));
    }
    if required && t.is_empty() {
        return Err(AppError::new("text_missing", field));
    }
    Ok(t)
}

fn text(field: &'static str, value: &str, max: usize) -> AppResult<String> {
    let t: String = value.trim().chars().filter(|c| !names::deceptive(*c) || *c == '\n').collect();
    if t.chars().count() > max {
        return Err(AppError::new("text_too_long", field));
    }
    Ok(t)
}

fn author_ok(author: &str) -> AppResult<String> {
    line("authorName", author, 100, false).and_then(|a| if a.is_empty() { Err(AppError::new("author_missing", "")) } else { Ok(a) })
}

fn info_ok(info: &ProjectInfo) -> AppResult<ProjectInfo> {
    let pattern = info.pattern.trim().to_string();
    Pattern::parse(&pattern)?;
    let code = info.code.trim().to_string();
    if code.is_empty() || code.len() > 12 || !code.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err(AppError::new("bad_field", "project"));
    }
    Ok(ProjectInfo { name: line("name", &info.name, 200, true)?, code, description: text("description", &info.description, 4000)?, pattern })
}

/// Create a project in a new folder below `parent`. Returns the folder.
pub fn create(parent: &Path, info: &ProjectInfo, author: &str) -> AppResult<PathBuf> {
    let author = author_ok(author)?;
    let info = info_ok(info)?;
    if !parent.is_absolute() {
        return Err(AppError::new("not_a_folder", parent.display().to_string()));
    }
    let root = parent.join(names::folder_name(&info.name)?);
    fs::create_dir_all(parent)?;
    make(&root, info, &author)?;
    Ok(root)
}

fn make(root: &Path, info: ProjectInfo, author: &str) -> AppResult<()> {
    fs::create_dir(root).map_err(|e| if e.kind() == std::io::ErrorKind::AlreadyExists { AppError::new("folder_exists", root.display().to_string()) } else { e.into() })?;
    fill(root, info, author).inspect_err(|_| {
        // Only what was made a moment ago; without this a second attempt would find the name taken
        let _ = fs::remove_dir_all(root);
    })
}

fn fill(root: &Path, info: ProjectInfo, author: &str) -> AppResult<()> {
    for dir in ["history/project", "wip", "shared", "published"] {
        names::ensure_dir(root, dir)?;
    }
    fs::write(root.join("README.txt"), README)?;
    write_event(root, PROJECT, vec![], author, Body::Create { info })?;
    // Last, so that a folder with a marker is always a whole project
    let marker = Marker { format: MARKER_FORMAT.into(), version: MARKER_VERSION, id: unique_id(), created: iso_time(std::time::SystemTime::now()) };
    crate::settings::write_json_atomic(&root.join(MARKER), &marker)
}

/// Change the project's name, code, description or pattern. Also settles two changes made at the same time.
pub fn configure(root: &Path, author: &str, heads: &[String], info: &ProjectInfo) -> AppResult<()> {
    let author = author_ok(author)?;
    let info = info_ok(info)?;
    let p = read(root)?;
    p.project.writable()?;
    p.project.expect_heads(heads)?;
    write_event(root, PROJECT, p.project.heads, &author, Body::Configure { info })?;
    Ok(())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SourcePick {
    pub container: String,
    pub version: String,
}

fn source_refs(p: &Loaded, own: Option<&str>, picks: &[SourcePick]) -> AppResult<Vec<SourceRef>> {
    let mut out: Vec<SourceRef> = Vec::new();
    for pick in picks {
        let (_, state) = p.container(&pick.container)?;
        let v = state.version(&pick.version).ok_or_else(|| AppError::new("unknown_container", ""))?;
        if own == Some(pick.container.as_str()) {
            return Err(AppError::new("own_source", state.name.clone()));
        }
        let s = SourceRef { container: pick.container.clone(), version: v.id.clone(), revision: v.content.revision.clone(), sha256: v.content.sha256.clone() };
        if !out.contains(&s) {
            out.push(s);
        }
    }
    if out.len() > 200 {
        return Err(AppError::new("too_large", ""));
    }
    Ok(out)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Registration {
    pub file: PathBuf,
    pub fields: BTreeMap<String, String>,
    pub title: String,
    pub description: String,
    pub author: String,
    pub note: String,
    pub sources: Vec<SourcePick>,
}

fn known_type(file: &Path) -> AppResult<String> {
    if !file.is_file() {
        return Err(AppError::new("not_a_file", file.display().to_string()));
    }
    let key = type_key(file);
    if names::known_type(&file.to_string_lossy(), Some(&key)) { Ok(key) } else { Err(AppError::new("type_not_known", file.file_name().unwrap_or_default().to_string_lossy())) }
}

/// The ending a copy gets: the file's own, in small letters.
fn ending(file: &Path, key: &str) -> String {
    if key == "tdu-project" {
        return "tdu.json".into();
    }
    file.extension().map(|e| e.to_string_lossy().to_ascii_lowercase()).unwrap_or_default()
}

/// Register a file as a new container. The original stays as it is; the project gets a copy.
pub fn register(root: &Path, author: &str, r: &Registration) -> AppResult<String> {
    let author = author_ok(author)?;
    let p = read(root)?;
    p.project.writable()?;
    if p.containers.len() + MARGIN > MAX_CONTAINERS {
        return Err(AppError::new("project_full", ""));
    }
    let key = known_type(&r.file)?;
    let (name, fields) = p.name_for(&r.fields)?;
    if p.name_taken(&name) {
        return Err(AppError::new("name_taken", name));
    }
    let title = line("title", &r.title, 200, true)?;
    let description = text("description", &r.description, 4000)?;
    let responsible = line("author", &r.author, 100, true)?;
    let note = text("note", &r.note, 2000)?;
    let sources = source_refs(&p, None, &r.sources)?;
    let original_name: String = r.file.file_name().unwrap_or_default().to_string_lossy().chars().filter(|c| !names::deceptive(*c)).take(200).collect();

    let id = unique_id();
    let file_name = format!("{name}.{}", ending(&r.file, &key));
    let claim = Claim::new(root, "wip", &name)?;
    let version = Claim::new(root, &format!("{}/versions", claim.rel), "P01.01")?;
    let recorded = version.path.join(&file_name);
    let (sha256, bytes) = copy_new(&r.file, &recorded)?;
    copy_new(&recorded, &claim.path.join(&file_name))?;
    let content = Content { revision: "P01.01".into(), suitability: "S0".into(), sha256, bytes, path: format!("{}/{file_name}", version.rel), note, sources };
    let folder = claim.folder().to_string();
    write_event(root, &id, vec![], &author, Body::Register { name, fields, folder, file_name, type_key: key, original_name, title, description, author: responsible, content })?;
    version.keep();
    claim.keep();
    protect(&recorded);
    Ok(id)
}

/// The chain of a container that may be changed now, based on what the person saw.
fn editable<'a>(p: &'a Loaded, id: &str, heads: &[String]) -> AppResult<&'a (Chain, ContainerState)> {
    let c = p.container(id)?;
    c.0.writable()?;
    c.0.expect_heads(heads)?;
    if c.0.heads.len() != 1 {
        return Err(AppError::new("in_conflict", c.1.name.clone()));
    }
    Ok(c)
}

/// Copying can take minutes: look once more, just before the event is written.
fn still(root: &Path, id: &str, heads: &[String]) -> AppResult<()> {
    let chain = read_chain(root, id)?;
    chain.writable()?;
    chain.expect_heads(heads)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Recording {
    /// A file to take instead of the working file
    pub file: Option<PathBuf>,
    pub note: String,
    pub sources: Vec<SourcePick>,
}

/// Record the working file (or another file that takes its place) as a new version in work.
pub fn record(root: &Path, author: &str, id: &str, heads: &[String], r: &Recording) -> AppResult<()> {
    let author = author_ok(author)?;
    let p = read(root)?;
    let (_, state) = editable(&p, id, heads)?;
    let note = text("note", &r.note, 2000)?;
    let sources = source_refs(&p, Some(id), &r.sources)?;
    let working = inside(root, &state.working_path())?;
    let from = match &r.file {
        Some(f) => {
            if known_type(f)? != state.type_key {
                return Err(AppError::new("other_type", state.type_key.clone()));
            }
            replaceable(state, &working)?;
            f.clone()
        }
        None => working.clone(),
    };
    let revision = state.next_revision(Stage::Wip);
    let claim = Claim::new(root, &format!("wip/{}/versions", state.folder), &revision)?;
    let target = claim.path.join(&state.file_name);
    let (sha256, bytes) = copy_new(&from, &target)?;
    if let Some(last) = state.latest(Stage::Wip) {
        if last.content.sha256 == sha256 && last.content.sources == sources && note.is_empty() {
            return Err(AppError::new("nothing_changed", state.name.clone()));
        }
    }
    let content = Content { revision, suitability: "S0".into(), sha256, bytes, path: format!("{}/{}", claim.rel, state.file_name), note, sources };
    still(root, id, heads)?;
    write_event(root, id, heads.to_vec(), &author, Body::Record { content })?;
    claim.keep();
    protect(&target);
    if r.file.is_some() {
        replace_working(root, state, &target).map_err(|e| AppError::new("working_not_replaced", e.detail))?;
    }
    Ok(())
}

/// The file of a recorded version, if it still is what was recorded.
fn recorded(root: &Path, v: &Version) -> AppResult<PathBuf> {
    let file = inside(root, &v.content.path)?;
    if file.is_file() && sha256_file(&file)? == v.content.sha256 { Ok(file) } else { Err(AppError::new("recorded_changed", v.content.path.clone())) }
}

/// Whether the working file can give up its place: nobody has it open in Builder, which would save over the new
/// one without a warning, and it holds no change that nobody recorded, which would be lost from sight.
fn replaceable(state: &ContainerState, working: &Path) -> AppResult<()> {
    if !working.is_file() {
        return Ok(());
    }
    if builder_lock(working).is_some() {
        return Err(AppError::new("open_in_builder", state.name.clone()));
    }
    let now = sha256_file(working)?;
    if state.versions.iter().any(|v| v.content.sha256 == now) { Ok(()) } else { Err(AppError::new("working_changed", state.name.clone())) }
}

/// Move the working file out of the way, into a folder with today's date.
fn put_aside(root: &Path, state: &ContainerState) -> AppResult<()> {
    let working = inside(root, &state.working_path())?;
    if working.is_file() {
        let today = &iso_time(std::time::SystemTime::now())[..10];
        let earlier = Claim::new(root, &format!("wip/{}/earlier", state.folder), today)?;
        fs::rename(&working, earlier.path.join(&state.file_name))?;
        earlier.keep();
    }
    Ok(())
}

/// Put a copy of `from` in the place of the working file. The earlier one is kept beside it.
fn replace_working(root: &Path, state: &ContainerState, from: &Path) -> AppResult<()> {
    put_aside(root, state)?;
    copy_new(from, &inside(root, &state.working_path())?)?;
    Ok(())
}

/// Give a container another name. Only while nobody relies on it: before it is shared, or when another container
/// has the same name, which happens when two people add files without seeing each other.
pub fn rename(root: &Path, author: &str, id: &str, heads: &[String], values: &BTreeMap<String, String>) -> AppResult<()> {
    let author = author_ok(author)?;
    let p = read(root)?;
    let (_, state) = editable(&p, id, heads)?;
    if state.versions.iter().any(|v| v.stage != Stage::Wip) && !p.name_doubled(id) {
        return Err(AppError::new("already_shared", state.name.clone()));
    }
    let (name, fields) = p.name_for(values)?;
    if p.name_taken(&name) {
        return Err(AppError::new("name_taken", name));
    }
    let working = inside(root, &state.working_path())?;
    replaceable(state, &working)?;
    let last = state.latest(Stage::Wip).ok_or_else(|| AppError::new("not_a_file", state.name.clone()))?;
    let from = if working.is_file() { working } else { recorded(root, last)? };
    let ending = state.file_name.strip_prefix(&state.name).filter(|e| e.starts_with('.')).unwrap_or_default();
    let file_name = format!("{name}{ending}");
    let claim = Claim::new(root, "wip", &name)?;
    copy_new(&from, &claim.path.join(&file_name))?;
    still(root, id, heads)?;
    let folder = claim.folder().to_string();
    write_event(root, id, heads.to_vec(), &author, Body::Rename { name, fields, folder, file_name })?;
    claim.keep();
    // From now on the file under the new name counts, so the other must not be taken for it
    put_aside(root, state).map_err(|e| AppError::new("working_not_replaced", e.detail))
}

pub fn describe(root: &Path, author: &str, id: &str, heads: &[String], title: &str, description: &str, responsible: &str) -> AppResult<()> {
    let author = author_ok(author)?;
    let p = read(root)?;
    editable(&p, id, heads)?;
    let body = Body::Describe { title: line("title", title, 200, true)?, description: text("description", description, 4000)?, author: line("author", responsible, 100, true)? };
    write_event(root, id, heads.to_vec(), &author, body)?;
    Ok(())
}

/// Something the check before a move found. An error stops the move, a warning has to be accepted.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Finding {
    pub code: &'static str,
    pub error: bool,
    pub detail: String,
}

fn findings(root: &Path, p: &Loaded, id: &str, to: Stage, person: &str) -> AppResult<Vec<Finding>> {
    let (chain, state) = p.container(id)?;
    let mut out = Vec::new();
    let mut add = |code, error, detail: String| out.push(Finding { code, error, detail });
    chain.writable()?;
    if chain.heads.len() > 1 {
        add("conflict", true, String::new());
    }
    if p.name_doubled(id) {
        add("duplicateName", true, state.name.clone());
    }
    let from = match to {
        Stage::Wip => return Err(AppError::new("internal", "state")),
        Stage::Shared => state.latest(Stage::Wip),
        Stage::Published => state.latest(Stage::Shared),
    };
    let Some(from) = from else {
        add("nothingToMove", true, String::new());
        return Ok(out);
    };
    let file = inside(root, &from.content.path)?;
    if !file.is_file() {
        add("fileMissing", true, from.content.path.clone());
    } else if sha256_file(&file)? != from.content.sha256 {
        add("fileChanged", true, from.content.path.clone());
    } else if state.type_key == "coypub" {
        if let Ok(info) = coypub_info(&file) {
            if info.linked_files > 0 {
                add("linkedFiles", false, info.linked_files.to_string());
            }
        }
    }
    if to == Stage::Shared {
        let working = inside(root, &state.working_path())?;
        if builder_lock(&working).is_some() {
            // Whether it differs says little then: the newest work is not in the file yet
            add("builderOpen", false, String::new());
        } else if working.is_file() && sha256_file(&working)? != from.content.sha256 {
            add("workingChanged", false, String::new());
        }
    }
    let sources = p.sources(from);
    let names = |f: &dyn Fn(&SourceView) -> bool| sources.iter().filter(|s| f(s)).map(|s| format!("{} {}", s.name, s.revision)).collect::<Vec<_>>().join(", ");
    let outdated = names(&|s| matches!(s.status, Freshness::Newer | Freshness::Upstream));
    if !outdated.is_empty() {
        add("outdated", false, outdated);
    }
    let private = names(&|s| p.containers.get(&s.container).is_some_and(|(_, c)| {
        let sha = c.version(&s.version).map(|v| &v.content.sha256);
        !c.versions.iter().any(|v| v.stage != Stage::Wip && Some(&v.content.sha256) == sha)
    }));
    if !private.is_empty() {
        add("sourceNotShared", false, private);
    }
    if let Some(l) = state.latest(to).filter(|l| l.content.sha256 == from.content.sha256) {
        add("sameContent", false, l.content.revision.clone());
    }
    if !Pattern::parse(&p.info.pattern)?.matches(&state.name) {
        add("namePattern", false, p.info.pattern.clone());
    }
    if to == Stage::Published && !person.is_empty() && person.to_lowercase() == state.author.to_lowercase() {
        add("samePerson", false, person.to_string());
    }
    Ok(out)
}

/// What the check says before a container is shared or published.
pub fn check(root: &Path, id: &str, to: Stage, person: &str) -> AppResult<Vec<Finding>> {
    findings(root, &read(root)?, id, to, person.trim())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MoveRequest {
    pub to: Stage,
    pub suitability: String,
    pub person: String,
    pub note: String,
    pub accepted: Vec<String>,
}

/// Share or publish: a new revision with a copy of its own.
pub fn advance(root: &Path, author: &str, id: &str, heads: &[String], m: &MoveRequest) -> AppResult<()> {
    let author = author_ok(author)?;
    let person = line("person", &m.person, 100, true)?;
    let suitability = m.suitability.trim().to_string();
    if suitability.is_empty() || suitability.len() > 12 || !suitability.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err(AppError::new("bad_field", "suitability"));
    }
    let note = text("note", &m.note, 2000)?;
    let p = read(root)?;
    let (_, state) = editable(&p, id, heads)?;
    let found = findings(root, &p, id, m.to, &person)?;
    if let Some(f) = found.iter().find(|f| f.error) {
        return Err(AppError::new("check_failed", f.code));
    }
    if found.iter().any(|f| !m.accepted.iter().any(|a| a == f.code)) {
        return Err(AppError::new("check_warnings", ""));
    }
    let source_stage = if m.to == Stage::Shared { Stage::Wip } else { Stage::Shared };
    let from = state.latest(source_stage).ok_or_else(|| AppError::new("check_failed", "nothingToMove"))?;
    let revision = state.next_revision(m.to);
    let claim = Claim::new(root, &format!("{}/{}", m.to.folder(), state.name), &revision)?;
    let target = claim.path.join(&state.file_name);
    let (sha256, bytes) = copy_new(&inside(root, &from.content.path)?, &target)?;
    // The check hashed the source; the copy, read back from the disk, must be the same
    if sha256 != from.content.sha256 || sha256_file(&target)? != sha256 {
        return Err(AppError::new("check_failed", "fileChanged"));
    }
    let content = Content { revision, suitability, sha256, bytes, path: format!("{}/{}", claim.rel, state.file_name), note, sources: from.content.sources.clone() };
    let accepted = found.iter().map(|f| f.code.to_string()).collect();
    still(root, id, heads)?;
    write_event(root, id, heads.to_vec(), &author, Body::Move { to: m.to, from: from.id.clone(), person, accepted, content })?;
    claim.keep();
    protect(&target);
    Ok(())
}

/// End a conflict: `chosen` counts, the versions of the other ends are kept as set aside.
pub fn resolve(root: &Path, author: &str, id: &str, heads: &[String], chosen: &str) -> AppResult<()> {
    let author = author_ok(author)?;
    let p = read(root)?;
    let (chain, state) = p.container(id)?;
    chain.writable()?;
    chain.expect_heads(heads)?;
    if chain.heads.len() < 2 || !chain.heads.iter().any(|h| h == chosen) {
        return Err(AppError::new("changed_meanwhile", state.name.clone()));
    }
    write_event(root, id, chain.heads.clone(), &author, Body::Resolve { chosen: chosen.to_string() })?;
    Ok(())
}

// ------------------------------------------------------------------ files of a project

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CoypubInfo {
    pub name: String,
    pub tool_version: String,
    pub saved_at: String,
    pub revision: i64,
    pub crs: Option<String>,
    /// Files outside the document that it refers to
    pub linked_files: usize,
    #[serde(skip)]
    source_hashes: HashSet<String>,
}

fn coypub_info(file: &Path) -> AppResult<CoypubInfo> {
    let mut db = sqlite::Database::open(file)?;
    let row = db.table("project", 1)?.and_then(|r| r.into_iter().next()).ok_or_else(|| AppError::new("parse", "project"))?;
    let get = |k: &str| row.get(k).and_then(|v| v.text()).map(|t| t.chars().take(200).collect::<String>());
    if get("app").as_deref() != Some("coypu-builder") {
        return Err(AppError::new("parse", "app"));
    }
    let files = db.table("source_file", 10_000)?.unwrap_or_default();
    Ok(CoypubInfo {
        name: get("name").unwrap_or_default(),
        tool_version: get("tool_version").unwrap_or_default(),
        saved_at: get("saved_at").unwrap_or_default(),
        revision: row.get("revision").and_then(|v| v.int()).unwrap_or(0),
        crs: get("crs"),
        linked_files: files.iter().filter(|f| f.get("storage").and_then(|v| v.text()) == Some("linked")).count(),
        source_hashes: files.iter().filter_map(|f| f.get("sha256")?.text().map(String::from)).collect(),
    })
}

/// Who has a document open in COYPU Builder.
#[derive(Debug, Default, Serialize)]
pub struct BuilderLock {
    pub user: String,
    pub host: String,
    pub time: String,
    /// On another computer, where nobody can see from here whether Builder still runs
    pub elsewhere: bool,
}

/// The lock Builder writes beside a document, as far as it matters here.
#[derive(Deserialize)]
struct LockRecord {
    pid: u32,
    host: String,
    #[serde(default)]
    user: String,
    #[serde(default)]
    time: String,
    #[serde(default)]
    started: serde_json::Value,
}

/// The lock beside a document, when it counts. Builder leaves its lock behind when it is stopped from outside, and
/// takes over such a lock itself: the rule here is Builder's own (docs/data-contracts/project-file.md there).
fn builder_lock(file: &Path) -> Option<BuilderLock> {
    let name = format!("{}.lock", file.file_name()?.to_string_lossy());
    let lock = file.with_file_name(name);
    let bytes = match fs::symlink_metadata(&lock).and_then(|m| if m.is_file() && m.len() < 16 * 1024 { fs::read(&lock) } else { Ok(vec![]) }) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return None,
        // A lock that cannot be read may well be held: better to refuse once too often than to replace an open file
        Err(_) => return Some(BuilderLock::default()),
        Ok(bytes) => bytes,
    };
    match serde_json::from_slice::<LockRecord>(&bytes).ok() {
        Some(r) => {
            let started = r.started.as_str().unwrap_or_default();
            process::still_runs(&r.host, r.pid, started).then(|| BuilderLock { elsewhere: !process::is_here(&r.host), user: r.user, host: r.host, time: r.time })
        }
        // It is being written at this moment, or it is no lock of Builder
        None => {
            let old = fs::symlink_metadata(&lock).ok()?.modified().ok()?.elapsed().is_ok_and(|t| t.as_secs() >= 2);
            (!old).then(BuilderLock::default)
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileFacts {
    pub name: String,
    pub type_key: String,
    pub bytes: u64,
    pub sha256: String,
    /// A container that already has this content: its name and revision
    pub known_as: Option<String>,
    /// Versions this file was made from, as far as the file itself says so
    pub sources: Vec<SourceRef>,
    pub coypub: Option<CoypubInfo>,
}

/// The part of COYPU Designer's documents (its docs/data-contracts/exchange.md) that matters here.
#[derive(Deserialize)]
struct DesignerDocument {
    format: String,
    version: u32,
    #[serde(default)]
    sources: Vec<DesignerSource>,
}

#[derive(Deserialize)]
struct DesignerSource {
    sha256: String,
}

/// The SHA-256 of the files a JSON file was made from, when it is an input or a result of COYPU Designer. The file
/// says what it is in `format`; its name says nothing.
fn designer_sources(file: &Path) -> HashSet<String> {
    let small = fs::metadata(file).is_ok_and(|m| m.len() <= 64 * 1024 * 1024);
    let doc = small.then(|| crate::settings::read_json::<DesignerDocument>(file)).flatten();
    doc.filter(|d| matches!(d.format.as_str(), "coypu-designer-input" | "coypu-designer-result") && d.version == 1)
        .map(|d| d.sources.into_iter().map(|s| s.sha256.to_ascii_lowercase()).collect())
        .unwrap_or_default()
}

fn known_sources(p: &Loaded, made_from: &HashSet<String>, own: Option<&str>) -> Vec<SourceRef> {
    let mut out = Vec::new();
    for (cid, (_, s)) in p.containers.iter().filter(|(cid, _)| own != Some(cid.as_str())) {
        // The same content can be a draft, shared and published: the one that counts most is the source
        let best = s.versions.iter().filter(|v| !v.set_aside && made_from.contains(&v.content.sha256)).max_by_key(|v| v.stage);
        if let Some(v) = best {
            out.push(SourceRef { container: cid.clone(), version: v.id.clone(), revision: v.content.revision.clone(), sha256: v.content.sha256.clone() });
        }
    }
    out
}

/// The SHA-256 of what a file was made from, as far as the file itself says so.
fn made_from(file: &Path, type_key: &str, coypub: Option<&CoypubInfo>) -> HashSet<String> {
    match (type_key, coypub) {
        (_, Some(info)) => info.source_hashes.clone(),
        ("json", None) => designer_sources(file),
        _ => HashSet::new(),
    }
}

/// Look at a file before it is registered or takes the place of a working file.
pub fn inspect(root: &Path, file: &Path, own: Option<&str>) -> AppResult<FileFacts> {
    let type_key = known_type(file)?;
    let p = read(root)?;
    let sha256 = sha256_file(file)?;
    let coypub = if type_key == "coypub" { coypub_info(file).ok() } else { None };
    let known_as = p.containers.values().find_map(|(_, s)| s.versions.iter().rev().find(|v| v.content.sha256 == sha256).map(|v| format!("{} {}", s.name, v.content.revision)));
    Ok(FileFacts {
        name: file.file_name().unwrap_or_default().to_string_lossy().into_owned(),
        bytes: fs::metadata(file)?.len(),
        sources: known_sources(&p, &made_from(file, &type_key, coypub.as_ref()), own),
        type_key,
        sha256,
        known_as,
        coypub,
    })
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkingView {
    pub path: String,
    pub exists: bool,
    /// The file differs from the newest recorded version in work. Not known while Builder has it open.
    pub changed: Option<bool>,
    pub lock: Option<BuilderLock>,
    pub coypub: Option<CoypubInfo>,
    pub sources: Vec<SourceRef>,
}

/// The state of a container's working file. Reads the whole file to compare its SHA-256.
pub fn working(root: &Path, id: &str) -> AppResult<WorkingView> {
    let p = read(root)?;
    let (_, state) = p.container(id)?;
    let path = inside(root, &state.working_path())?;
    let exists = path.is_file();
    let is_coypub = exists && state.type_key == "coypub";
    let coypub = if is_coypub { coypub_info(&path).ok() } else { None };
    let lock = if is_coypub { builder_lock(&path) } else { None };
    // Reading a large file takes a while, and on Windows Builder cannot save while somebody reads it
    let changed = if !exists || lock.is_some() { None } else { Some(state.latest(Stage::Wip).map(|v| &v.content.sha256) != Some(&sha256_file(&path)?)) };
    Ok(WorkingView {
        path: path.display().to_string(),
        exists,
        changed,
        lock,
        sources: known_sources(&p, &if exists { made_from(&path, &state.type_key, coypub.as_ref()) } else { HashSet::new() }, Some(id)),
        coypub,
    })
}

/// The working file, made again from the newest version in work when it is missing.
pub fn working_file(root: &Path, id: &str) -> AppResult<(PathBuf, String)> {
    let p = read(root)?;
    let (_, state) = p.container(id)?;
    let path = inside(root, &state.working_path())?;
    if !path.is_file() {
        let last = state.latest(Stage::Wip).ok_or_else(|| AppError::new("not_a_file", state.name.clone()))?;
        copy_new(&recorded(root, last)?, &path)?;
    }
    Ok((path, state.type_key.clone()))
}

/// The file of one recorded version.
pub fn version_file(root: &Path, id: &str, version: &str) -> AppResult<PathBuf> {
    let p = read(root)?;
    let v = p.container(id)?.1.version(version).ok_or_else(|| AppError::new("unknown_container", ""))?;
    let path = inside(root, &v.content.path)?;
    if path.is_file() { Ok(path) } else { Err(AppError::new("not_a_file", v.content.path.clone())) }
}

/// The file of one recorded version of a Builder project, to look at. It must still be what was recorded, and it gets its
/// read-only attribute back if that is missing: Builder then opens it for reading whichever way it is opened.
pub fn version_to_view(root: &Path, id: &str, version: &str) -> AppResult<PathBuf> {
    let p = read(root)?;
    let (_, state) = p.container(id)?;
    if state.type_key != "coypub" {
        return Err(AppError::new("not_openable", state.type_key.clone()));
    }
    let file = recorded(root, state.version(version).ok_or_else(|| AppError::new("unknown_container", ""))?)?;
    protect(&file);
    Ok(file)
}

/// The container that a path below the project folder belongs to, as its working file or as a recorded version.
pub fn container_at(root: &Path, rel: &str) -> AppResult<Option<String>> {
    let is = |path: &str| crate::builder::same(path, rel);
    Ok(read(root)?.containers.iter().find(|(_, (_, s))| is(&s.working_path()) || s.versions.iter().any(|v| is(&v.content.path))).map(|(id, _)| id.clone()))
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Verification {
    pub files: usize,
    pub problems: Vec<Problem>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Problem {
    /// The container or the transmittal
    pub container: String,
    pub name: String,
    /// Of the container, or the file of the transmittal
    pub revision: String,
    /// `missing`, `changed` or `unreadable`
    pub code: &'static str,
}

/// Compare every recorded file with the SHA-256 in the history.
pub fn verify(root: &Path) -> AppResult<Verification> {
    let p = read(root)?;
    let mut out = Verification { files: 0, problems: vec![] };
    for (id, (_, s)) in &p.containers {
        for v in &s.versions {
            out.files += 1;
            if let Some(code) = compare(root, &v.content.path, &v.content.sha256) {
                out.problems.push(Problem { container: id.clone(), name: s.name.clone(), revision: v.content.revision.clone(), code });
            }
        }
    }
    for (id, t) in &p.transmittals {
        t.verify(root, id, &mut out);
    }
    Ok(out)
}

/// `missing`, `changed` or `unreadable`, when a file is not what it should be.
fn compare(root: &Path, rel: &str, sha256: &str) -> Option<&'static str> {
    let Ok(file) = inside(root, rel) else { return Some("missing") };
    match sha256_file(&file) {
        Ok(sha) if sha.eq_ignore_ascii_case(sha256) => None,
        Ok(_) => Some("changed"),
        Err(_) if matches!(file.try_exists(), Ok(false)) => Some("missing"),
        // Another program holds it, or the person may not read it
        Err(_) => Some("unreadable"),
    }
}

pub use history::{ProjectInfo as Info, Stage as MoveTarget};
pub use transmittal::{inspect_received, issue, place, receive, Received, TransmittalRequest, TransmittalView};
use transmittal::Transmittal;

#[cfg(test)]
mod tests;
