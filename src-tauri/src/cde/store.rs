//! Projects of the local CDE. A project is a folder the user chose; its records (delivery plan, issues,
//! change log) live in `<project>/.coypu-cde/`. The user interface names a project only by the handle the
//! registry gave it, and every path inside a project is checked by [`safe`].

use super::audit;
use super::model::{
    Deliverable, FieldKind, Issue, IssueComment, KnownProject, Preset, Project, State, StoredDocument, Transition, ViewpointRef, SCHEMA,
};
use super::naming::{self, check_fields, clean_line, clean_text, compose, default_value, is_date, is_datetime, is_guid, new_guid};
use super::{bcf, presets, safe, table};
use crate::error::{AppError, AppResult};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard};

pub const META: &str = ".coypu-cde";
const REGISTRY: &str = "cde-projects.json";
const PROJECT_FILE: &str = "project.json";
const DELIVERABLES_FILE: &str = "deliverables.json";
const ISSUES_FILE: &str = "issues.json";
const DOCUMENTS_FILE: &str = "documents.json";
const MAX_JSON: u64 = 64 * 1024 * 1024;
const MAX_CSV: u64 = 10 * 1024 * 1024;
const MAX_PROJECTS: usize = 200;
pub const MAX_DELIVERABLES: usize = 10_000;
pub const MAX_ISSUES: usize = 10_000;
pub const MAX_COMMENTS: usize = 2_000;
pub const MAX_VIEWPOINTS: usize = 200;
/// A snapshot the user attaches; BCF asks for at most 1500 px on either side.
const MAX_ATTACH_SNAPSHOT: u64 = 5 * 1024 * 1024;
const MAX_SNAPSHOT_SIDE: u32 = 1500;
/// A snapshot brought in with a BCF file.
pub const MAX_SNAPSHOT: u64 = 10 * 1024 * 1024;

const README: &str = "This folder holds the records of a project managed in the COYPU Launcher: the delivery plan
(deliverables.json), issues in the fields of BCF 3.0 (issues.json, issues/), documents brought in with BCF
files (documents/) and the change log (log.jsonl).

Do not edit these files by hand. Every line of the change log carries the checksum of the line before it,
so an edited or deleted line shows up as a broken chain. Back up, copy or archive this folder together
with the project folder.

Tato složka obsahuje záznamy projektu spravovaného v COYPU Launcheru: plán předávaných výstupů
(deliverables.json), připomínky v polích formátu BCF 3.0 (issues.json, issues/), dokumenty převzaté
ze souborů BCF (documents/) a záznam změn (log.jsonl).

Soubory neupravujte ručně. Každý řádek záznamu změn nese kontrolní součet předchozího řádku, takže
upravený nebo smazaný řádek se projeví jako přerušený řetězec. Zálohujte, kopírujte a archivujte
tuto složku spolu se složkou projektu.
";

static LOCK: Mutex<()> = Mutex::new(());

/// Changes to project records are made one at a time.
fn lock() -> MutexGuard<'static, ()> {
    LOCK.lock().unwrap_or_else(|e| e.into_inner())
}

/// What every operation needs from the launcher: where its own files are and who is working.
pub struct Ctx {
    pub config_dir: PathBuf,
    pub author: String,
}

impl Ctx {
    fn author(&self) -> AppResult<String> {
        let a = clean_line(&self.author, 120, "author")?;
        if a.is_empty() {
            return Err(AppError::new("no_author", "set your name for the CDE first"));
        }
        Ok(a)
    }
}

fn now() -> String {
    crate::preview::iso_time(std::time::SystemTime::now())
}

fn required(s: String, what: &str) -> AppResult<String> {
    if s.is_empty() {
        Err(AppError::new("required", what.to_string()))
    } else {
        Ok(s)
    }
}

fn opt(s: String) -> Option<String> {
    (!s.is_empty()).then_some(s)
}

// ------------------------------------------------------------------ JSON files

/// A list file; its `schema` is checked by [`check_schema`] before the items are read.
#[derive(Deserialize)]
struct List<T> {
    items: Vec<T>,
}

#[derive(Serialize)]
struct ListRef<'a, T> {
    schema: u32,
    items: &'a [T],
}

#[derive(Deserialize)]
struct SchemaOnly {
    schema: u32,
}

fn check_schema(bytes: &[u8], what: &str) -> AppResult<()> {
    let s: SchemaOnly = serde_json::from_slice(bytes)?;
    if s.schema > SCHEMA {
        return Err(AppError::new("newer_schema", format!("{what} was written by a newer launcher")));
    }
    Ok(())
}

fn write_json<T: Serialize + ?Sized>(path: &Path, value: &T) -> AppResult<()> {
    let mut bytes = serde_json::to_vec_pretty(value)?;
    bytes.push(b'\n');
    safe::write_atomic(path, &bytes)
}

fn read_list<T: DeserializeOwned>(meta: &Path, file: &str) -> AppResult<Vec<T>> {
    let p = meta.join(file);
    if !p.exists() {
        return Ok(Vec::new());
    }
    let bytes = safe::read_limited(&p, MAX_JSON)?;
    check_schema(&bytes, file)?;
    let l: List<T> = serde_json::from_slice(&bytes)?;
    Ok(l.items)
}

fn write_list<T: Serialize>(meta: &Path, file: &str, items: &[T]) -> AppResult<()> {
    write_json(&meta.join(file), &ListRef { schema: SCHEMA, items })
}

pub fn read_project(meta: &Path) -> AppResult<Project> {
    let bytes = safe::read_limited(&meta.join(PROJECT_FILE), MAX_JSON)?;
    check_schema(&bytes, PROJECT_FILE)?;
    let p: Project = serde_json::from_slice(&bytes)?;
    // A project folder may come from someone else: its conventions get the same checks as a preset
    naming::validate_preset(&p.preset)?;
    Ok(p)
}

// ------------------------------------------------------------------ registry

fn registry_path(config_dir: &Path) -> PathBuf {
    config_dir.join(REGISTRY)
}

fn read_registry(config_dir: &Path) -> Vec<KnownProject> {
    crate::settings::read_json(&registry_path(config_dir)).unwrap_or_default()
}

/// Remove what the CDE keeps in the launcher's own folder: the list of known projects and the user's
/// presets. Project folders and their records are never touched.
pub fn remove_launcher_data(config_dir: &Path) {
    let _guard = lock();
    let _ = fs::remove_file(registry_path(config_dir));
    let dir = presets::dir(config_dir);
    if fs::symlink_metadata(&dir).map(|m| m.is_dir()).unwrap_or(false) {
        let _ = fs::remove_dir_all(&dir);
    }
}

fn write_registry(config_dir: &Path, reg: &[KnownProject]) -> AppResult<()> {
    write_json(&registry_path(config_dir), reg)
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectEntry {
    #[serde(flatten)]
    pub known: KnownProject,
    pub available: bool,
}

pub fn list(ctx: &Ctx) -> Vec<ProjectEntry> {
    let mut reg = read_registry(&ctx.config_dir);
    reg.sort_by(|a, b| b.opened_at.cmp(&a.opened_at));
    reg.into_iter()
        .map(|k| {
            let available = meta_dir(Path::new(&k.path)).is_ok();
            ProjectEntry { known: k, available }
        })
        .collect()
}

fn same_folder(a: &Path, b: &Path) -> bool {
    match (fs::canonicalize(a), fs::canonicalize(b)) {
        (Ok(x), Ok(y)) => x == y,
        _ => false,
    }
}

fn register(ctx: &Ctx, root: &Path, project: &Project) -> AppResult<String> {
    let _g = lock();
    let mut reg = read_registry(&ctx.config_dir);
    let at = now();
    if let Some(k) = reg.iter_mut().find(|k| same_folder(Path::new(&k.path), root)) {
        k.code = project.code.clone();
        k.name = project.name.clone();
        k.opened_at = at;
        let id = k.id.clone();
        write_registry(&ctx.config_dir, &reg)?;
        return Ok(id);
    }
    reg.sort_by(|a, b| b.opened_at.cmp(&a.opened_at));
    reg.truncate(MAX_PROJECTS - 1);
    let id = new_guid();
    reg.push(KnownProject { id: id.clone(), path: root.display().to_string(), code: project.code.clone(), name: project.name.clone(), opened_at: at });
    write_registry(&ctx.config_dir, &reg)?;
    Ok(id)
}

/// Remove a project from the list. Its folder and records stay where they are.
pub fn forget(ctx: &Ctx, handle: &str) -> AppResult<()> {
    let _g = lock();
    let mut reg = read_registry(&ctx.config_dir);
    reg.retain(|k| k.id != handle);
    write_registry(&ctx.config_dir, &reg)
}

// ------------------------------------------------------------------ opening

struct Opened {
    id: String,
    path: String,
    root: PathBuf,
    meta: PathBuf,
}

fn check_root(root: &Path) -> AppResult<()> {
    if !root.is_absolute() {
        return Err(AppError::new("not_a_folder", root.display().to_string()));
    }
    let m = fs::symlink_metadata(root).map_err(|_| AppError::new("not_a_folder", root.display().to_string()))?;
    if m.file_type().is_symlink() || !m.is_dir() {
        return Err(AppError::new("not_a_folder", root.display().to_string()));
    }
    Ok(())
}

fn meta_dir(root: &Path) -> AppResult<PathBuf> {
    check_root(root)?;
    let meta = root.join(META);
    match fs::symlink_metadata(&meta) {
        Ok(m) if m.is_dir() && !m.file_type().is_symlink() => Ok(meta),
        _ => Err(AppError::new("not_cde", root.display().to_string())),
    }
}

fn opened(ctx: &Ctx, handle: &str) -> AppResult<Opened> {
    let known = read_registry(&ctx.config_dir).into_iter().find(|k| k.id == handle).ok_or_else(|| AppError::new("unknown_project", handle.to_string()))?;
    let root = PathBuf::from(&known.path);
    let meta = meta_dir(&root).map_err(|_| AppError::new("project_missing", known.path.clone()))?;
    Ok(Opened { id: known.id, path: known.path, root, meta })
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectData {
    pub handle: String,
    pub root: String,
    pub project: Project,
    pub deliverables: Vec<Deliverable>,
    pub issues: Vec<Issue>,
    pub documents: Vec<StoredDocument>,
}

pub fn load(ctx: &Ctx, handle: &str) -> AppResult<ProjectData> {
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    Ok(ProjectData {
        handle: o.id,
        root: o.path,
        deliverables: read_list(&o.meta, DELIVERABLES_FILE)?,
        issues: read_list(&o.meta, ISSUES_FILE)?,
        documents: read_list(&o.meta, DOCUMENTS_FILE)?,
        project,
    })
}

/// Open a folder that already holds CDE records (e.g. one a colleague shared) and add it to the list.
pub fn open(ctx: &Ctx, path: &Path) -> AppResult<ProjectData> {
    let meta = meta_dir(path)?;
    let project = read_project(&meta)?;
    let handle = register(ctx, path, &project)?;
    load(ctx, &handle)
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct NewProject {
    pub path: String,
    pub code: String,
    pub name: String,
    #[serde(default)]
    pub description: String,
    pub preset_id: String,
    #[serde(default)]
    pub create_folders: bool,
    #[serde(default)]
    pub add_deliverables: bool,
    #[serde(default)]
    pub lang: String,
}

pub fn create(ctx: &Ctx, input: NewProject) -> AppResult<ProjectData> {
    let author = ctx.author()?;
    let root = PathBuf::from(input.path.trim());
    check_root(&root)?;
    let meta = root.join(META);
    if fs::symlink_metadata(&meta).is_ok() {
        return Err(AppError::new("already_cde", root.display().to_string()));
    }
    let code = input.code.trim().to_string();
    if !(2..=16).contains(&code.len()) || !code.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err(AppError::new("bad_code", "project code: 2–16 letters or digits"));
    }
    let name = required(clean_line(&input.name, 120, "name")?, "name")?;
    let description = clean_text(&input.description, 2000, "description")?;
    let preset = presets::find(&ctx.config_dir, &input.preset_id)?;
    let at = now();
    let deliverables = if input.add_deliverables { from_templates(&preset, &code, &input.lang, &at) } else { Vec::new() };
    let project = Project { schema: SCHEMA, id: new_guid(), code, name, description, created_at: at.clone(), created_by: author.clone(), preset };
    {
        let _g = lock();
        fs::create_dir(&meta)?;
        write_json(&meta.join(PROJECT_FILE), &project)?;
        write_list(&meta, DELIVERABLES_FILE, &deliverables)?;
        write_list::<Issue>(&meta, ISSUES_FILE, &[])?;
        write_list::<StoredDocument>(&meta, DOCUMENTS_FILE, &[])?;
        safe::write_atomic(&meta.join("README.txt"), README.as_bytes())?;
        if input.create_folders {
            create_folders_in(&root, &project.preset)?;
        }
        audit::append(&meta, &at, &author, "project.create", &project.code, &format!("preset {}, {} deliverables", project.preset.id, deliverables.len()))?;
    }
    let handle = register(ctx, &root, &project)?;
    load(ctx, &handle)
}

fn first_code(p: &Preset, s: State) -> String {
    p.suitability.iter().find(|x| x.state == s).map(|x| x.code.clone()).unwrap_or_default()
}

fn new_deliverable(p: &Preset, at: &str) -> Deliverable {
    Deliverable {
        id: new_guid(),
        fields: BTreeMap::new(),
        title: String::new(),
        description: String::new(),
        milestone: String::new(),
        due: String::new(),
        responsible: String::new(),
        state: State::Wip,
        suitability: first_code(p, State::Wip),
        revision: String::new(),
        done: false,
        file: None,
        history: Vec::new(),
        created_at: at.into(),
        modified_at: at.into(),
    }
}

/// The preset's template delivery plan, with field defaults filled in and a running number where the
/// convention has a purely numeric field.
fn from_templates(p: &Preset, code: &str, lang: &str, at: &str) -> Vec<Deliverable> {
    let counter = p.naming.fields.iter().find(|f| f.kind == FieldKind::Pattern && f.pattern.chars().all(|c| c == '#'));
    p.deliverables
        .iter()
        .enumerate()
        .map(|(i, t)| {
            let mut d = new_deliverable(p, at);
            for f in &p.naming.fields {
                let v = default_value(&f.default, code);
                if !v.is_empty() {
                    d.fields.insert(f.key.clone(), v);
                }
            }
            for (k, v) in &t.fields {
                d.fields.insert(k.clone(), v.clone());
            }
            if let Some(f) = counter {
                let width = f.pattern.len();
                d.fields.entry(f.key.clone()).or_insert_with(|| format!("{:0width$}", i + 1));
            }
            d.title = t.title.get(lang);
            d.milestone = t.milestone.clone();
            d
        })
        .collect()
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ProjectUpdate {
    pub name: String,
    #[serde(default)]
    pub description: String,
    pub preset: Preset,
}

/// Change a project's name, description or conventions (its own copy of the preset).
pub fn update_project(ctx: &Ctx, handle: &str, u: ProjectUpdate) -> AppResult<Project> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let mut project = read_project(&o.meta)?;
    naming::validate_preset(&u.preset)?;
    project.name = required(clean_line(&u.name, 120, "name")?, "name")?;
    project.description = clean_text(&u.description, 2000, "description")?;
    let preset_changed = project.preset != u.preset;
    project.preset = u.preset;
    write_json(&o.meta.join(PROJECT_FILE), &project)?;
    audit::append(&o.meta, &now(), &author, "project.update", &project.code, if preset_changed { "conventions changed" } else { "" })?;
    let mut reg = read_registry(&ctx.config_dir);
    if let Some(k) = reg.iter_mut().find(|k| k.id == handle) {
        k.name = project.name.clone();
        let _ = write_registry(&ctx.config_dir, &reg);
    }
    Ok(project)
}

// ------------------------------------------------------------------ folders

/// The state folders first, then the preset's other folders.
pub fn wanted_folders(p: &Preset) -> Vec<String> {
    let mut out: Vec<String> = [State::Wip, State::Shared, State::Published, State::Archived].iter().map(|s| p.state_folders.of(*s).to_string()).collect();
    for f in &p.folders {
        if !out.contains(f) {
            out.push(f.clone());
        }
    }
    out
}

fn create_folders_in(root: &Path, p: &Preset) -> AppResult<Vec<String>> {
    let mut created = Vec::new();
    for f in wanted_folders(p) {
        let dir = safe::resolve(root, &f)?;
        if !dir.exists() {
            fs::create_dir_all(&dir)?;
            created.push(f);
        }
    }
    Ok(created)
}

pub fn create_folders(ctx: &Ctx, handle: &str) -> AppResult<Vec<String>> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let created = create_folders_in(&o.root, &project.preset)?;
    if !created.is_empty() {
        audit::append(&o.meta, &now(), &author, "folders.create", &project.code, &format!("{} folders", created.len()))?;
    }
    Ok(created)
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderInfo {
    pub path: String,
    pub exists: bool,
    pub files: u32,
    pub state: Option<State>,
}

pub fn folder_status(ctx: &Ctx, handle: &str) -> AppResult<Vec<FolderInfo>> {
    let o = opened(ctx, handle)?;
    let p = read_project(&o.meta)?.preset;
    let states = [State::Wip, State::Shared, State::Published, State::Archived];
    Ok(wanted_folders(&p)
        .into_iter()
        .map(|f| {
            let dir = safe::resolve(&o.root, &f).ok().filter(|d| d.is_dir());
            let files = dir
                .as_ref()
                .and_then(|d| fs::read_dir(d).ok())
                .map(|rd| rd.flatten().take(100_000).filter(|e| e.file_type().map(|t| t.is_file()).unwrap_or(false)).count() as u32)
                .unwrap_or(0);
            let state = states.iter().copied().find(|s| p.state_folders.of(*s) == f);
            FolderInfo { path: f, exists: dir.is_some(), files, state }
        })
        .collect())
}

/// The project folder, or a folder inside it, for opening in the file manager.
pub fn folder_path(ctx: &Ctx, handle: &str, rel: Option<&str>) -> AppResult<PathBuf> {
    let o = opened(ctx, handle)?;
    let dir = match rel.filter(|r| !r.is_empty()) {
        Some(r) => safe::resolve(&o.root, r)?,
        None => o.root,
    };
    if !dir.is_dir() {
        return Err(AppError::new("not_a_folder", dir.display().to_string()));
    }
    Ok(dir)
}

/// A file inside the project, for revealing in the file manager.
pub fn file_path(ctx: &Ctx, handle: &str, rel: &str) -> AppResult<PathBuf> {
    let o = opened(ctx, handle)?;
    let p = safe::resolve(&o.root, rel)?;
    if !p.is_file() {
        return Err(AppError::new("not_a_file", rel.to_string()));
    }
    Ok(p)
}

/// The project-relative form of a file the user picked; it must lie inside the project, outside the records.
pub fn relative(ctx: &Ctx, handle: &str, abs: &Path) -> AppResult<String> {
    let o = opened(ctx, handle)?;
    if !abs.is_file() {
        return Err(AppError::new("not_a_file", abs.display().to_string()));
    }
    let rel = safe::relative(&o.root, abs)?;
    if rel.split('/').next() == Some(META) {
        return Err(AppError::new("outside_project", rel));
    }
    Ok(rel)
}

// ------------------------------------------------------------------ deliverables

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DeliverableInput {
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub fields: BTreeMap<String, String>,
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub milestone: String,
    #[serde(default)]
    pub due: String,
    #[serde(default)]
    pub responsible: String,
    #[serde(default)]
    pub done: bool,
    #[serde(default)]
    pub file: Option<String>,
}

fn has_copies(d: &Deliverable) -> bool {
    d.history.iter().any(|t| !t.file.is_empty())
}

fn label(p: &Preset, d: &Deliverable) -> String {
    let id = compose(&p.naming, &d.fields);
    if id.is_empty() {
        d.title.clone()
    } else {
        id
    }
}

/// Take an edit into a deliverable. Field values may still be incomplete (a delivery plan is filled in over
/// time), but never carry characters that could not be part of a file name; the ID of a deliverable that
/// has been shared no longer changes.
fn apply(d: &mut Deliverable, input: &DeliverableInput, p: &Preset, root: &Path) -> AppResult<()> {
    let mut fields = BTreeMap::new();
    for f in &p.naming.fields {
        if let Some(v) = input.fields.get(&f.key).map(|v| v.trim()).filter(|v| !v.is_empty()) {
            fields.insert(f.key.clone(), v.to_string());
        }
    }
    if let Some(prob) = check_fields(&p.naming, &fields).into_iter().find(|x| matches!(x.code, "chars" | "delimiter" | "too_long")) {
        return Err(AppError::new("bad_field", format!("{}: {}", prob.key, prob.code)));
    }
    if fields.values().any(|v| v.chars().count() > 40) {
        return Err(AppError::new("bad_field", "a field value is longer than 40 characters"));
    }
    if fields != d.fields && has_copies(d) {
        return Err(AppError::new("id_locked", compose(&p.naming, &d.fields)));
    }
    let title = required(clean_line(&input.title, 200, "title")?, "title")?;
    let description = clean_text(&input.description, 4000, "description")?;
    let milestone = clean_line(&input.milestone, 80, "milestone")?;
    let responsible = clean_line(&input.responsible, 120, "responsible")?;
    let due = input.due.trim().to_string();
    if !due.is_empty() && !is_date(&due) {
        return Err(AppError::new("bad_date", due));
    }
    let file = match input.file.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        None => None,
        Some(rel) => {
            let rel = rel.replace('\\', "/").split('/').filter(|s| !s.is_empty()).collect::<Vec<_>>().join("/");
            if rel.split('/').next() == Some(META) {
                return Err(AppError::new("outside_project", rel));
            }
            if !safe::resolve(root, &rel)?.is_file() {
                return Err(AppError::new("not_a_file", rel));
            }
            Some(rel)
        }
    };
    d.fields = fields;
    d.title = title;
    d.description = description;
    d.milestone = milestone;
    d.responsible = responsible;
    d.due = due;
    d.done = input.done;
    d.file = file;
    Ok(())
}

pub fn save_deliverable(ctx: &Ctx, handle: &str, input: DeliverableInput) -> AppResult<Deliverable> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let p = &project.preset;
    let mut list: Vec<Deliverable> = read_list(&o.meta, DELIVERABLES_FILE)?;
    let at = now();
    let (d, action) = match input.id.as_deref().filter(|s| !s.is_empty()) {
        Some(id) => {
            let d = list.iter_mut().find(|d| d.id == id).ok_or_else(|| AppError::new("not_found", id.to_string()))?;
            apply(d, &input, p, &o.root)?;
            d.modified_at = at.clone();
            (d.clone(), "deliverable.update")
        }
        None => {
            if list.len() >= MAX_DELIVERABLES {
                return Err(AppError::new("too_many", format!("{MAX_DELIVERABLES} deliverables")));
            }
            let mut d = new_deliverable(p, &at);
            apply(&mut d, &input, p, &o.root)?;
            list.push(d.clone());
            (d, "deliverable.create")
        }
    };
    write_list(&o.meta, DELIVERABLES_FILE, &list)?;
    audit::append(&o.meta, &at, &author, action, &label(p, &d), "")?;
    Ok(d)
}

/// Only a deliverable that was never shared can be deleted: anything else is part of the record.
pub fn delete_deliverable(ctx: &Ctx, handle: &str, id: &str) -> AppResult<()> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let mut list: Vec<Deliverable> = read_list(&o.meta, DELIVERABLES_FILE)?;
    let idx = list.iter().position(|d| d.id == id).ok_or_else(|| AppError::new("not_found", id.to_string()))?;
    if has_copies(&list[idx]) {
        return Err(AppError::new("has_history", label(&project.preset, &list[idx])));
    }
    let d = list.remove(idx);
    write_list(&o.meta, DELIVERABLES_FILE, &list)?;
    audit::append(&o.meta, &now(), &author, "deliverable.delete", &label(&project.preset, &d), "")?;
    Ok(())
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TransitionInput {
    pub id: String,
    pub to: State,
    #[serde(default)]
    pub suitability: String,
    #[serde(default)]
    pub revision: String,
    #[serde(default)]
    pub note: String,
}

/// The moves ISO 19650-1 describes: work in progress is shared for review, a reviewed shared container is
/// published, and anything can go to the archive. Rework and new revisions start again in progress.
pub fn allowed(from: State, to: State) -> bool {
    use State::*;
    matches!((from, to), (Wip, Wip) | (Wip, Shared) | (Shared, Wip) | (Shared, Published) | (Published, Wip) | (Wip | Shared | Published, Archived) | (Archived, Wip))
}

fn revision_pattern(p: &Preset, s: State) -> &str {
    match s {
        State::Wip => &p.revisions.wip,
        State::Shared => &p.revisions.shared,
        State::Published | State::Archived => &p.revisions.published,
    }
}

/// The published copy that is current: the latest one not moved to the archive since.
fn current_published(d: &Deliverable) -> Option<&Transition> {
    let mut cur = None;
    for t in &d.history {
        if t.file.is_empty() {
            continue;
        }
        match t.to {
            State::Published => cur = Some(t),
            State::Archived => cur = None,
            _ => {}
        }
    }
    cur
}

fn extension(path: &Path) -> String {
    path.extension()
        .map(|e| e.to_string_lossy().to_ascii_lowercase())
        .filter(|e| !e.is_empty() && e.len() <= 12 && e.chars().all(|c| c.is_ascii_alphanumeric()))
        .map(|e| format!(".{e}"))
        .unwrap_or_default()
}

/// Move the current published copy into the archive folder (it keeps its name and checksum).
fn archive_copy(root: &Path, p: &Preset, cur: &Transition, at: &str, by: &str, note: String) -> AppResult<Transition> {
    let src = safe::resolve(root, &cur.file)?;
    if !src.is_file() {
        return Err(AppError::new("copy_missing", cur.file.clone()));
    }
    let name = cur.file.rsplit('/').next().unwrap_or(&cur.file);
    let rel = format!("{}/{}", p.state_folders.archived, name);
    let dst = safe::resolve(root, &rel)?;
    if fs::symlink_metadata(&dst).is_ok() {
        return Err(AppError::new("exists", rel));
    }
    if let Some(dir) = dst.parent() {
        fs::create_dir_all(dir)?;
    }
    fs::rename(&src, &dst)?;
    Ok(Transition {
        at: at.into(),
        by: by.into(),
        from: State::Published,
        to: State::Archived,
        revision: cur.revision.clone(),
        suitability: cur.suitability.clone(),
        file: rel,
        sha256: cur.sha256.clone(),
        note,
    })
}

/// Move a deliverable to another state. Sharing copies the working file into the shared folder as
/// `<container ID>-<revision>.<ext>`; publishing copies the shared copy (after checking it is unchanged)
/// into the published folder, marks it read-only and archives the copy it supersedes. Copies are never
/// overwritten, and every copy's SHA-256 is recorded.
pub fn transition(ctx: &Ctx, handle: &str, t: TransitionInput) -> AppResult<Deliverable> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let p = &project.preset;
    let mut list: Vec<Deliverable> = read_list(&o.meta, DELIVERABLES_FILE)?;
    let idx = list.iter().position(|d| d.id == t.id).ok_or_else(|| AppError::new("not_found", t.id.clone()))?;
    let from = list[idx].state;
    if !allowed(from, t.to) {
        return Err(AppError::new("bad_transition", format!("{} → {}", from.as_str(), t.to.as_str())));
    }
    let note = clean_text(&t.note, 1000, "note")?;
    let at = now();
    let cid = compose(&p.naming, &list[idx].fields);
    let (revision, suitability) = if t.to == State::Archived {
        (list[idx].revision.clone(), String::new())
    } else {
        let rev = t.revision.trim().to_string();
        if !naming::matches_pattern(revision_pattern(p, t.to), &rev) {
            return Err(AppError::new("bad_revision", format!("{rev} ({})", revision_pattern(p, t.to))));
        }
        let suit = t.suitability.trim().to_string();
        if !p.suitability.iter().any(|s| s.code == suit && s.state == t.to) {
            return Err(AppError::new("bad_suitability", suit));
        }
        (rev, suit)
    };
    let mut records = Vec::new();
    let mut entry = Transition { at: at.clone(), by: author.clone(), from, to: t.to, revision: revision.clone(), suitability: suitability.clone(), file: String::new(), sha256: String::new(), note: note.clone() };
    match t.to {
        State::Shared => {
            let d = &list[idx];
            let problems = check_fields(&p.naming, &d.fields);
            if !problems.is_empty() {
                return Err(AppError::new("naming", problems.iter().map(|x| format!("{}: {}", x.key, x.code)).collect::<Vec<_>>().join(", ")));
            }
            if list.iter().any(|other| other.id != d.id && compose(&p.naming, &other.fields) == cid) {
                return Err(AppError::new("duplicate_id", cid));
            }
            let rel = d.file.clone().ok_or_else(|| AppError::new("no_file", cid.clone()))?;
            let src = safe::resolve(&o.root, &rel)?;
            if !src.is_file() {
                return Err(AppError::new("no_file", rel));
            }
            let dst_rel = format!("{}/{}", p.state_folders.shared, safe::safe_file_name(&format!("{cid}-{revision}{}", extension(&src))));
            let dst = safe::resolve(&o.root, &dst_rel)?;
            entry.sha256 = safe::copy_new(&src, &dst)?;
            entry.file = dst_rel;
        }
        State::Published => {
            let d = &list[idx];
            let shared = d.history.iter().rev().find(|x| x.to == State::Shared && !x.file.is_empty()).ok_or_else(|| AppError::new("no_shared_copy", cid.clone()))?;
            let src = safe::resolve(&o.root, &shared.file)?;
            if !src.is_file() {
                return Err(AppError::new("copy_missing", shared.file.clone()));
            }
            if crate::install::sha256_file(&src)? != shared.sha256 {
                return Err(AppError::new("changed_since_shared", shared.file.clone()));
            }
            let dst_rel = format!("{}/{}", p.state_folders.published, safe::safe_file_name(&format!("{cid}-{revision}{}", extension(&src))));
            let dst = safe::resolve(&o.root, &dst_rel)?;
            if fs::symlink_metadata(&dst).is_ok() {
                return Err(AppError::new("exists", dst_rel));
            }
            if let Some(cur) = current_published(d) {
                records.push(archive_copy(&o.root, p, cur, &at, &author, format!("superseded by {revision}"))?);
            }
            entry.sha256 = safe::copy_new(&src, &dst)?;
            safe::set_read_only(&dst)?;
            entry.file = dst_rel;
        }
        State::Archived => {
            if let Some(cur) = current_published(&list[idx]) {
                let moved = archive_copy(&o.root, p, cur, &at, &author, note.clone())?;
                if from == State::Published {
                    entry = moved;
                } else {
                    records.push(moved);
                }
            }
        }
        State::Wip => {}
    }
    let sha = entry.sha256.clone();
    records.push(entry);
    let d = &mut list[idx];
    d.history.extend(records);
    d.state = t.to;
    d.revision = revision.clone();
    d.suitability = suitability.clone();
    d.modified_at = at.clone();
    if t.to == State::Published {
        d.done = true;
    }
    let d = d.clone();
    write_list(&o.meta, DELIVERABLES_FILE, &list)?;
    let detail = [revision.as_str(), suitability.as_str(), sha.as_str()].iter().filter(|s| !s.is_empty()).copied().collect::<Vec<_>>().join(" ");
    audit::append(&o.meta, &at, &author, &format!("deliverable.{}", t.to.as_str()), &label(p, &d), &detail)?;
    Ok(d)
}

// ------------------------------------------------------------------ integrity

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileCheck {
    pub deliverable: String,
    pub file: String,
    /// `missing`, `changed` or `unsafe`
    pub problem: &'static str,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Integrity {
    pub log: audit::Verification,
    pub files: u32,
    pub problems: Vec<FileCheck>,
}

/// Check the change log's chain and every shared, published and archived copy against its checksum.
pub fn verify(ctx: &Ctx, handle: &str) -> AppResult<Integrity> {
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let list: Vec<Deliverable> = read_list(&o.meta, DELIVERABLES_FILE)?;
    let log = audit::verify(&o.meta)?;
    let mut files = 0;
    let mut problems = Vec::new();
    for d in &list {
        for (i, t) in d.history.iter().enumerate() {
            if t.file.is_empty() {
                continue;
            }
            // A published copy moved to the archive later is checked where it is now
            let base = t.file.rsplit('/').next();
            let moved = d.history[i + 1..]
                .iter()
                .any(|l| l.to == State::Archived && l.sha256 == t.sha256 && l.file != t.file && l.file.rsplit('/').next() == base);
            if moved {
                continue;
            }
            files += 1;
            let problem = match safe::resolve(&o.root, &t.file) {
                Err(_) => Some("unsafe"),
                Ok(p) if !p.is_file() => Some("missing"),
                Ok(p) => (crate::install::sha256_file(&p)? != t.sha256).then_some("changed"),
            };
            if let Some(problem) = problem {
                problems.push(FileCheck { deliverable: label(&project.preset, d), file: t.file.clone(), problem });
            }
        }
    }
    Ok(Integrity { log, files, problems })
}

pub fn log_tail(ctx: &Ctx, handle: &str, n: usize) -> AppResult<Vec<audit::Entry>> {
    let o = opened(ctx, handle)?;
    Ok(audit::tail(&o.meta, n.min(2000)))
}

// ------------------------------------------------------------------ issues

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct IssueInput {
    #[serde(default)]
    pub guid: Option<String>,
    pub title: String,
    pub topic_type: String,
    pub topic_status: String,
    #[serde(default)]
    pub priority: String,
    #[serde(default)]
    pub labels: Vec<String>,
    #[serde(default)]
    pub due_date: String,
    #[serde(default)]
    pub assigned_to: String,
    #[serde(default)]
    pub stage: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub reference_links: Vec<String>,
    #[serde(default)]
    pub related_topics: Vec<String>,
}

fn issue_dir(meta: &Path, guid: &str) -> AppResult<PathBuf> {
    if !is_guid(guid) {
        return Err(AppError::new("bad_guid", guid.to_string()));
    }
    Ok(meta.join("issues").join(guid))
}

pub fn save_issue(ctx: &Ctx, handle: &str, input: IssueInput) -> AppResult<Issue> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let mut issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let title = required(clean_line(&input.title, 200, "title")?, "title")?;
    let topic_type = required(clean_line(&input.topic_type, 80, "type")?, "type")?;
    let topic_status = required(clean_line(&input.topic_status, 80, "status")?, "status")?;
    let priority = opt(clean_line(&input.priority, 80, "priority")?);
    let stage = opt(clean_line(&input.stage, 80, "stage")?);
    let assigned_to = opt(clean_line(&input.assigned_to, 120, "assigned to")?);
    let description = opt(clean_text(&input.description, 8000, "description")?);
    let due_date = opt(input.due_date.trim().to_string());
    if due_date.as_deref().is_some_and(|d| !is_date(d) && !is_datetime(d)) {
        return Err(AppError::new("bad_date", input.due_date.clone()));
    }
    let mut labels: Vec<String> = Vec::new();
    for l in &input.labels {
        let l = clean_line(l, 80, "label")?;
        if !l.is_empty() && !labels.contains(&l) {
            labels.push(l);
        }
    }
    let mut links = Vec::new();
    for l in &input.reference_links {
        let l = clean_line(l, 500, "link")?;
        if !l.is_empty() {
            links.push(l);
        }
    }
    let related: Vec<String> = input.related_topics.iter().map(|g| g.trim().to_ascii_lowercase()).filter(|g| !g.is_empty()).collect();
    if labels.len() > 50 || links.len() > 50 || related.len() > 100 || related.iter().any(|g| !is_guid(g)) {
        return Err(AppError::new("bad_issue", "too many labels, links or related issues, or a related issue is not a GUID"));
    }
    let at = now();
    let (issue, action) = match input.guid.as_deref().filter(|s| !s.is_empty()) {
        Some(g) => {
            let is = issues.iter_mut().find(|i| i.guid == g).ok_or_else(|| AppError::new("not_found", g.to_string()))?;
            is.title = title;
            is.topic_type = topic_type;
            is.topic_status = topic_status;
            is.priority = priority;
            is.labels = labels;
            is.due_date = due_date;
            is.assigned_to = assigned_to;
            is.stage = stage;
            is.description = description;
            is.reference_links = links;
            is.related_topics = related.into_iter().filter(|r| r != g).collect();
            is.modified_date = Some(at.clone());
            is.modified_author = Some(author.clone());
            (is.clone(), "issue.update")
        }
        None => {
            if issues.len() >= MAX_ISSUES {
                return Err(AppError::new("too_many", format!("{MAX_ISSUES} issues")));
            }
            let is = Issue {
                guid: new_guid(),
                server_assigned_id: None,
                topic_type,
                topic_status,
                title,
                priority,
                labels,
                creation_date: at.clone(),
                creation_author: author.clone(),
                modified_date: None,
                modified_author: None,
                due_date,
                assigned_to,
                stage,
                description,
                reference_links: links,
                document_references: Vec::new(),
                related_topics: related,
                comments: Vec::new(),
                viewpoints: Vec::new(),
                header_files: Vec::new(),
            };
            issues.push(is.clone());
            (is, "issue.create")
        }
    };
    write_list(&o.meta, ISSUES_FILE, &issues)?;
    audit::append(&o.meta, &at, &author, action, &issue.guid, &issue.topic_status)?;
    Ok(issue)
}

pub fn delete_issue(ctx: &Ctx, handle: &str, guid: &str) -> AppResult<()> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let mut issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let idx = issues.iter().position(|i| i.guid == guid).ok_or_else(|| AppError::new("not_found", guid.to_string()))?;
    let is = issues.remove(idx);
    write_list(&o.meta, ISSUES_FILE, &issues)?;
    let dir = issue_dir(&o.meta, &is.guid)?;
    if dir.is_dir() && !fs::symlink_metadata(&dir)?.file_type().is_symlink() {
        fs::remove_dir_all(&dir)?;
    }
    audit::append(&o.meta, &now(), &author, "issue.delete", &is.guid, &is.title)?;
    Ok(())
}

/// Add a comment, or change one of your own (`comment` names it).
pub fn comment(ctx: &Ctx, handle: &str, issue: &str, comment: Option<String>, text: &str, viewpoint: Option<String>) -> AppResult<Issue> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let mut issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let is = issues.iter_mut().find(|i| i.guid == issue).ok_or_else(|| AppError::new("not_found", issue.to_string()))?;
    let text = required(clean_text(text, 8000, "comment")?, "comment")?;
    let viewpoint = viewpoint.filter(|v| !v.is_empty());
    if let Some(v) = &viewpoint {
        if !is.viewpoints.iter().any(|x| &x.guid == v) {
            return Err(AppError::new("not_found", v.clone()));
        }
    }
    let at = now();
    match comment.filter(|c| !c.is_empty()) {
        Some(cg) => {
            let c = is.comments.iter_mut().find(|c| c.guid == cg).ok_or_else(|| AppError::new("not_found", cg.clone()))?;
            if c.author != author {
                return Err(AppError::new("not_author", c.author.clone()));
            }
            c.text = text;
            c.viewpoint = viewpoint;
            c.modified_date = Some(at.clone());
            c.modified_author = Some(author.clone());
        }
        None => {
            if is.comments.len() >= MAX_COMMENTS {
                return Err(AppError::new("too_many", format!("{MAX_COMMENTS} comments")));
            }
            is.comments.push(IssueComment { guid: new_guid(), date: at.clone(), author: author.clone(), text, viewpoint, modified_date: None, modified_author: None });
        }
    }
    is.modified_date = Some(at.clone());
    is.modified_author = Some(author.clone());
    let out = is.clone();
    write_list(&o.meta, ISSUES_FILE, &issues)?;
    audit::append(&o.meta, &at, &author, "issue.comment", &out.guid, "")?;
    Ok(out)
}

/// Kind and size of a PNG or JPEG image, read from its header.
pub fn image_info(b: &[u8]) -> Option<(&'static str, u32, u32)> {
    if b.len() >= 24 && b.starts_with(b"\x89PNG\r\n\x1a\n") && &b[12..16] == b"IHDR" {
        let w = u32::from_be_bytes([b[16], b[17], b[18], b[19]]);
        let h = u32::from_be_bytes([b[20], b[21], b[22], b[23]]);
        return Some(("png", w, h));
    }
    if b.len() >= 4 && b[0] == 0xFF && b[1] == 0xD8 {
        let mut i = 2;
        while i + 9 < b.len() {
            if b[i] != 0xFF {
                return None;
            }
            let marker = b[i + 1];
            if marker == 0xFF {
                i += 1;
                continue;
            }
            if marker == 0x01 || (0xD0..=0xD8).contains(&marker) {
                i += 2;
                continue;
            }
            if (0xC0..=0xCF).contains(&marker) && !matches!(marker, 0xC4 | 0xC8 | 0xCC) {
                let h = u16::from_be_bytes([b[i + 5], b[i + 6]]) as u32;
                let w = u16::from_be_bytes([b[i + 7], b[i + 8]]) as u32;
                return Some(("jpg", w, h));
            }
            let len = u16::from_be_bytes([b[i + 2], b[i + 3]]) as usize;
            if len < 2 {
                return None;
            }
            i += 2 + len;
        }
    }
    None
}

/// Attach a PNG or JPEG picture to an issue, as a BCF viewpoint that has only a snapshot.
pub fn add_snapshot(ctx: &Ctx, handle: &str, issue: &str, path: &Path) -> AppResult<Issue> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let mut issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let is = issues.iter_mut().find(|i| i.guid == issue).ok_or_else(|| AppError::new("not_found", issue.to_string()))?;
    if is.viewpoints.len() >= MAX_VIEWPOINTS {
        return Err(AppError::new("too_many", format!("{MAX_VIEWPOINTS} viewpoints")));
    }
    let bytes = safe::read_limited(path, MAX_ATTACH_SNAPSHOT)?;
    let (ext, w, h) = image_info(&bytes).ok_or_else(|| AppError::new("not_image", "PNG or JPEG expected"))?;
    if w > MAX_SNAPSHOT_SIDE || h > MAX_SNAPSHOT_SIDE || w == 0 || h == 0 {
        return Err(AppError::new("snapshot_size", format!("{w} × {h} px")));
    }
    let vp = new_guid();
    let name = format!("{vp}.{ext}");
    let dir = issue_dir(&o.meta, &is.guid)?;
    fs::create_dir_all(&dir)?;
    safe::write_atomic(&dir.join(&name), &bytes)?;
    let index = is.viewpoints.iter().filter_map(|v| v.index).max().map_or(0, |m| m + 1);
    is.viewpoints.push(ViewpointRef { guid: vp, viewpoint: None, snapshot: Some(name), index: Some(index) });
    let at = now();
    is.modified_date = Some(at.clone());
    is.modified_author = Some(author.clone());
    let out = is.clone();
    write_list(&o.meta, ISSUES_FILE, &issues)?;
    audit::append(&o.meta, &at, &author, "issue.snapshot", &out.guid, "")?;
    Ok(out)
}

pub fn remove_viewpoint(ctx: &Ctx, handle: &str, issue: &str, viewpoint: &str) -> AppResult<Issue> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let mut issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let is = issues.iter_mut().find(|i| i.guid == issue).ok_or_else(|| AppError::new("not_found", issue.to_string()))?;
    let idx = is.viewpoints.iter().position(|v| v.guid == viewpoint).ok_or_else(|| AppError::new("not_found", viewpoint.to_string()))?;
    let vp = is.viewpoints.remove(idx);
    let dir = issue_dir(&o.meta, &is.guid)?;
    for name in [vp.viewpoint.as_deref(), vp.snapshot.as_deref()].into_iter().flatten() {
        if safe::is_safe_component(name) {
            let _ = fs::remove_file(dir.join(name));
        }
    }
    for c in &mut is.comments {
        if c.viewpoint.as_deref() == Some(viewpoint) {
            c.viewpoint = None;
        }
    }
    let at = now();
    is.modified_date = Some(at.clone());
    is.modified_author = Some(author.clone());
    let out = is.clone();
    write_list(&o.meta, ISSUES_FILE, &issues)?;
    audit::append(&o.meta, &at, &author, "issue.viewpoint.remove", &out.guid, viewpoint)?;
    Ok(out)
}

/// The snapshot of a viewpoint, as image bytes.
pub fn snapshot(ctx: &Ctx, handle: &str, issue: &str, viewpoint: &str) -> AppResult<Vec<u8>> {
    let o = opened(ctx, handle)?;
    let issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let is = issues.iter().find(|i| i.guid == issue).ok_or_else(|| AppError::new("not_found", issue.to_string()))?;
    let vp = is.viewpoints.iter().find(|v| v.guid == viewpoint).ok_or_else(|| AppError::new("not_found", viewpoint.to_string()))?;
    let name = vp.snapshot.as_deref().filter(|n| safe::is_safe_component(n)).ok_or_else(|| AppError::new("not_found", "snapshot"))?;
    let bytes = safe::read_limited(&issue_dir(&o.meta, &is.guid)?.join(name), MAX_SNAPSHOT)?;
    image_info(&bytes).ok_or_else(|| AppError::new("not_image", name.to_string()))?;
    Ok(bytes)
}

// ------------------------------------------------------------------ BCF and CSV

fn file_name(p: &Path) -> String {
    p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default()
}

/// A file the user chose to write: never inside the project's records.
fn check_export_target(o: &Opened, dest: &Path, ext: &[&str]) -> AppResult<()> {
    safe::check_save_target(dest, ext)?;
    let parent = dest.parent().ok_or_else(|| AppError::new("bad_target", dest.display().to_string()))?;
    if let (Ok(a), Ok(b)) = (fs::canonicalize(parent), fs::canonicalize(&o.meta)) {
        if a.starts_with(&b) {
            return Err(AppError::new("bad_target", "the project's records folder"));
        }
    }
    Ok(())
}

pub fn bcf_export(ctx: &Ctx, handle: &str, dest: &Path, guids: Option<Vec<String>>) -> AppResult<bcf::ExportReport> {
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    check_export_target(&o, dest, &["bcf"])?;
    let project = read_project(&o.meta)?;
    let issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let documents: Vec<StoredDocument> = read_list(&o.meta, DOCUMENTS_FILE)?;
    let selected: Vec<&Issue> = match &guids {
        Some(g) => issues.iter().filter(|i| g.contains(&i.guid)).collect(),
        None => issues.iter().collect(),
    };
    let report = bcf::export(&o.meta, &project, &selected, &documents, dest)?;
    let _g = lock();
    audit::append(&o.meta, &now(), &author, "bcf.export", &file_name(dest), &format!("{} topics", report.topics))?;
    Ok(report)
}

pub fn bcf_import(ctx: &Ctx, handle: &str, src: &Path) -> AppResult<bcf::ImportReport> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let mut issues: Vec<Issue> = read_list(&o.meta, ISSUES_FILE)?;
    let mut documents: Vec<StoredDocument> = read_list(&o.meta, DOCUMENTS_FILE)?;
    let report = bcf::import(&o.meta, src, &project.preset, &mut issues, &mut documents)?;
    write_list(&o.meta, DOCUMENTS_FILE, &documents)?;
    write_list(&o.meta, ISSUES_FILE, &issues)?;
    audit::append(
        &o.meta,
        &now(),
        &author,
        "bcf.import",
        &file_name(src),
        &format!("BCF {}: {} new, {} updated, {} comments", report.version, report.added, report.updated, report.comments),
    )?;
    Ok(report)
}

pub fn csv_export(ctx: &Ctx, handle: &str, dest: &Path) -> AppResult<usize> {
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    check_export_target(&o, dest, &["csv"])?;
    let project = read_project(&o.meta)?;
    let list: Vec<Deliverable> = read_list(&o.meta, DELIVERABLES_FILE)?;
    safe::write_atomic(dest, table::export(&project.preset, &list).as_bytes())?;
    let _g = lock();
    audit::append(&o.meta, &now(), &author, "deliverables.export", &file_name(dest), &format!("{} rows", list.len()))?;
    Ok(list.len())
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RowProblem {
    pub line: usize,
    pub code: &'static str,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CsvReport {
    pub added: usize,
    pub updated: usize,
    pub unchanged: usize,
    pub problems: Vec<RowProblem>,
}

/// Bring in a delivery plan edited as a table. Rows whose `id` matches a deliverable update its planning
/// columns; other rows become new deliverables. States, revisions and history never come from a table.
pub fn csv_import(ctx: &Ctx, handle: &str, src: &Path) -> AppResult<CsvReport> {
    let _g = lock();
    let author = ctx.author()?;
    let o = opened(ctx, handle)?;
    let project = read_project(&o.meta)?;
    let p = &project.preset;
    let mut list: Vec<Deliverable> = read_list(&o.meta, DELIVERABLES_FILE)?;
    let bytes = safe::read_limited(src, MAX_CSV)?;
    let text = String::from_utf8(bytes).map_err(|_| AppError::new("encoding", "save the table as CSV UTF-8"))?;
    let rows = table::parse(&text)?;
    let at = now();
    let mut report = CsvReport { added: 0, updated: 0, unchanged: 0, problems: Vec::new() };
    for row in rows {
        let input = table::input_of(p, &row);
        let existing = input.id.as_deref().filter(|s| !s.is_empty()).and_then(|id| list.iter().position(|d| d.id == id));
        let result = match existing {
            Some(i) => {
                let before = list[i].clone();
                apply(&mut list[i], &input, p, &o.root).map(|_| {
                    if list[i] == before {
                        report.unchanged += 1;
                    } else {
                        list[i].modified_at = at.clone();
                        report.updated += 1;
                    }
                })
            }
            None if list.len() >= MAX_DELIVERABLES => Err(AppError::new("too_many", format!("{MAX_DELIVERABLES} deliverables"))),
            None => {
                let mut d = new_deliverable(p, &at);
                apply(&mut d, &input, p, &o.root).map(|_| {
                    list.push(d);
                    report.added += 1;
                })
            }
        };
        if let Err(e) = result {
            if report.problems.len() < 500 {
                report.problems.push(RowProblem { line: row.line, code: e.code, detail: e.detail });
            }
        }
    }
    write_list(&o.meta, DELIVERABLES_FILE, &list)?;
    audit::append(
        &o.meta,
        &at,
        &author,
        "deliverables.import",
        &file_name(src),
        &format!("{} new, {} updated, {} rows refused", report.added, report.updated, report.problems.len()),
    )?;
    Ok(report)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ctx(dir: &Path) -> Ctx {
        Ctx { config_dir: dir.join("config"), author: "Tester".into() }
    }

    fn new_project(c: &Ctx, root: &Path, preset: &str) -> ProjectData {
        fs::create_dir_all(root).unwrap();
        create(
            c,
            NewProject {
                path: root.display().to_string(),
                code: "TR092".into(),
                name: "Kralupy – Neratovice".into(),
                description: String::new(),
                preset_id: preset.into(),
                create_folders: true,
                add_deliverables: true,
                lang: "en".into(),
            },
        )
        .unwrap()
    }

    #[test]
    fn removing_launcher_data_keeps_projects() {
        let t = tempfile::tempdir().unwrap();
        let c = ctx(t.path());
        let root = t.path().join("proj");
        new_project(&c, &root, "simple");
        let mut p = presets::find(&c.config_dir, "simple").unwrap();
        p.id = "mine".into();
        presets::save(&c.config_dir, &p).unwrap();
        assert_eq!(list(&c).len(), 1);
        remove_launcher_data(&c.config_dir);
        assert!(list(&c).is_empty());
        assert!(presets::find(&c.config_dir, "mine").is_err());
        assert!(root.join(META).join("project.json").is_file());
    }

    #[test]
    fn create_open_and_forget() {
        let t = tempfile::tempdir().unwrap();
        let c = ctx(t.path());
        let root = t.path().join("proj");
        let data = new_project(&c, &root, "iso19650");
        assert!(!data.deliverables.is_empty());
        assert!(root.join("01_WIP").is_dir() && root.join("04_ARCHIVED").is_dir());
        assert_eq!(list(&c).len(), 1);
        // Opening the same folder again reuses its entry
        let again = open(&c, &root).unwrap();
        assert_eq!(again.handle, data.handle);
        assert_eq!(list(&c).len(), 1);
        // A second project in the same folder is refused
        let dup = create(
            &c,
            NewProject {
                path: root.display().to_string(),
                code: "X1".into(),
                name: "x".into(),
                description: String::new(),
                preset_id: "simple".into(),
                create_folders: false,
                add_deliverables: false,
                lang: String::new(),
            },
        );
        assert_eq!(dup.unwrap_err().code, "already_cde");
        forget(&c, &data.handle).unwrap();
        assert!(list(&c).is_empty());
        assert!(root.join(META).join(PROJECT_FILE).is_file(), "forgetting keeps the records");
        assert!(audit::verify(&root.join(META)).unwrap().intact);
    }

    #[test]
    fn author_is_required() {
        let t = tempfile::tempdir().unwrap();
        let c = Ctx { config_dir: t.path().join("config"), author: "  ".into() };
        fs::create_dir_all(t.path().join("p")).unwrap();
        let r = create(
            &c,
            NewProject {
                path: t.path().join("p").display().to_string(),
                code: "AB".into(),
                name: "n".into(),
                description: String::new(),
                preset_id: "simple".into(),
                create_folders: false,
                add_deliverables: false,
                lang: String::new(),
            },
        );
        assert_eq!(r.unwrap_err().code, "no_author");
    }

    #[test]
    fn share_publish_supersede_archive() {
        let t = tempfile::tempdir().unwrap();
        let c = ctx(t.path());
        let root = t.path().join("proj");
        let data = new_project(&c, &root, "iso19650");
        let h = data.handle.clone();
        fs::create_dir_all(root.join("01_WIP/Drawings")).unwrap();
        fs::write(root.join("01_WIP/Drawings/plan.pdf"), b"version 1").unwrap();
        let mut d = data.deliverables[0].clone();
        d.fields.insert("originator".into(), "ABC".into());
        let input = DeliverableInput {
            id: Some(d.id.clone()),
            fields: d.fields.clone(),
            title: d.title.clone(),
            file: Some("01_WIP/Drawings/plan.pdf".into()),
            ..Default::default()
        };
        let d = save_deliverable(&c, &h, input.clone()).unwrap();
        let cid = compose(&data.project.preset.naming, &d.fields);
        let tr = |to: State, suit: &str, rev: &str| TransitionInput { id: d.id.clone(), to, suitability: suit.into(), revision: rev.into(), note: String::new() };

        // Publishing straight from work in progress is not allowed
        assert_eq!(transition(&c, &h, tr(State::Published, "A1", "C01")).unwrap_err().code, "bad_transition");
        assert_eq!(transition(&c, &h, tr(State::Shared, "S2", "P1")).unwrap_err().code, "bad_revision");
        assert_eq!(transition(&c, &h, tr(State::Shared, "A1", "P01")).unwrap_err().code, "bad_suitability");
        let s = transition(&c, &h, tr(State::Shared, "S2", "P01")).unwrap();
        let shared = s.history.last().unwrap().clone();
        assert_eq!(shared.file, format!("02_SHARED/{cid}-P01.pdf"));
        assert_eq!(fs::read(root.join(&shared.file)).unwrap(), b"version 1");
        // The ID is locked once a copy exists
        let mut changed = input.clone();
        changed.fields.insert("originator".into(), "XYZ".into());
        assert_eq!(save_deliverable(&c, &h, changed).unwrap_err().code, "id_locked");
        assert_eq!(delete_deliverable(&c, &h, &d.id).unwrap_err().code, "has_history");

        let p1 = transition(&c, &h, tr(State::Published, "A1", "C01")).unwrap();
        let pub1 = p1.history.last().unwrap().clone();
        assert_eq!(pub1.sha256, shared.sha256);
        assert!(fs::metadata(root.join(&pub1.file)).unwrap().permissions().readonly());
        assert!(p1.done);

        // Second revision: back to work in progress, share, publish → C01 goes to the archive
        fs::write(root.join("01_WIP/Drawings/plan.pdf"), b"version 2").unwrap();
        transition(&c, &h, tr(State::Wip, "S0", "P02.01")).unwrap();
        // Sharing the same revision again would overwrite a copy: refused
        assert_eq!(transition(&c, &h, tr(State::Shared, "S2", "P01")).unwrap_err().code, "exists");
        transition(&c, &h, tr(State::Shared, "S2", "P02")).unwrap();
        let p2 = transition(&c, &h, tr(State::Published, "A1", "C02")).unwrap();
        assert!(!root.join(&pub1.file).exists());
        assert!(root.join(format!("04_ARCHIVED/{cid}-C01.pdf")).is_file());
        assert!(root.join(format!("03_PUBLISHED/{cid}-C02.pdf")).is_file());
        assert_eq!(p2.state, State::Published);

        let v = verify(&c, &h).unwrap();
        assert!(v.log.intact);
        assert!(v.problems.is_empty(), "{:?}", v.problems);
        assert_eq!(v.files, 4);

        // A changed shared copy is caught before it is published, and by the check
        transition(&c, &h, tr(State::Wip, "S0", "P03.01")).unwrap();
        transition(&c, &h, tr(State::Shared, "S2", "P03")).unwrap();
        let p3 = format!("02_SHARED/{cid}-P03.pdf");
        fs::write(root.join(&p3), b"tampered").unwrap();
        assert_eq!(transition(&c, &h, tr(State::Published, "A1", "C03")).unwrap_err().code, "changed_since_shared");
        let v = verify(&c, &h).unwrap();
        assert_eq!(v.problems.len(), 1);
        assert_eq!(v.problems[0].problem, "changed");

        // Archiving moves the current published copy
        let a = transition(&c, &h, tr(State::Archived, "", "")).unwrap();
        assert_eq!(a.state, State::Archived);
        assert!(root.join(format!("04_ARCHIVED/{cid}-C02.pdf")).is_file());
        assert!(log_tail(&c, &h, 100).unwrap().len() > 8);
    }

    #[test]
    fn deliverable_input_is_checked() {
        let t = tempfile::tempdir().unwrap();
        let c = ctx(t.path());
        let root = t.path().join("proj");
        let data = new_project(&c, &root, "iso19650");
        let h = &data.handle;
        let base = DeliverableInput { title: "Track layout".into(), ..Default::default() };
        // Incomplete IDs are fine in a plan
        let d = save_deliverable(&c, h, base.clone()).unwrap();
        assert_eq!(d.state, State::Wip);
        let mut bad = base.clone();
        bad.fields.insert("originator".into(), "A/B".into());
        assert_eq!(save_deliverable(&c, h, bad).unwrap_err().code, "bad_field");
        let mut bad = base.clone();
        bad.file = Some("../outside.pdf".into());
        assert_eq!(save_deliverable(&c, h, bad).unwrap_err().code, "outside_project");
        let mut bad = base.clone();
        bad.file = Some(".coypu-cde/project.json".into());
        assert_eq!(save_deliverable(&c, h, bad).unwrap_err().code, "outside_project");
        let mut bad = base.clone();
        bad.due = "31.12.2026".into();
        assert_eq!(save_deliverable(&c, h, bad).unwrap_err().code, "bad_date");
        let mut bad = base;
        bad.title = " ".into();
        assert_eq!(save_deliverable(&c, h, bad).unwrap_err().code, "required");
        delete_deliverable(&c, h, &d.id).unwrap();
    }

    #[test]
    fn issues_comments_and_snapshots() {
        let t = tempfile::tempdir().unwrap();
        let c = ctx(t.path());
        let root = t.path().join("proj");
        let data = new_project(&c, &root, "cz-rail");
        let h = &data.handle;
        let is = save_issue(
            &c,
            h,
            IssueInput { title: "Clearance at km 12.4".into(), topic_type: "Chyba".into(), topic_status: "Otevřená".into(), labels: vec!["Trať".into(), "Trať".into()], due_date: "2027-01-15".into(), ..Default::default() },
        )
        .unwrap();
        assert_eq!(is.labels.len(), 1);
        assert!(is_guid(&is.guid));
        let is = comment(&c, h, &is.guid, None, "Check the gauge.", None).unwrap();
        let cg = is.comments[0].guid.clone();
        let other = Ctx { config_dir: c.config_dir.clone(), author: "Someone else".into() };
        assert_eq!(comment(&other, h, &is.guid, Some(cg.clone()), "edited", None).unwrap_err().code, "not_author");
        comment(&c, h, &is.guid, Some(cg), "Check the gauge again.", None).unwrap();

        // A tiny PNG (1 × 1)
        let png: Vec<u8> = vec![
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, b'I', b'H', b'D', b'R', 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 0x1F, 0x15, 0xC4, 0x89,
        ];
        let pic = t.path().join("shot.png");
        fs::write(&pic, &png).unwrap();
        let is = add_snapshot(&c, h, &is.guid, &pic).unwrap();
        let vp = is.viewpoints[0].guid.clone();
        assert_eq!(snapshot(&c, h, &is.guid, &vp).unwrap(), png);
        let txt = t.path().join("shot.txt");
        fs::write(&txt, b"not an image").unwrap();
        assert_eq!(add_snapshot(&c, h, &is.guid, &txt).unwrap_err().code, "not_image");
        let is = remove_viewpoint(&c, h, &is.guid, &vp).unwrap();
        assert!(is.viewpoints.is_empty());
        delete_issue(&c, h, &is.guid).unwrap();
        assert!(load(&c, h).unwrap().issues.is_empty());
    }

    #[test]
    fn jpeg_size_is_read() {
        // SOI, APP0 (len 16), SOF0 with height 20, width 30
        let mut j = vec![0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10];
        j.extend_from_slice(&[0; 14]);
        j.extend_from_slice(&[0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 20, 0x00, 30, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        assert_eq!(image_info(&j), Some(("jpg", 30, 20)));
        assert_eq!(image_info(b"GIF89a........................"), None);
    }

    #[test]
    fn transitions_follow_iso_19650() {
        use State::*;
        assert!(allowed(Wip, Shared) && allowed(Shared, Published) && allowed(Published, Wip) && allowed(Shared, Wip));
        assert!(!allowed(Wip, Published) && !allowed(Published, Shared) && !allowed(Archived, Published) && !allowed(Published, Published));
    }
}
