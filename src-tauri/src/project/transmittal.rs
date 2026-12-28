//! Transmittals: what was handed over, to whom and why. The files are copied into a folder of their own, with one
//! list for people and one for programs. Nothing is sent: the person hands over the folder or the ZIP.

use super::files::{outside_zone, set_zone};
use super::history::{is_date, parse_number, Item, MAX_ITEMS, TRANSMITTALS};
use super::*;
use sha2::{Digest, Sha256};
use std::io::Write;

const LIST: &str = "transmittal.json";
const SHEET: &str = "transmittal.html";
const LIST_FORMAT: &str = "coypu-transmittal";
const LIST_VERSION: u32 = 1;
const MAX_TRANSMITTALS: usize = 5000;
/// The list of a folder that somebody else made
const MAX_LIST_BYTES: u64 = 4 * 1024 * 1024;
/// Names of further files that are shown; of the rest only the number
const MAX_EXTRA: usize = 50;

// ------------------------------------------------------------------ the list for programs

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct Named {
    name: String,
    code: String,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct Application {
    name: String,
    version: String,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct Source {
    name: String,
    revision: String,
    sha256: String,
}

#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct Entry {
    file: String,
    name: String,
    title: String,
    author: String,
    #[serde(rename = "type")]
    type_key: String,
    revision: String,
    state: String,
    suitability: String,
    date: String,
    sha256: String,
    bytes: Option<u64>,
    sources: Vec<Source>,
}

/// `transmittal.json`. The fields are described in docs/design/transmittal-format.md.
#[derive(Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct List {
    format: String,
    version: u32,
    id: String,
    number: String,
    project: Named,
    issued: String,
    by: String,
    to: String,
    purpose: String,
    note: String,
    application: Application,
    files: Vec<Entry>,
}

// ------------------------------------------------------------------ what the interface gets

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ItemView {
    pub container: String,
    pub name: String,
    pub title: String,
    pub revision: String,
    /// The revision that has replaced this one since
    pub newer: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReceiptView {
    pub time: String,
    pub by: String,
    pub person: String,
    pub date: String,
    pub note: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TransmittalView {
    pub id: String,
    pub number: String,
    pub time: String,
    pub by: String,
    pub to: String,
    pub purpose: String,
    pub note: String,
    pub path: String,
    pub items: Vec<ItemView>,
    pub receipts: Vec<ReceiptView>,
    /// Changes are refused: the history is damaged, incomplete or from a newer launcher
    pub locked: bool,
}

/// One transmittal as its history tells it.
pub struct Transmittal {
    chain: Chain,
    number: String,
    path: String,
    list_sha256: String,
    items: Vec<Item>,
}

/// Read all transmittals. They do not depend on each other, so one that cannot be read is an issue and no more.
pub fn read_all(root: &Path, issues: &mut Vec<Issue>) -> AppResult<BTreeMap<String, Transmittal>> {
    let mut out = BTreeMap::new();
    for (id, chain) in chains(root, &format!("history/{TRANSMITTALS}"), MAX_TRANSMITTALS, issues)? {
        // Receipts are independent of each other, so several ends are no conflict here
        let first = chain.events.first().map(|(_, e)| &e.body);
        if let (Some(Body::Issue { number, path, list_sha256, items, .. }), true) = (first, chain.events.iter().skip(1).all(|(_, e)| matches!(e.body, Body::Receipt { .. }))) {
            let (number, path, list_sha256, items) = (number.clone(), path.clone(), list_sha256.clone(), items.clone());
            out.insert(id, Transmittal { chain, number, path, list_sha256, items });
        } else if !chain.events.is_empty() {
            issues.push(Issue { code: "damaged", container: Some(id), detail: String::new() });
        }
    }
    let mut numbers: HashMap<&str, usize> = HashMap::new();
    for t in out.values() {
        *numbers.entry(&t.number).or_default() += 1;
    }
    let doubled: Vec<&str> = numbers.into_iter().filter(|(_, n)| *n > 1).map(|(number, _)| number).collect();
    for (id, t) in out.iter().filter(|(_, t)| doubled.contains(&t.number.as_str())) {
        issues.push(Issue { code: "duplicateNumber", container: Some(id.clone()), detail: t.number.clone() });
    }
    Ok(out)
}

impl Transmittal {
    pub fn view(&self, id: &str, p: &Loaded) -> TransmittalView {
        let mut v = TransmittalView {
            id: id.into(),
            number: self.number.clone(),
            time: String::new(),
            by: String::new(),
            to: String::new(),
            purpose: String::new(),
            note: String::new(),
            path: self.path.clone(),
            items: self
                .items
                .iter()
                .map(|i| ItemView {
                    container: i.container.clone(),
                    name: i.name.clone(),
                    title: p.containers.get(&i.container).map(|(_, s)| s.title.clone()).unwrap_or_default(),
                    revision: i.revision.clone(),
                    newer: p.marks.newer.get(&i.version).cloned(),
                })
                .collect(),
            receipts: vec![],
            locked: self.chain.writable().is_err(),
        };
        for (_, e) in &self.chain.events {
            match &e.body {
                Body::Issue { to, purpose, note, .. } => {
                    v.time.clone_from(&e.time);
                    v.by.clone_from(&e.author);
                    v.to.clone_from(to);
                    v.purpose.clone_from(purpose);
                    v.note.clone_from(note);
                }
                Body::Receipt { person, date, note } => {
                    v.receipts.push(ReceiptView { time: e.time.clone(), by: e.author.clone(), person: person.clone(), date: date.clone(), note: note.clone() });
                }
                _ => {}
            }
        }
        v
    }

    /// Compare what was handed over with the history.
    pub fn verify(&self, root: &Path, id: &str, out: &mut Verification) {
        let list = std::iter::once((LIST, &self.list_sha256));
        for (file, sha256) in list.chain(self.items.iter().map(|i| (i.file.as_str(), &i.sha256))) {
            out.files += 1;
            if let Some(code) = compare(root, &format!("{}/{file}", self.path), sha256) {
                out.problems.push(Problem { container: id.into(), name: self.number.clone(), revision: file.into(), code });
            }
        }
    }
}

// ------------------------------------------------------------------ making one

/// The words of the list for people, in the language of the interface.
#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Labels {
    pub lang: String,
    pub title: String,
    pub project: String,
    pub issued: String,
    pub by: String,
    pub to: String,
    pub purpose: String,
    pub note: String,
    pub file: String,
    pub name: String,
    pub revision: String,
    pub state: String,
    pub shared: String,
    pub published: String,
    pub suitability: String,
    pub bytes: String,
    pub check: String,
    pub received: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TransmittalRequest {
    pub items: Vec<SourcePick>,
    pub to: String,
    pub purpose: String,
    pub note: String,
    pub zip: bool,
    pub labels: Labels,
}

fn escape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            '\n' => out.push_str("<br>"),
            c if names::deceptive(c) => out.push(char::REPLACEMENT_CHARACTER),
            c => out.push(c),
        }
    }
    out
}

/// The list for people: one page without scripts, which loads nothing.
fn sheet(l: &List, w: &Labels) -> String {
    let row = |label: &str, value: &str| if value.is_empty() { String::new() } else { format!("<tr><th scope=\"row\">{}</th><td>{}</td></tr>\n", escape(label), escape(value)) };
    let mut files = String::new();
    for f in &l.files {
        let state = if f.state == "published" { &w.published } else { &w.shared };
        files += &format!(
            "<tr><td><a href=\"{file}\">{file}</a><br><small class=\"sha\">{sha}</small></td><td>{name}<br><small>{title}</small></td><td>{rev}</td><td>{state}</td><td>{suit}</td><td class=\"n\">{bytes}</td></tr>\n",
            file = escape(&f.file),
            sha = escape(&f.sha256),
            name = escape(&f.name),
            title = escape(&f.title),
            rev = escape(&f.revision),
            state = escape(state),
            suit = escape(&f.suitability),
            bytes = f.bytes.unwrap_or_default(),
        );
    }
    let head: String = [&w.file, &w.name, &w.revision, &w.state, &w.suitability, &w.bytes].map(|h| format!("<th scope=\"col\">{}</th>", escape(h))).concat();
    let facts = [
        row(&w.project, &format!("{} ({})", l.project.name, l.project.code)),
        row(&w.to, &l.to),
        row(&w.by, &l.by),
        row(&w.issued, &l.issued.replace('T', " ").replace('Z', " UTC")),
        row(&w.purpose, &l.purpose),
        row(&w.note, &l.note),
    ]
    .concat();
    let title = format!("{} {}", w.title, l.number);
    format!(
        "<!DOCTYPE html>
<html lang=\"{lang}\">
<head>
<meta charset=\"utf-8\">
<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'\">
<title>{title}</title>
<style>
body {{ font: 15px/1.45 'Segoe UI', system-ui, sans-serif; color: #1b2230; max-width: 1000px; margin: 32px auto; padding: 0 20px; }}
h1 {{ font-size: 24px; }}
table {{ border-collapse: collapse; width: 100%; margin: 0 0 24px; }}
th, td {{ text-align: left; vertical-align: top; padding: 7px 10px; border-bottom: 1px solid #d5dae3; }}
.facts th {{ width: 160px; }}
.files thead th {{ border-bottom: 2px solid #1b2230; }}
.n {{ text-align: right; }}
small {{ color: #56607a; }}
.sha {{ font-family: Consolas, monospace; font-size: 10px; overflow-wrap: anywhere; }}
.sign {{ margin-top: 40px; }}
tr {{ break-inside: avoid; }}
</style>
</head>
<body>
<h1>{title}</h1>
<table class=\"facts\">
{facts}</table>
<table class=\"files\">
<thead><tr>{head}</tr></thead>
<tbody>
{files}</tbody>
</table>
<p><small>{check}</small></p>
<p class=\"sign\">{received}: ______________________________</p>
</body>
</html>
",
        lang = escape(&w.lang),
        title = escape(&title),
        check = escape(&w.check),
        received = escape(&w.received),
    )
}

fn write_new(path: &Path, bytes: &[u8]) -> AppResult<()> {
    let mut f = fs::OpenOptions::new().write(true).create_new(true).open(path)?;
    f.write_all(bytes)?;
    f.sync_all()?;
    Ok(())
}

/// The ZIP format knows no time zone. This is UTC, like every time in a transmittal.
fn zip_time(iso: &str) -> zip::DateTime {
    let part = |at: usize, len: usize| iso.get(at..at + len).and_then(|t| t.parse::<u16>().ok()).unwrap_or(0);
    let small = |at: usize| part(at, 2) as u8;
    zip::DateTime::from_date_and_time(part(0, 4), small(5), small(8), small(11), small(14), small(17)).unwrap_or_default()
}

fn pack(zip: &Path, folder: &Path, files: &[&str], issued: &str) -> AppResult<()> {
    let mut z = zip::ZipWriter::new(fs::OpenOptions::new().write(true).create_new(true).open(zip)?);
    let options = zip::write::SimpleFileOptions::default().last_modified_time(zip_time(issued));
    let mut zone = None;
    for name in files {
        zone = zone.max(outside_zone(&folder.join(name)));
        let mut from = fs::File::open(folder.join(name))?;
        z.start_file(*name, options.large_file(from.metadata()?.len() >= u64::from(u32::MAX)))?;
        std::io::copy(&mut from, &mut z)?;
    }
    z.finish()?.sync_all()?;
    // A ZIP cannot hold the marks of single files; Windows gives its own mark to all files that come out of it
    if let Some(zone) = zone {
        set_zone(zip, zone);
    }
    Ok(())
}

/// Put copies of shared or published revisions together for somebody. Returns the transmittal's id.
pub fn issue(root: &Path, author: &str, r: &TransmittalRequest) -> AppResult<String> {
    let author = author_ok(author)?;
    let to = line("to", &r.to, 200, true)?;
    let purpose = line("purpose", &r.purpose, 200, true)?;
    let note = text("note", &r.note, 2000)?;
    if r.items.is_empty() {
        return Err(AppError::new("nothing_chosen", ""));
    }
    if r.items.len() > MAX_ITEMS {
        return Err(AppError::new("too_many_files", MAX_ITEMS.to_string()));
    }
    let p = read(root)?;
    p.project.writable()?;
    if p.transmittals.len() + MARGIN > MAX_TRANSMITTALS {
        return Err(AppError::new("project_full", ""));
    }
    let last = p.transmittals.values().filter_map(|t| parse_number(&t.number)).max().unwrap_or(0);
    let number = format!("T-{:04}", last + 1);
    // The folder that is handed over has a plain name; the one around it is made for this copy alone
    let name = format!("{}-{number}", p.info.code);
    let claim = Claim::new(root, TRANSMITTALS, &number)?;
    let path = format!("{}/{name}", claim.rel);
    let folder = names::ensure_dir(root, &path)?;

    let mut items: Vec<Item> = Vec::new();
    let mut files: Vec<Entry> = Vec::new();
    for pick in &r.items {
        let (chain, state) = p.container(&pick.container)?;
        chain.writable()?;
        if chain.heads.len() > 1 {
            return Err(AppError::new("in_conflict", state.name.clone()));
        }
        if p.name_doubled(&pick.container) {
            return Err(AppError::new("check_failed", state.name.clone()));
        }
        let v = state.version(&pick.version).ok_or_else(|| AppError::new("unknown_container", ""))?;
        if v.stage == Stage::Wip {
            return Err(AppError::new("not_shared", state.name.clone()));
        }
        // Somebody shared a newer revision after the list was shown
        if state.latest(v.stage).map(|l| &l.id) != Some(&v.id) {
            return Err(AppError::new("changed_meanwhile", state.name.clone()));
        }
        if items.iter().any(|i| i.version == v.id) {
            continue;
        }
        let ending = state.file_name.strip_prefix(&state.name).filter(|e| e.starts_with('.')).unwrap_or_default();
        let file = format!("{}_{}{ending}", state.name, v.content.revision);
        let (sha256, bytes) = copy_new(&inside(root, &v.content.path)?, &folder.join(&file))?;
        if sha256 != v.content.sha256 {
            return Err(AppError::new("recorded_changed", v.content.path.clone()));
        }
        let sources = p.sources(v).into_iter().zip(&v.content.sources).map(|(s, r)| Source { name: s.name, revision: s.revision, sha256: r.sha256.clone() }).collect();
        files.push(Entry {
            file: file.clone(),
            name: state.name.clone(),
            title: state.title.clone(),
            author: state.author.clone(),
            type_key: state.type_key.clone(),
            revision: v.content.revision.clone(),
            state: v.stage.folder().into(),
            suitability: v.content.suitability.clone(),
            date: v.time.clone(),
            sha256: sha256.clone(),
            bytes: Some(bytes),
            sources,
        });
        items.push(Item { container: pick.container.clone(), version: v.id.clone(), name: state.name.clone(), revision: v.content.revision.clone(), sha256, file });
    }

    let id = unique_id();
    let list = List {
        format: LIST_FORMAT.into(),
        version: LIST_VERSION,
        id: id.clone(),
        number: number.clone(),
        project: Named { name: p.info.name.clone(), code: p.info.code.clone() },
        issued: iso_time(std::time::SystemTime::now()),
        by: author.clone(),
        to: to.clone(),
        purpose: purpose.clone(),
        note: note.clone(),
        application: Application { name: "COYPU Launcher".into(), version: env!("CARGO_PKG_VERSION").into() },
        files,
    };
    let bytes = serde_json::to_vec_pretty(&list)?;
    let list_sha256 = hex::encode(Sha256::digest(&bytes));
    write_new(&folder.join(LIST), &bytes)?;
    write_new(&folder.join(SHEET), sheet(&list, &r.labels).as_bytes())?;
    let mut made: Vec<&str> = vec![LIST, SHEET];
    made.extend(items.iter().map(|i| i.file.as_str()));
    let zip = claim.path.join(format!("{name}.zip"));
    if r.zip {
        pack(&zip, &folder, &made, &list.issued)?;
    }
    let made: Vec<PathBuf> = made.into_iter().map(|f| folder.join(f)).collect();
    write_event(root, &format!("{TRANSMITTALS}/{id}"), vec![], &author, Body::Issue { number, to, purpose, note, path, list_sha256, items })?;
    claim.keep();
    made.iter().chain(r.zip.then_some(&zip)).for_each(|f| protect(f));
    Ok(id)
}

/// Note that the other side confirmed a transmittal.
pub fn receive(root: &Path, author: &str, id: &str, person: &str, date: &str, note: &str) -> AppResult<()> {
    let author = author_ok(author)?;
    let person = line("person", person, 100, true)?;
    let note = text("note", note, 2000)?;
    if !is_date(date) {
        return Err(AppError::new("bad_date", date));
    }
    let p = read(root)?;
    let chain = &p.transmittals.get(id).ok_or_else(|| AppError::new("unknown_container", ""))?.chain;
    chain.writable()?;
    write_event(root, &format!("{TRANSMITTALS}/{id}"), chain.heads.clone(), &author, Body::Receipt { person, date: date.into(), note })?;
    Ok(())
}

/// What to show in the file manager: the ZIP when there is one, else the list in the folder.
pub fn place(root: &Path, id: &str) -> AppResult<PathBuf> {
    let p = read(root)?;
    let t = p.transmittals.get(id).ok_or_else(|| AppError::new("unknown_container", ""))?;
    let zip = inside(root, &format!("{}.zip", t.path))?;
    let list = inside(root, &format!("{}/{SHEET}", t.path))?;
    [zip, list].into_iter().find(|f| f.is_file()).ok_or_else(|| AppError::new("not_a_file", t.path.clone()))
}

// ------------------------------------------------------------------ a folder that somebody else made

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReceivedFile {
    pub file: String,
    pub name: String,
    pub title: String,
    pub author: String,
    pub revision: String,
    pub state: String,
    pub suitability: String,
    /// `ok`, `changed`, `missing`, `unreadable` or `refused` (a name that leads somewhere else, deceives or repeats)
    pub status: &'static str,
    /// Where the file is, when it is as the list says and can be added to a project
    pub path: Option<String>,
    /// A container of this project that already has this content: its name and revision
    pub known_as: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Received {
    pub number: String,
    pub project: String,
    pub code: String,
    pub issued: String,
    pub by: String,
    pub to: String,
    pub purpose: String,
    pub note: String,
    pub files: Vec<ReceivedFile>,
    /// Files in the folder that the list does not name: the first ones, and how many more there are
    pub extra: Vec<String>,
    pub extra_more: usize,
}

/// Text from somebody else's file: one line, not too long, and what would deceive the reader is made visible.
fn short(text: &str) -> String {
    text.chars().map(|c| if c.is_control() { ' ' } else if names::deceptive(c) { char::REPLACEMENT_CHARACTER } else { c }).take(200).collect()
}

/// Compare a received folder with its list. Only reads.
pub fn inspect_received(root: &Path, folder: &Path) -> AppResult<Received> {
    let not_one = || AppError::new("not_a_transmittal", folder.display().to_string());
    let file = inside(folder, LIST)?;
    let meta = fs::metadata(&file).map_err(|_| not_one())?;
    if !meta.is_file() || meta.len() > MAX_LIST_BYTES {
        return Err(not_one());
    }
    let list: List = serde_json::from_slice(&fs::read(&file)?).map_err(|_| not_one())?;
    if list.format != LIST_FORMAT {
        return Err(not_one());
    }
    if list.version > LIST_VERSION {
        return Err(AppError::new("list_newer", ""));
    }
    if list.files.len() > MAX_ITEMS {
        return Err(AppError::new("too_many_files", MAX_ITEMS.to_string()));
    }
    let p = read(root)?;
    let mut known: HashMap<&str, String> = HashMap::new();
    for (_, s) in p.containers.values() {
        for v in &s.versions {
            known.insert(&v.content.sha256, format!("{} {}", s.name, v.content.revision));
        }
    }
    let mut named: HashSet<String> = [LIST, SHEET].map(String::from).into();
    let files = list
        .files
        .iter()
        .map(|f| {
            // The name must be a plain one: no folder, no link to another place. A name that comes again would only
            // make the launcher read the same file again
            let new = named.insert(f.file.to_lowercase());
            let path = if new && names::safe_component(&f.file) { inside(folder, &f.file).ok() } else { None };
            let status = match &path {
                None => "refused",
                // Another size says it without reading the file
                Some(p) if f.bytes.is_some_and(|b| fs::metadata(p).is_ok_and(|m| m.is_file() && m.len() != b)) => "changed",
                Some(_) => compare(folder, &f.file, &f.sha256).unwrap_or("ok"),
            };
            ReceivedFile {
                file: short(&f.file),
                name: short(&f.name),
                title: short(&f.title),
                author: short(&f.author),
                revision: short(&f.revision),
                state: short(&f.state),
                suitability: short(&f.suitability),
                path: path.filter(|p| status == "ok" && known_type(p).is_ok()).map(|p| p.display().to_string()),
                known_as: if status == "ok" { known.get(f.sha256.to_ascii_lowercase().as_str()).cloned() } else { None },
                status,
            }
        })
        .collect();
    let mut extra = Vec::new();
    for entry in fs::read_dir(folder)?.take(10_000) {
        let name = entry?.file_name().to_string_lossy().into_owned();
        if !named.contains(&name.to_lowercase()) {
            extra.push(short(&name));
        }
    }
    extra.sort();
    let extra_more = extra.len().saturating_sub(MAX_EXTRA);
    extra.truncate(MAX_EXTRA);
    Ok(Received {
        number: short(&list.number),
        project: short(&list.project.name),
        code: short(&list.project.code),
        issued: short(&list.issued),
        by: short(&list.by),
        to: short(&list.to),
        purpose: short(&list.purpose),
        note: list.note.chars().filter(|c| !names::deceptive(*c) || *c == '\n').take(2000).collect(),
        files,
        extra,
        extra_more,
    })
}
