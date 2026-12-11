//! Data kept by the CDE: presets (conventions a team agrees on), projects, deliverables and issues.
//!
//! Everything is plain JSON in the project folder (`.coypu-cde/`), so a project can be copied, archived or
//! put under version control together with its files.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Version of the JSON files this launcher writes. Readers refuse newer files rather than lose data.
pub const SCHEMA: u32 = 1;

/// Text that is either plain or given per language (`en`, `cs`, `de`).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(untagged)]
pub enum Text {
    Plain(String),
    Localized(BTreeMap<String, String>),
}

impl Default for Text {
    fn default() -> Self {
        Text::Plain(String::new())
    }
}

impl Text {
    /// The English text, or any text there is.
    pub fn any(&self) -> String {
        match self {
            Text::Plain(s) => s.clone(),
            Text::Localized(m) => m.get("en").or_else(|| m.values().next()).cloned().unwrap_or_default(),
        }
    }

    /// The text in `lang`, else English, else any.
    pub fn get(&self, lang: &str) -> String {
        match self {
            Text::Plain(s) => s.clone(),
            Text::Localized(m) => m.get(lang).cloned().unwrap_or_else(|| self.any()),
        }
    }

    pub fn strings(&self) -> Vec<&String> {
        match self {
            Text::Plain(s) => vec![s],
            Text::Localized(m) => m.values().collect(),
        }
    }
}

/// The four states of an information container in the common data environment (ISO 19650-1).
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord, Hash)]
#[serde(rename_all = "lowercase")]
pub enum State {
    Wip,
    Shared,
    Published,
    Archived,
}

impl State {
    pub fn as_str(self) -> &'static str {
        match self {
            State::Wip => "wip",
            State::Shared => "shared",
            State::Published => "published",
            State::Archived => "archived",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Code {
    pub code: String,
    #[serde(default)]
    pub label: Text,
}

/// A status ("suitability") code and the container state it belongs to.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Suitability {
    pub code: String,
    #[serde(default)]
    pub label: Text,
    pub state: State,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum FieldKind {
    /// One of `values`
    List,
    /// Matches `pattern`: `#` a digit, `A` a capital letter, `*` a letter or digit, anything else itself
    Pattern,
    /// Letters, digits and `_`, between `minLen` and `maxLen` characters
    #[default]
    Free,
}

/// One field of the information container ID, e.g. "originator" or "type".
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct NamingField {
    pub key: String,
    pub label: Text,
    #[serde(default)]
    pub kind: FieldKind,
    #[serde(default)]
    pub values: Vec<Code>,
    #[serde(default)]
    pub pattern: String,
    #[serde(default = "one")]
    pub min_len: u8,
    #[serde(default = "twelve")]
    pub max_len: u8,
    #[serde(default)]
    pub optional: bool,
    /// Pre-filled value; `{project}` stands for the project code
    #[serde(default)]
    pub default: String,
    #[serde(default)]
    pub help: Text,
}

fn one() -> u8 {
    1
}

fn twelve() -> u8 {
    12
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Naming {
    pub delimiter: String,
    pub fields: Vec<NamingField>,
}

/// Revision code patterns per state, in the pattern syntax of [`FieldKind::Pattern`].
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Revisions {
    pub wip: String,
    pub shared: String,
    pub published: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct StateFolders {
    pub wip: String,
    pub shared: String,
    pub published: String,
    pub archived: String,
}

impl StateFolders {
    pub fn of(&self, s: State) -> &str {
        match s {
            State::Wip => &self.wip,
            State::Shared => &self.shared,
            State::Published => &self.published,
            State::Archived => &self.archived,
        }
    }
}

/// A deliverable a preset suggests for a new project (a line of a template delivery plan).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DeliverableTemplate {
    pub title: Text,
    #[serde(default)]
    pub fields: BTreeMap<String, String>,
    #[serde(default)]
    pub milestone: String,
}

/// Values offered for BCF topics; written to `extensions.xml` on export.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct BcfLists {
    pub topic_types: Vec<String>,
    pub topic_statuses: Vec<String>,
    #[serde(default)]
    pub priorities: Vec<String>,
    #[serde(default)]
    pub labels: Vec<String>,
    #[serde(default)]
    pub stages: Vec<String>,
}

/// Conventions a team agrees on before work starts: container naming, status and revision codes,
/// folders, a template delivery plan and the values used for issues.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Preset {
    pub schema: u32,
    pub id: String,
    pub name: Text,
    #[serde(default)]
    pub description: Text,
    /// What the preset is based on, e.g. a standard or a client's requirements
    #[serde(default)]
    pub basis: Text,
    pub naming: Naming,
    pub suitability: Vec<Suitability>,
    pub revisions: Revisions,
    pub state_folders: StateFolders,
    #[serde(default)]
    pub folders: Vec<String>,
    #[serde(default)]
    pub deliverables: Vec<DeliverableTemplate>,
    pub bcf: BcfLists,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Project {
    pub schema: u32,
    pub id: String,
    pub code: String,
    pub name: String,
    #[serde(default)]
    pub description: String,
    pub created_at: String,
    #[serde(default)]
    pub created_by: String,
    /// The project's own copy of its conventions: later changes to the preset do not touch it
    pub preset: Preset,
}

/// One step of a deliverable through the CDE, with the checksum of the file as it was shared or published.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Transition {
    pub at: String,
    pub by: String,
    pub from: State,
    pub to: State,
    pub revision: String,
    pub suitability: String,
    /// The copy in the state folder, relative to the project folder ('/' separated)
    #[serde(default)]
    pub file: String,
    #[serde(default)]
    pub sha256: String,
    #[serde(default)]
    pub note: String,
}

/// A deliverable of the delivery plan: an information container to produce, and where it stands.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Deliverable {
    pub id: String,
    pub fields: BTreeMap<String, String>,
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub milestone: String,
    /// Due date, `YYYY-MM-DD` or empty
    #[serde(default)]
    pub due: String,
    #[serde(default)]
    pub responsible: String,
    pub state: State,
    #[serde(default)]
    pub suitability: String,
    #[serde(default)]
    pub revision: String,
    #[serde(default)]
    pub done: bool,
    /// The working file, relative to the project folder
    #[serde(default)]
    pub file: Option<String>,
    #[serde(default)]
    pub history: Vec<Transition>,
    #[serde(default)]
    pub created_at: String,
    #[serde(default)]
    pub modified_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct IssueComment {
    pub guid: String,
    pub date: String,
    pub author: String,
    #[serde(default)]
    pub text: String,
    #[serde(default)]
    pub viewpoint: Option<String>,
    #[serde(default)]
    pub modified_date: Option<String>,
    #[serde(default)]
    pub modified_author: Option<String>,
}

/// A viewpoint brought in with a BCF file. The launcher has no 3D view: it keeps the files and shows
/// the snapshot.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ViewpointRef {
    pub guid: String,
    #[serde(default)]
    pub viewpoint: Option<String>,
    #[serde(default)]
    pub snapshot: Option<String>,
    #[serde(default)]
    pub index: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DocumentRef {
    pub guid: String,
    #[serde(default)]
    pub url: Option<String>,
    #[serde(default)]
    pub document_guid: Option<String>,
    #[serde(default)]
    pub description: Option<String>,
}

/// A model file named in a BCF header, kept so an export gives it back.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HeaderFile {
    #[serde(default)]
    pub filename: Option<String>,
    #[serde(default)]
    pub date: Option<String>,
    #[serde(default)]
    pub reference: Option<String>,
    #[serde(default)]
    pub ifc_project: Option<String>,
    #[serde(default)]
    pub ifc_spatial_structure_element: Option<String>,
    #[serde(default = "yes")]
    pub is_external: bool,
}

fn yes() -> bool {
    true
}

/// An issue, stored with the fields of a BCF 3.0 topic.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Issue {
    pub guid: String,
    #[serde(default)]
    pub server_assigned_id: Option<String>,
    pub topic_type: String,
    pub topic_status: String,
    pub title: String,
    #[serde(default)]
    pub priority: Option<String>,
    #[serde(default)]
    pub labels: Vec<String>,
    pub creation_date: String,
    pub creation_author: String,
    #[serde(default)]
    pub modified_date: Option<String>,
    #[serde(default)]
    pub modified_author: Option<String>,
    /// `YYYY-MM-DD` or a full date and time from an imported file
    #[serde(default)]
    pub due_date: Option<String>,
    #[serde(default)]
    pub assigned_to: Option<String>,
    #[serde(default)]
    pub stage: Option<String>,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub reference_links: Vec<String>,
    #[serde(default)]
    pub document_references: Vec<DocumentRef>,
    #[serde(default)]
    pub related_topics: Vec<String>,
    #[serde(default)]
    pub comments: Vec<IssueComment>,
    #[serde(default)]
    pub viewpoints: Vec<ViewpointRef>,
    #[serde(default)]
    pub header_files: Vec<HeaderFile>,
}

/// A document brought in with a BCF file (`documents.xml`), stored as `.coypu-cde/documents/<guid>`.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct StoredDocument {
    pub guid: String,
    pub filename: String,
    #[serde(default)]
    pub description: Option<String>,
}

/// Where a list of projects the launcher knows about lives: only paths and names, kept in the user profile.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct KnownProject {
    pub id: String,
    pub path: String,
    pub code: String,
    pub name: String,
    #[serde(default)]
    pub opened_at: String,
}
