//! Issues exchanged as BCF (buildingSMART BIM Collaboration Format): export to BCF 3.0, import from BCF 2.1
//! and 3.0. An imported file is untrusted: the archive and every XML file in it are read with limits, names
//! inside it never become paths, and files are stored under names the launcher makes up.

use super::model::{DocumentRef, HeaderFile, Issue, IssueComment, Preset, Project, StoredDocument, ViewpointRef};
use super::naming::{is_date, is_datetime, is_guid, new_guid};
use super::safe;
use super::store::{image_info, MAX_COMMENTS, MAX_ISSUES, MAX_SNAPSHOT, MAX_VIEWPOINTS};
use super::xml::{self, esc, Node};
use crate::error::{AppError, AppResult};
use serde::Serialize;
use std::collections::{BTreeSet, HashMap};
use std::fs;
use std::io::{Read, Write};
use std::path::Path;
use zip::write::SimpleFileOptions;

const VERSION_XML: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<Version VersionId="3.0" xsi:noNamespaceSchemaLocation="https://raw.githubusercontent.com/buildingSMART/BCF-XML/release_3_0/Schemas/version.xsd" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"></Version>
"#;

const MAX_ARCHIVE: u64 = 300 * 1024 * 1024;
const MAX_ENTRIES: usize = 20_000;
const MAX_ENTRY: u64 = 50 * 1024 * 1024;
const MAX_TOTAL: u64 = 1024 * 1024 * 1024;
const MAX_RATIO: u64 = 200;
const MAX_XML: u64 = 16 * 1024 * 1024;
const MAX_DOCUMENTS: usize = 2_000;

// ------------------------------------------------------------------ export

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportReport {
    pub topics: usize,
    pub viewpoints: usize,
    pub documents: usize,
}

fn line(x: &mut String, depth: usize, name: &str, value: &str) {
    let v = value.trim();
    if !v.is_empty() {
        x.push_str(&"  ".repeat(depth));
        x.push_str(&format!("<{name}>{}</{name}>\n", esc(v)));
    }
}

fn open_tag(x: &mut String, depth: usize, tag: &str) {
    x.push_str(&"  ".repeat(depth));
    x.push_str(tag);
    x.push('\n');
}

/// A date as BCF wants it (`xs:dateTime`). A plain due date becomes midday UTC, so it shows on the same
/// day in every time zone of the users who might open it.
fn date_time(s: &str) -> String {
    if is_date(s) {
        format!("{s}T12:00:00Z")
    } else {
        s.to_string()
    }
}

fn unique<'a>(base: &'a [String], extra: impl Iterator<Item = &'a String>) -> Vec<&'a String> {
    let mut out: Vec<&String> = Vec::new();
    for v in base.iter().chain(extra) {
        if !v.trim().is_empty() && !out.contains(&v) {
            out.push(v);
        }
    }
    out
}

/// `extensions.xml`: the preset's values plus any value the exported topics use.
fn extensions(p: &Preset, issues: &[&Issue]) -> String {
    let b = &p.bcf;
    let groups: [(&str, &str, Vec<&String>); 6] = [
        ("TopicTypes", "TopicType", unique(&b.topic_types, issues.iter().map(|i| &i.topic_type))),
        ("TopicStatuses", "TopicStatus", unique(&b.topic_statuses, issues.iter().map(|i| &i.topic_status))),
        ("Priorities", "Priority", unique(&b.priorities, issues.iter().filter_map(|i| i.priority.as_ref()))),
        ("TopicLabels", "TopicLabel", unique(&b.labels, issues.iter().flat_map(|i| i.labels.iter()))),
        ("Users", "User", unique(&[], issues.iter().filter_map(|i| i.assigned_to.as_ref()))),
        ("Stages", "Stage", unique(&b.stages, issues.iter().filter_map(|i| i.stage.as_ref()))),
    ];
    let mut x = String::from("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<Extensions>\n");
    for (outer, inner, values) in groups {
        if values.is_empty() {
            continue;
        }
        open_tag(&mut x, 1, &format!("<{outer}>"));
        for v in values {
            line(&mut x, 2, inner, v);
        }
        open_tag(&mut x, 1, &format!("</{outer}>"));
    }
    x.push_str("</Extensions>\n");
    x
}

fn project_xml(project: &Project) -> String {
    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<ProjectInfo>\n  <Project ProjectId=\"{}\">\n    <Name>{}</Name>\n  </Project>\n</ProjectInfo>\n",
        esc(&project.id),
        esc(&format!("{} {}", project.code, project.name))
    )
}

fn documents_xml(docs: &[&StoredDocument]) -> String {
    let mut x = String::from("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<DocumentInfo>\n  <Documents>\n");
    for d in docs {
        open_tag(&mut x, 2, &format!("<Document Guid=\"{}\">", esc(&d.guid)));
        line(&mut x, 3, "Filename", &d.filename);
        line(&mut x, 3, "Description", d.description.as_deref().unwrap_or(""));
        open_tag(&mut x, 2, "</Document>");
    }
    x.push_str("  </Documents>\n</DocumentInfo>\n");
    x
}

/// `markup.bcf` of one topic, in the element order of the BCF 3.0 schema. `docs` are the documents in the
/// file; references to any other internal document are left out.
pub fn markup(is: &Issue, vps: &[ViewpointRef], docs: &BTreeSet<&str>) -> String {
    let mut x = String::from("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<Markup>\n");
    if !is.header_files.is_empty() {
        open_tag(&mut x, 1, "<Header>");
        open_tag(&mut x, 2, "<Files>");
        for f in &is.header_files {
            let mut attrs = String::new();
            if let Some(v) = &f.ifc_project {
                attrs.push_str(&format!(" IfcProject=\"{}\"", esc(v)));
            }
            if let Some(v) = &f.ifc_spatial_structure_element {
                attrs.push_str(&format!(" IfcSpatialStructureElement=\"{}\"", esc(v)));
            }
            attrs.push_str(&format!(" IsExternal=\"{}\"", f.is_external));
            open_tag(&mut x, 3, &format!("<File{attrs}>"));
            line(&mut x, 4, "Filename", f.filename.as_deref().unwrap_or(""));
            line(&mut x, 4, "Date", f.date.as_deref().unwrap_or(""));
            line(&mut x, 4, "Reference", f.reference.as_deref().unwrap_or(""));
            open_tag(&mut x, 3, "</File>");
        }
        open_tag(&mut x, 2, "</Files>");
        open_tag(&mut x, 1, "</Header>");
    }
    let mut attrs = format!(" Guid=\"{}\"", esc(&is.guid));
    if let Some(v) = is.server_assigned_id.as_deref().filter(|v| !v.trim().is_empty()) {
        attrs.push_str(&format!(" ServerAssignedId=\"{}\"", esc(v)));
    }
    attrs.push_str(&format!(" TopicType=\"{}\" TopicStatus=\"{}\"", esc(&is.topic_type), esc(&is.topic_status)));
    open_tag(&mut x, 1, &format!("<Topic{attrs}>"));
    if !is.reference_links.is_empty() {
        open_tag(&mut x, 2, "<ReferenceLinks>");
        for l in &is.reference_links {
            line(&mut x, 3, "ReferenceLink", l);
        }
        open_tag(&mut x, 2, "</ReferenceLinks>");
    }
    line(&mut x, 2, "Title", &is.title);
    line(&mut x, 2, "Priority", is.priority.as_deref().unwrap_or(""));
    if !is.labels.is_empty() {
        open_tag(&mut x, 2, "<Labels>");
        for l in &is.labels {
            line(&mut x, 3, "Label", l);
        }
        open_tag(&mut x, 2, "</Labels>");
    }
    line(&mut x, 2, "CreationDate", &is.creation_date);
    line(&mut x, 2, "CreationAuthor", &is.creation_author);
    line(&mut x, 2, "ModifiedDate", is.modified_date.as_deref().unwrap_or(""));
    line(&mut x, 2, "ModifiedAuthor", is.modified_author.as_deref().unwrap_or(""));
    line(&mut x, 2, "DueDate", &date_time(is.due_date.as_deref().unwrap_or("")));
    line(&mut x, 2, "AssignedTo", is.assigned_to.as_deref().unwrap_or(""));
    line(&mut x, 2, "Stage", is.stage.as_deref().unwrap_or(""));
    line(&mut x, 2, "Description", is.description.as_deref().unwrap_or(""));
    let refs: Vec<&DocumentRef> =
        is.document_references.iter().filter(|d| d.url.as_deref().is_some_and(|u| !u.trim().is_empty()) || d.document_guid.as_deref().is_some_and(|g| docs.contains(g))).collect();
    if !refs.is_empty() {
        open_tag(&mut x, 2, "<DocumentReferences>");
        for d in refs {
            open_tag(&mut x, 3, &format!("<DocumentReference Guid=\"{}\">", esc(&d.guid)));
            match (&d.document_guid, &d.url) {
                (Some(g), _) if docs.contains(g.as_str()) => line(&mut x, 4, "DocumentGuid", g),
                (_, Some(u)) => line(&mut x, 4, "Url", u),
                _ => {}
            }
            line(&mut x, 4, "Description", d.description.as_deref().unwrap_or(""));
            open_tag(&mut x, 3, "</DocumentReference>");
        }
        open_tag(&mut x, 2, "</DocumentReferences>");
    }
    if !is.related_topics.is_empty() {
        open_tag(&mut x, 2, "<RelatedTopics>");
        for g in &is.related_topics {
            open_tag(&mut x, 3, &format!("<RelatedTopic Guid=\"{}\"/>", esc(g)));
        }
        open_tag(&mut x, 2, "</RelatedTopics>");
    }
    if !is.comments.is_empty() {
        open_tag(&mut x, 2, "<Comments>");
        for c in &is.comments {
            open_tag(&mut x, 3, &format!("<Comment Guid=\"{}\">", esc(&c.guid)));
            line(&mut x, 4, "Date", &c.date);
            line(&mut x, 4, "Author", &c.author);
            line(&mut x, 4, "Comment", &c.text);
            if let Some(v) = c.viewpoint.as_deref().filter(|v| vps.iter().any(|p| p.guid == *v)) {
                open_tag(&mut x, 4, &format!("<Viewpoint Guid=\"{}\"/>", esc(v)));
            }
            line(&mut x, 4, "ModifiedDate", c.modified_date.as_deref().unwrap_or(""));
            line(&mut x, 4, "ModifiedAuthor", c.modified_author.as_deref().unwrap_or(""));
            open_tag(&mut x, 3, "</Comment>");
        }
        open_tag(&mut x, 2, "</Comments>");
    }
    if !vps.is_empty() {
        open_tag(&mut x, 2, "<Viewpoints>");
        for v in vps {
            open_tag(&mut x, 3, &format!("<ViewPoint Guid=\"{}\">", esc(&v.guid)));
            line(&mut x, 4, "Viewpoint", v.viewpoint.as_deref().unwrap_or(""));
            line(&mut x, 4, "Snapshot", v.snapshot.as_deref().unwrap_or(""));
            if let Some(i) = v.index {
                line(&mut x, 4, "Index", &i.to_string());
            }
            open_tag(&mut x, 3, "</ViewPoint>");
        }
        open_tag(&mut x, 2, "</Viewpoints>");
    }
    open_tag(&mut x, 1, "</Topic>");
    x.push_str("</Markup>\n");
    x
}

fn put<W: Write + std::io::Seek>(zip: &mut zip::ZipWriter<W>, name: &str, bytes: &[u8], opts: SimpleFileOptions) -> AppResult<()> {
    zip.start_file(name, opts)?;
    zip.write_all(bytes)?;
    Ok(())
}

fn put_file<W: Write + std::io::Seek>(zip: &mut zip::ZipWriter<W>, name: &str, path: &Path, opts: SimpleFileOptions) -> AppResult<()> {
    zip.start_file(name, opts)?;
    std::io::copy(&mut fs::File::open(path)?, zip)?;
    Ok(())
}

fn write_zip(meta: &Path, project: &Project, issues: &[&Issue], documents: &[StoredDocument], target: &Path) -> AppResult<ExportReport> {
    let opts = SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
    let mut zip = zip::ZipWriter::new(fs::File::create(target)?);
    put(&mut zip, "bcf.version", VERSION_XML.as_bytes(), opts)?;
    put(&mut zip, "extensions.xml", extensions(&project.preset, issues).as_bytes(), opts)?;
    put(&mut zip, "project.bcfp", project_xml(project).as_bytes(), opts)?;

    let wanted: BTreeSet<&str> = issues.iter().flat_map(|i| i.document_references.iter().filter_map(|d| d.document_guid.as_deref())).collect();
    let docs: Vec<&StoredDocument> =
        documents.iter().filter(|d| wanted.contains(d.guid.as_str()) && is_guid(&d.guid) && meta.join("documents").join(&d.guid).is_file()).collect();
    let in_file: BTreeSet<&str> = docs.iter().map(|d| d.guid.as_str()).collect();
    if !docs.is_empty() {
        put(&mut zip, "documents.xml", documents_xml(&docs).as_bytes(), opts)?;
        zip.add_directory("Documents/", opts)?;
        for d in &docs {
            put_file(&mut zip, &format!("Documents/{}", d.guid), &meta.join("documents").join(&d.guid), opts)?;
        }
    }

    let mut viewpoints = 0;
    for is in issues {
        let dir = meta.join("issues").join(&is.guid);
        // Only files that are really there are named in the markup
        let present = |n: &Option<String>| n.clone().filter(|n| safe::is_safe_component(n) && dir.join(n).is_file());
        let vps: Vec<ViewpointRef> =
            is.viewpoints.iter().map(|v| ViewpointRef { guid: v.guid.clone(), viewpoint: present(&v.viewpoint), snapshot: present(&v.snapshot), index: v.index }).collect();
        zip.add_directory(format!("{}/", is.guid), opts)?;
        put(&mut zip, &format!("{}/markup.bcf", is.guid), markup(is, &vps, &in_file).as_bytes(), opts)?;
        for v in &vps {
            for name in [&v.viewpoint, &v.snapshot].into_iter().flatten() {
                put_file(&mut zip, &format!("{}/{}", is.guid, name), &dir.join(name), opts)?;
            }
        }
        viewpoints += vps.len();
    }
    zip.finish()?.sync_all()?;
    Ok(ExportReport { topics: issues.len(), viewpoints, documents: docs.len() })
}

/// Write a BCF 3.0 file (through a temporary file, so a failed export leaves nothing half-written).
pub fn export(meta: &Path, project: &Project, issues: &[&Issue], documents: &[StoredDocument], dest: &Path) -> AppResult<ExportReport> {
    let tmp = dest.with_extension("bcf.part");
    match write_zip(meta, project, issues, documents, &tmp) {
        Ok(r) => {
            fs::rename(&tmp, dest)?;
            Ok(r)
        }
        Err(e) => {
            let _ = fs::remove_file(&tmp);
            Err(e)
        }
    }
}

// ------------------------------------------------------------------ import

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportReport {
    pub version: String,
    pub added: usize,
    pub updated: usize,
    pub unchanged: usize,
    pub comments: usize,
    pub viewpoints: usize,
    pub documents: usize,
    /// Topics or parts left out, with the reason
    pub skipped: Vec<String>,
}

impl ImportReport {
    fn skip(&mut self, s: String) {
        if self.skipped.len() < 200 {
            self.skipped.push(s);
        }
    }
}

struct Archive {
    zip: zip::ZipArchive<fs::File>,
    /// Lower-case `/`-separated entry name → index
    index: HashMap<String, usize>,
}

impl Archive {
    fn open(path: &Path) -> AppResult<Self> {
        let m = fs::metadata(path)?;
        if !m.is_file() {
            return Err(AppError::new("not_a_file", path.display().to_string()));
        }
        if m.len() > MAX_ARCHIVE {
            return Err(AppError::new("too_large", format!("{} bytes (limit {MAX_ARCHIVE})", m.len())));
        }
        let mut zip = zip::ZipArchive::new(fs::File::open(path)?).map_err(|e| AppError::new("bad_bcf", e.to_string()))?;
        if zip.len() > MAX_ENTRIES {
            return Err(AppError::new("unsafe_archive", "too many entries"));
        }
        let mut index = HashMap::new();
        let mut total = 0u64;
        for i in 0..zip.len() {
            let e = zip.by_index_raw(i)?;
            let raw = e.name().map(|n| n.into_owned()).unwrap_or_default();
            if e.is_symlink() {
                return Err(AppError::new("unsafe_archive", format!("symbolic link: {raw}")));
            }
            if e.is_dir() || raw.ends_with('/') || raw.ends_with('\\') {
                continue;
            }
            let rel = crate::install::safe_entry_path(&raw).ok_or_else(|| AppError::new("unsafe_archive", format!("entry escapes the archive: {raw}")))?;
            let (size, packed) = (e.size(), e.compressed_size());
            if size > MAX_ENTRY {
                return Err(AppError::new("too_large", format!("{raw}: {size} bytes")));
            }
            if size > 1024 * 1024 && size / packed.max(1) > MAX_RATIO {
                return Err(AppError::new("unsafe_archive", format!("{raw}: suspicious compression ratio")));
            }
            total += size;
            if total > MAX_TOTAL {
                return Err(AppError::new("too_large", "the archive unpacks to more than 1 GiB"));
            }
            let key = rel.components().map(|c| c.as_os_str().to_string_lossy().into_owned()).collect::<Vec<_>>().join("/").to_lowercase();
            index.entry(key).or_insert(i);
        }
        Ok(Self { zip, index })
    }

    fn has(&self, name: &str) -> bool {
        self.index.contains_key(&name.to_lowercase())
    }

    /// An entry's bytes, read with a limit whatever its header claims.
    fn read(&mut self, name: &str, max: u64) -> AppResult<Option<Vec<u8>>> {
        let Some(&i) = self.index.get(&name.to_lowercase()) else { return Ok(None) };
        let mut e = self.zip.by_index(i)?;
        let mut buf = Vec::new();
        (&mut e).take(max + 1).read_to_end(&mut buf)?;
        if buf.len() as u64 > max {
            return Err(AppError::new("too_large", format!("{name}: more than {max} bytes")));
        }
        Ok(Some(buf))
    }
}

/// Text from an imported file: control characters dropped, length capped.
fn fit(s: &str, max: usize) -> String {
    s.trim().chars().filter(|&c| c == '\n' || c == '\t' || !c.is_control()).take(max).collect::<String>().trim().to_string()
}

fn fit_line(s: &str, max: usize) -> String {
    fit(&s.replace(['\r', '\n', '\t'], " "), max)
}

fn some(s: String) -> Option<String> {
    (!s.is_empty()).then_some(s)
}

fn text(n: &Node, name: &str, max: usize) -> Option<String> {
    n.text_of(name).map(|t| fit_line(&t, max)).and_then(some)
}

fn date(n: &Node, name: &str) -> Option<String> {
    n.text_of(name).filter(|d| is_datetime(d))
}

fn guid_attr(n: &Node) -> Option<String> {
    n.attr("Guid").map(|g| g.trim().to_ascii_lowercase()).filter(|g| is_guid(g))
}

fn is_ifc_guid(s: &str) -> bool {
    s.len() == 22 && s.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '$')
}

/// A file name the markup gives for a viewpoint or snapshot: only a plain name inside the topic folder.
fn plain_name(n: &Node, name: &str) -> Option<String> {
    n.text_of(name).filter(|v| safe::is_safe_component(v) && !v.contains('/'))
}

/// Children of a wrapper element (BCF 3.0) or repeated elements directly under `parent` (BCF 2.1).
fn items<'a>(parent: &'a Node, wrapper: &str, item: &'a str, v3: bool) -> Vec<&'a Node> {
    if v3 {
        parent.child(wrapper).map(|w| w.all(item).collect()).unwrap_or_default()
    } else {
        parent.all(item).collect()
    }
}

/// A viewpoint as found in the archive, before its files are copied.
struct FoundViewpoint {
    guid: String,
    viewpoint: Option<String>,
    snapshot: Option<String>,
    index: Option<i32>,
}

/// An internal document a BCF 2.1 topic points to by path.
struct LegacyDocument {
    reference: String,
    path: String,
}

struct Parsed {
    issue: Issue,
    viewpoints: Vec<FoundViewpoint>,
    legacy_documents: Vec<LegacyDocument>,
}

/// Resolve a path relative to a topic folder inside the archive (`../Documents/a.pdf`), never above its root.
fn archive_path(folder: &str, rel: &str) -> Option<String> {
    let mut parts: Vec<&str> = vec![folder];
    for p in rel.split(['/', '\\']) {
        match p {
            "" | "." => {}
            ".." => {
                parts.pop()?;
            }
            p => parts.push(p),
        }
    }
    (!parts.is_empty()).then(|| parts.join("/"))
}

fn parse_topic(markup: &Node, folder: &str, v3: bool, preset: &Preset) -> Result<Parsed, String> {
    let t = markup.child("Topic").ok_or("no Topic element")?;
    let guid = guid_attr(t).unwrap_or_else(|| folder.to_string());
    let first = |v: &[String], fallback: &str| v.first().cloned().unwrap_or_else(|| fallback.to_string());
    let topic_type = t.attr("TopicType").map(|v| fit_line(v, 80)).and_then(some).unwrap_or_else(|| first(&preset.bcf.topic_types, "Issue"));
    let topic_status = t.attr("TopicStatus").map(|v| fit_line(v, 80)).and_then(some).unwrap_or_else(|| first(&preset.bcf.topic_statuses, "Open"));
    let title = text(t, "Title", 500).ok_or("no title")?;
    let creation_date = date(t, "CreationDate").ok_or("no valid creation date")?;
    let creation_author = text(t, "CreationAuthor", 200).ok_or("no creation author")?;

    // BCF 2.1 repeats <Labels> once per label; 3.0 wraps <Label> elements in one <Labels>
    let label_nodes: Vec<&Node> = if v3 { items(t, "Labels", "Label", true) } else { t.all("Labels").collect() };
    let labels: Vec<String> = label_nodes.iter().filter_map(|n| some(fit_line(&n.text, 80))).take(50).collect();
    let reference_links: Vec<String> = items(t, "ReferenceLinks", "ReferenceLink", v3).iter().filter_map(|n| some(fit_line(&n.text, 500))).take(50).collect();
    let related_topics: Vec<String> = items(t, "RelatedTopics", "RelatedTopic", v3).iter().filter_map(|n| guid_attr(n)).filter(|g| *g != guid).take(100).collect();

    let mut document_references = Vec::new();
    let mut legacy_documents = Vec::new();
    for d in items(t, "DocumentReferences", "DocumentReference", v3).into_iter().take(200) {
        let rguid = guid_attr(d).unwrap_or_else(new_guid);
        let description = text(d, "Description", 1000);
        if v3 {
            let document_guid = d.text_of("DocumentGuid").map(|g| g.to_ascii_lowercase()).filter(|g| is_guid(g));
            let url = text(d, "Url", 2000);
            if document_guid.is_some() || url.is_some() {
                document_references.push(DocumentRef { guid: rguid, url, document_guid, description });
            }
        } else if let Some(r) = text(d, "ReferencedDocument", 2000) {
            let external = d.attr("isExternal").is_some_and(|v| v == "true" || v == "1");
            if external {
                document_references.push(DocumentRef { guid: rguid, url: Some(r), document_guid: None, description });
            } else {
                legacy_documents.push(LegacyDocument { reference: rguid.clone(), path: r });
                document_references.push(DocumentRef { guid: rguid, url: None, document_guid: None, description });
            }
        }
    }

    let comment_nodes = if v3 { items(t, "Comments", "Comment", true) } else { markup.all("Comment").collect() };
    let mut comments = Vec::new();
    for c in comment_nodes.into_iter().take(MAX_COMMENTS) {
        let (Some(date), Some(author)) = (date(c, "Date"), text(c, "Author", 200)) else { continue };
        let body = c.text_of("Comment").map(|s| fit(&s, 20_000)).unwrap_or_default();
        comments.push(IssueComment {
            guid: guid_attr(c).unwrap_or_else(new_guid),
            date,
            author,
            text: body,
            viewpoint: c.child("Viewpoint").and_then(guid_attr),
            modified_date: date_of(c, "ModifiedDate"),
            modified_author: text(c, "ModifiedAuthor", 200),
        });
    }

    let vp_nodes = if v3 { items(t, "Viewpoints", "ViewPoint", true) } else { markup.all("Viewpoints").collect() };
    let mut viewpoints: Vec<FoundViewpoint> = Vec::new();
    for v in vp_nodes.into_iter().take(MAX_VIEWPOINTS) {
        let Some(vg) = guid_attr(v) else { continue };
        if viewpoints.iter().any(|x| x.guid == vg) {
            continue;
        }
        let index = v.text_of("Index").and_then(|i| i.parse().ok());
        viewpoints.push(FoundViewpoint { guid: vg, viewpoint: plain_name(v, "Viewpoint"), snapshot: plain_name(v, "Snapshot"), index });
    }

    let header_files = markup
        .child("Header")
        .map(|h| {
            let files: Vec<&Node> = match h.child("Files") {
                Some(f) => f.all("File").collect(),
                None => h.all("File").collect(),
            };
            files
                .into_iter()
                .take(100)
                .map(|f| HeaderFile {
                    filename: text(f, "Filename", 500),
                    date: date(f, "Date"),
                    reference: text(f, "Reference", 2000),
                    ifc_project: f.attr("IfcProject").filter(|g| is_ifc_guid(g)).map(String::from),
                    ifc_spatial_structure_element: f.attr("IfcSpatialStructureElement").filter(|g| is_ifc_guid(g)).map(String::from),
                    is_external: !f.attr("IsExternal").is_some_and(|v| v == "false" || v == "0"),
                })
                .collect()
        })
        .unwrap_or_default();

    let issue = Issue {
        guid,
        server_assigned_id: t.attr("ServerAssignedId").map(|v| fit_line(v, 120)).and_then(some),
        topic_type,
        topic_status,
        title,
        priority: text(t, "Priority", 80),
        labels,
        creation_date,
        creation_author,
        modified_date: date(t, "ModifiedDate"),
        modified_author: text(t, "ModifiedAuthor", 200),
        due_date: date(t, "DueDate"),
        assigned_to: text(t, "AssignedTo", 200),
        stage: text(t, "Stage", 80),
        description: t.text_of("Description").map(|s| fit(&s, 20_000)).and_then(some),
        reference_links,
        document_references,
        related_topics,
        comments,
        viewpoints: Vec::new(),
        header_files,
    };
    Ok(Parsed { issue, viewpoints, legacy_documents })
}

fn date_of(n: &Node, name: &str) -> Option<String> {
    date(n, name)
}

/// When an issue or comment last changed, for comparing two copies (seconds, time zone ignored).
fn stamp(modified: &Option<String>, created: &str) -> String {
    modified.as_deref().unwrap_or(created).chars().take(19).collect()
}

/// Copy a viewpoint's files into the issue folder under names made from its GUID.
fn copy_viewpoint(ar: &mut Archive, folder: &str, v: &FoundViewpoint, dir: &Path, report: &mut ImportReport) -> AppResult<ViewpointRef> {
    let mut out = ViewpointRef { guid: v.guid.clone(), viewpoint: None, snapshot: None, index: v.index };
    if let Some(name) = &v.viewpoint {
        if let Some(bytes) = ar.read(&format!("{folder}/{name}"), MAX_XML)? {
            match xml::parse(&bytes) {
                Ok(root) if root.name == "VisualizationInfo" => {
                    let stored = format!("{}.bcfv", v.guid);
                    safe::write_atomic(&dir.join(&stored), &bytes)?;
                    out.viewpoint = Some(stored);
                }
                _ => report.skip(format!("{folder}/{name}: not a BCF viewpoint")),
            }
        }
    }
    if let Some(name) = &v.snapshot {
        if let Some(bytes) = ar.read(&format!("{folder}/{name}"), MAX_SNAPSHOT)? {
            match image_info(&bytes) {
                Some((ext, _, _)) => {
                    let stored = format!("{}.{ext}", v.guid);
                    safe::write_atomic(&dir.join(&stored), &bytes)?;
                    out.snapshot = Some(stored);
                }
                None => report.skip(format!("{folder}/{name}: not a PNG or JPEG snapshot")),
            }
        }
    }
    Ok(out)
}

fn store_document(ar: &mut Archive, name: &str, meta: &Path, guid: &str) -> AppResult<bool> {
    match ar.read(name, MAX_ENTRY)? {
        Some(bytes) => {
            let path = meta.join("documents").join(guid);
            if !path.exists() {
                safe::write_atomic(&path, &bytes)?;
            }
            Ok(true)
        }
        None => Ok(false),
    }
}

/// Bring a BCF 2.1 or 3.0 file into a project's issues. Topics are matched by GUID: a newer copy of a
/// topic replaces its fields, comments and viewpoints are added (a newer copy of a comment replaces it).
pub fn import(meta: &Path, src: &Path, preset: &Preset, issues: &mut Vec<Issue>, documents: &mut Vec<StoredDocument>) -> AppResult<ImportReport> {
    let mut ar = Archive::open(src)?;
    let version = match ar.read("bcf.version", 64 * 1024)? {
        Some(b) => xml::parse(&b)?.attr("VersionId").unwrap_or_default().trim().to_string(),
        None => String::new(),
    };
    let v3 = match version.as_str() {
        "3.0" => true,
        "2.1" | "2.0" => false,
        _ => return Err(AppError::new("bcf_version", if version.is_empty() { "no bcf.version".into() } else { version })),
    };
    let mut report = ImportReport { version: version.clone(), ..Default::default() };

    // Documents of BCF 3.0 (documents.xml + Documents/<guid>)
    if v3 {
        if let Some(b) = ar.read("documents.xml", MAX_XML)? {
            let info = xml::parse(&b)?;
            let list: Vec<&Node> = info.child("Documents").map(|d| d.all("Document").collect()).unwrap_or_default();
            for d in list.into_iter().take(MAX_DOCUMENTS) {
                let (Some(g), Some(filename)) = (guid_attr(d), text(d, "Filename", 255)) else { continue };
                if documents.iter().any(|x| x.guid == g) || documents.len() >= MAX_DOCUMENTS {
                    continue;
                }
                if store_document(&mut ar, &format!("documents/{g}"), meta, &g)? {
                    documents.push(StoredDocument { guid: g, filename: safe::safe_file_name(&filename), description: text(d, "Description", 1000) });
                    report.documents += 1;
                }
            }
        }
    }

    let mut folders: Vec<String> =
        ar.index.keys().filter_map(|k| k.strip_suffix("/markup.bcf")).filter(|f| !f.contains('/') && is_guid(f)).map(String::from).collect();
    folders.sort();
    for folder in folders {
        let Some(bytes) = ar.read(&format!("{folder}/markup.bcf"), MAX_XML)? else { continue };
        let parsed = match xml::parse(&bytes).map_err(|e| e.detail).and_then(|root| parse_topic(&root, &folder, v3, preset)) {
            Ok(p) => p,
            Err(why) => {
                report.skip(format!("{folder}: {why}"));
                continue;
            }
        };
        let Parsed { mut issue, mut viewpoints, legacy_documents } = parsed;
        // BCF 2.0 files may name no viewpoint and rely on the default file names
        if !v3 && viewpoints.is_empty() && ar.has(&format!("{folder}/viewpoint.bcfv")) {
            let snapshot = ar.has(&format!("{folder}/snapshot.png")).then(|| "snapshot.png".to_string());
            viewpoints.push(FoundViewpoint { guid: new_guid(), viewpoint: Some("viewpoint.bcfv".into()), snapshot, index: None });
        }
        // Internal documents of BCF 2.1 are found by path and stored like those of BCF 3.0
        for ld in legacy_documents {
            let found = archive_path(&folder, &ld.path).filter(|p| ar.has(p));
            let Some(path) = found else {
                report.skip(format!("{folder}: document {} not in the file", ld.path));
                issue.document_references.retain(|r| r.guid != ld.reference);
                continue;
            };
            if documents.len() >= MAX_DOCUMENTS {
                issue.document_references.retain(|r| r.guid != ld.reference);
                continue;
            }
            let g = new_guid();
            if store_document(&mut ar, &path, meta, &g)? {
                let filename = safe::safe_file_name(path.rsplit('/').next().unwrap_or("document"));
                documents.push(StoredDocument { guid: g.clone(), filename, description: None });
                report.documents += 1;
                if let Some(r) = issue.document_references.iter_mut().find(|r| r.guid == ld.reference) {
                    r.document_guid = Some(g);
                }
            }
        }

        let pos = issues.iter().position(|i| i.guid == issue.guid);
        if pos.is_none() && issues.len() >= MAX_ISSUES {
            report.skip(format!("{folder}: the project already has {MAX_ISSUES} issues"));
            continue;
        }
        let dir = meta.join("issues").join(&issue.guid);
        fs::create_dir_all(&dir)?;
        let known: BTreeSet<String> = pos.map(|p| issues[p].viewpoints.iter().map(|v| v.guid.clone()).collect()).unwrap_or_default();
        let mut new_vps = Vec::new();
        for v in viewpoints.iter().filter(|v| !known.contains(&v.guid)) {
            new_vps.push(copy_viewpoint(&mut ar, &folder, v, &dir, &mut report)?);
        }
        report.viewpoints += new_vps.len();

        match pos {
            None => {
                report.comments += issue.comments.len();
                issue.viewpoints = new_vps;
                issues.push(issue);
                report.added += 1;
            }
            Some(p) => {
                let target = &mut issues[p];
                let newer = stamp(&issue.modified_date, &issue.creation_date) > stamp(&target.modified_date, &target.creation_date);
                let incoming_comments = std::mem::take(&mut issue.comments);
                let mut changed = !new_vps.is_empty();
                if newer {
                    issue.comments = std::mem::take(&mut target.comments);
                    issue.viewpoints = std::mem::take(&mut target.viewpoints);
                    *target = issue;
                    changed = true;
                }
                for c in incoming_comments {
                    match target.comments.iter().position(|x| x.guid == c.guid) {
                        Some(i) => {
                            let x = &mut target.comments[i];
                            if stamp(&c.modified_date, &c.date) > stamp(&x.modified_date, &x.date) {
                                *x = c;
                                changed = true;
                            }
                        }
                        None if target.comments.len() < MAX_COMMENTS => {
                            target.comments.push(c);
                            report.comments += 1;
                            changed = true;
                        }
                        None => {}
                    }
                }
                target.viewpoints.extend(new_vps);
                if changed {
                    report.updated += 1;
                } else {
                    report.unchanged += 1;
                }
            }
        }
    }
    Ok(report)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cde::model::{State, SCHEMA};
    use crate::cde::presets;

    fn project() -> Project {
        Project {
            schema: SCHEMA,
            id: "6a4d4b0e-3e0c-4d6e-9b52-6f7d1b8f0a11".into(),
            code: "TR092".into(),
            name: "Kralupy & Neratovice".into(),
            description: String::new(),
            created_at: "2026-12-01T08:00:00Z".into(),
            created_by: "Tester".into(),
            preset: presets::builtin().into_iter().find(|p| p.id == "cz-rail").unwrap(),
        }
    }

    fn issue(guid: &str) -> Issue {
        Issue {
            guid: guid.into(),
            server_assigned_id: None,
            topic_type: "Chyba".into(),
            topic_status: "Otevřená".into(),
            title: "Průjezdný průřez <km 12,4> & most".into(),
            priority: Some("Vysoká".into()),
            labels: vec!["Trať".into()],
            creation_date: "2026-12-01T08:00:00Z".into(),
            creation_author: "Tester".into(),
            modified_date: None,
            modified_author: None,
            due_date: Some("2027-01-15".into()),
            assigned_to: Some("Projektant".into()),
            stage: None,
            description: Some("Line one\nline two".into()),
            reference_links: vec!["https://example.org/a?b=1&c=2".into()],
            document_references: vec![DocumentRef { guid: "11111111-2222-4333-8444-555555555555".into(), url: Some("https://example.org/doc".into()), document_guid: None, description: None }],
            related_topics: vec![],
            comments: vec![IssueComment {
                guid: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee".into(),
                date: "2026-12-02T09:00:00Z".into(),
                author: "Reviewer".into(),
                text: "Zkontrolovat.".into(),
                viewpoint: None,
                modified_date: None,
                modified_author: None,
            }],
            viewpoints: vec![],
            header_files: vec![],
        }
    }

    #[test]
    fn export_then_import_round_trips() {
        let t = tempfile::tempdir().unwrap();
        let meta = t.path().join("a");
        fs::create_dir_all(&meta).unwrap();
        let p = project();
        let is = issue("0f8fad5b-d9cb-469f-a165-70867728950e");
        let dest = t.path().join("out.bcf");
        let r = export(&meta, &p, &[&is], &[], &dest).unwrap();
        assert_eq!(r.topics, 1);

        let meta2 = t.path().join("b");
        fs::create_dir_all(&meta2).unwrap();
        let (mut issues, mut docs) = (Vec::new(), Vec::new());
        let rep = import(&meta2, &dest, &p.preset, &mut issues, &mut docs).unwrap();
        assert_eq!((rep.version.as_str(), rep.added, rep.comments), ("3.0", 1, 1));
        let mut back = issues[0].clone();
        assert_eq!(back.due_date.as_deref(), Some("2027-01-15T12:00:00Z"));
        back.due_date = is.due_date.clone();
        assert_eq!(back, is);

        // Importing the same file again changes nothing
        let rep = import(&meta2, &dest, &p.preset, &mut issues, &mut docs).unwrap();
        assert_eq!((rep.added, rep.updated, rep.unchanged), (0, 0, 1));
        let _ = State::Wip;
    }

    /// Writes a full sample to COYPU_BCF_SAMPLE_OUT (a .bcf path) for checking against the XSDs.
    #[test]
    fn writes_sample_if_configured() {
        let Ok(out) = std::env::var("COYPU_BCF_SAMPLE_OUT") else { return };
        let t = tempfile::tempdir().unwrap();
        let meta = t.path();
        let mut is = issue("0f8fad5b-d9cb-469f-a165-70867728950e");
        let doc = StoredDocument { guid: "9b2c4f7e-1d3a-4c5b-8e6f-0a1b2c3d4e5f".into(), filename: "zprava.pdf".into(), description: Some("Technická zpráva".into()) };
        fs::create_dir_all(meta.join("documents")).unwrap();
        fs::write(meta.join("documents").join(&doc.guid), b"%PDF-1.4").unwrap();
        is.document_references.push(DocumentRef { guid: "22222222-3333-4444-8555-666666666666".into(), url: None, document_guid: Some(doc.guid.clone()), description: Some("Zpráva".into()) });
        is.related_topics.push("7c9e6679-7425-40de-944b-e07fc1f90ae7".into());
        is.server_assigned_id = Some("SŽ-12".into());
        is.modified_date = Some("2026-12-03T10:00:00Z".into());
        is.modified_author = Some("Tester".into());
        is.stage = Some("DUSP".into());
        is.header_files.push(HeaderFile { filename: Some("trat.ifc".into()), date: Some("2026-11-30T12:00:00Z".into()), reference: None, ifc_project: Some("0M6o7Znnv7hxsbWgeu7oQq".into()), ifc_spatial_structure_element: None, is_external: true });
        let vp = "12345678-1234-4234-8234-123456789abc";
        let dir = meta.join("issues").join(&is.guid);
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join(format!("{vp}.png")), [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]).unwrap();
        is.viewpoints.push(ViewpointRef { guid: vp.into(), viewpoint: None, snapshot: Some(format!("{vp}.png")), index: Some(0) });
        is.comments[0].viewpoint = Some(vp.into());
        is.comments[0].modified_date = Some("2026-12-04T10:00:00Z".into());
        is.comments[0].modified_author = Some("Reviewer".into());
        let mut other = issue("7c9e6679-7425-40de-944b-e07fc1f90ae7");
        other.comments.clear();
        other.document_references.clear();
        other.reference_links.clear();
        other.labels.clear();
        other.priority = None;
        other.due_date = None;
        other.description = None;
        export(meta, &project(), &[&is, &other], &[doc], Path::new(&out)).unwrap();
    }

    #[test]
    fn markup_is_escaped_and_ordered() {
        let m = markup(&issue("0f8fad5b-d9cb-469f-a165-70867728950e"), &[], &BTreeSet::new());
        assert!(m.contains("&lt;km 12,4&gt; &amp; most"));
        let order = ["<ReferenceLinks>", "<Title>", "<Priority>", "<Labels>", "<CreationDate>", "<CreationAuthor>", "<DueDate>", "<AssignedTo>", "<Description>", "<DocumentReferences>", "<Comments>"];
        let pos: Vec<usize> = order.iter().map(|o| m.find(o).unwrap_or_else(|| panic!("{o} missing"))).collect();
        assert!(pos.windows(2).all(|w| w[0] < w[1]), "{m}");
    }

    fn zip_with(path: &Path, entries: &[(&str, &[u8])]) {
        let mut z = zip::ZipWriter::new(fs::File::create(path).unwrap());
        for (n, b) in entries {
            z.start_file(*n, SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated)).unwrap();
            z.write_all(b).unwrap();
        }
        z.finish().unwrap();
    }

    #[test]
    fn imports_bcf_2_1() {
        let t = tempfile::tempdir().unwrap();
        let src = t.path().join("old.bcfzip");
        let markup = br#"<?xml version="1.0" encoding="UTF-8"?>
<Markup>
  <Header><File IfcProject="0M6o7Znnv7hxsbWgeu7oQq" isExternal="true"><Filename>model.ifc</Filename></File></Header>
  <Topic Guid="3FFB4F35-E1E6-4B46-9C4A-3B7C9F3F1B11" TopicType="Clash">
    <ReferenceLink>https://example.org</ReferenceLink>
    <Title>Clash at bridge</Title>
    <Labels>Structure</Labels>
    <Labels>Track</Labels>
    <CreationDate>2020-05-01T10:00:00+02:00</CreationDate>
    <CreationAuthor>someone</CreationAuthor>
    <DocumentReference isExternal="false"><ReferencedDocument>../Documents/note.txt</ReferencedDocument></DocumentReference>
  </Topic>
  <Comment Guid="AAAAAAAA-BBBB-4CCC-8DDD-EEEEEEEEEEEE"><Date>2020-05-02T10:00:00Z</Date><Author>b</Author><Comment>See view</Comment><Viewpoint Guid="12345678-1234-4234-8234-123456789abc"/></Comment>
  <Viewpoints Guid="12345678-1234-4234-8234-123456789abc"><Viewpoint>viewpoint.bcfv</Viewpoint><Snapshot>snapshot.png</Snapshot></Viewpoints>
</Markup>"#;
        let png: &[u8] = &[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, b'I', b'H', b'D', b'R', 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0];
        zip_with(
            &src,
            &[
                ("bcf.version", br#"<?xml version="1.0"?><Version VersionId="2.1"><DetailedVersion>2.1</DetailedVersion></Version>"#),
                ("3ffb4f35-e1e6-4b46-9c4a-3b7c9f3f1b11/markup.bcf", markup),
                ("3ffb4f35-e1e6-4b46-9c4a-3b7c9f3f1b11/viewpoint.bcfv", br#"<?xml version="1.0"?><VisualizationInfo Guid="12345678-1234-4234-8234-123456789abc"/>"#),
                ("3ffb4f35-e1e6-4b46-9c4a-3b7c9f3f1b11/snapshot.png", png),
                ("Documents/note.txt", b"hello"),
            ],
        );
        let meta = t.path().join("m");
        fs::create_dir_all(&meta).unwrap();
        let p = project();
        let (mut issues, mut docs) = (Vec::new(), Vec::new());
        let rep = import(&meta, &src, &p.preset, &mut issues, &mut docs).unwrap();
        assert_eq!((rep.added, rep.viewpoints, rep.documents, rep.comments), (1, 1, 1, 1), "{:?}", rep.skipped);
        let is = &issues[0];
        assert_eq!(is.guid, "3ffb4f35-e1e6-4b46-9c4a-3b7c9f3f1b11");
        assert_eq!(is.topic_type, "Clash");
        assert_eq!(is.topic_status, p.preset.bcf.topic_statuses[0]);
        assert_eq!(is.labels, vec!["Structure", "Track"]);
        assert_eq!(is.comments[0].guid, "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");
        assert_eq!(is.header_files[0].ifc_project.as_deref(), Some("0M6o7Znnv7hxsbWgeu7oQq"));
        let vp = &is.viewpoints[0];
        assert_eq!(vp.snapshot.as_deref(), Some("12345678-1234-4234-8234-123456789abc.png"));
        assert!(meta.join("issues").join(&is.guid).join(vp.viewpoint.as_ref().unwrap()).is_file());
        assert_eq!(fs::read(meta.join("documents").join(&docs[0].guid)).unwrap(), b"hello");
        assert_eq!(is.document_references[0].document_guid.as_deref(), Some(docs[0].guid.as_str()));
    }

    #[test]
    fn hostile_archives_are_refused() {
        let t = tempfile::tempdir().unwrap();
        let meta = t.path().join("m");
        fs::create_dir_all(&meta).unwrap();
        let p = project();
        let run = |entries: &[(&str, &[u8])]| {
            let src = t.path().join("x.bcf");
            zip_with(&src, entries);
            let (mut issues, mut docs) = (Vec::new(), Vec::new());
            import(&meta, &src, &p.preset, &mut issues, &mut docs).map(|r| (r, issues))
        };
        let v3: &[u8] = br#"<Version VersionId="3.0"/>"#;
        assert_eq!(run(&[("bcf.version", v3), ("../evil.txt", b"x")]).unwrap_err().code, "unsafe_archive");
        assert_eq!(run(&[("bcf.version", br#"<Version VersionId="9.9"/>"#)]).unwrap_err().code, "bcf_version");
        // An entity expansion in a markup file skips that topic, nothing else
        let bomb: &[u8] = br#"<?xml version="1.0"?><!DOCTYPE m [<!ENTITY a "aaaaaaaaaa">]><Markup><Topic Guid="0f8fad5b-d9cb-469f-a165-70867728950e" TopicType="a" TopicStatus="b"><Title>&a;</Title></Topic></Markup>"#;
        let (r, issues) = run(&[("bcf.version", v3), ("0f8fad5b-d9cb-469f-a165-70867728950e/markup.bcf", bomb)]).unwrap();
        assert!(issues.is_empty());
        assert_eq!(r.skipped.len(), 1);
        // Viewpoint names that point elsewhere are ignored
        let sneaky: &[u8] = br#"<Markup><Topic Guid="0f8fad5b-d9cb-469f-a165-70867728950e" TopicType="a" TopicStatus="b"><Title>t</Title><CreationDate>2026-01-01T00:00:00Z</CreationDate><CreationAuthor>x</CreationAuthor><Viewpoints><ViewPoint Guid="12345678-1234-4234-8234-123456789abc"><Snapshot>../../secret.png</Snapshot></ViewPoint></Viewpoints></Topic></Markup>"#;
        let (_, issues) = run(&[("bcf.version", v3), ("0f8fad5b-d9cb-469f-a165-70867728950e/markup.bcf", sneaky)]).unwrap();
        assert_eq!(issues[0].viewpoints[0].snapshot, None);
        // A highly compressed entry
        let big = vec![b'a'; 3 * 1024 * 1024];
        assert_eq!(run(&[("bcf.version", v3), ("big.txt", &big)]).unwrap_err().code, "unsafe_archive");
    }

    #[test]
    fn relative_archive_paths_stay_inside() {
        assert_eq!(archive_path("abc", "../Documents/x.pdf").as_deref(), Some("Documents/x.pdf"));
        assert_eq!(archive_path("abc", "../../x.pdf"), None);
        assert_eq!(archive_path("abc", "sub/./x.pdf").as_deref(), Some("abc/sub/x.pdf"));
    }
}
