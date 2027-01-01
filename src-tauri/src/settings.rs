//! User settings, the installation manifest and every folder the launcher uses.
//!
//! Nothing here is ever sent anywhere: the files live in the user's own profile folders.

use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::io::Write;
use std::path::{Path, PathBuf};

const APP_DIR: &str = "COYPU Launcher";

/// Version of the first-start notice (privacy and update checks) the user has acknowledged.
/// Bump it when that notice changes materially, so the user sees it again.
pub const CONSENT_VERSION: u32 = 1;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub language: String,
    pub workspace_dir: Option<PathBuf>,
    pub tools_dir: Option<PathBuf>,
    /// Ask GitHub for new releases when the launcher starts. Off until the user turns it on.
    pub auto_check_updates: bool,
    pub keep_previous_version: bool,
    /// `auto` follows the operating system, `reduced` or `off` override it
    pub motion: String,
    /// `auto` follows the operating system (light or dark); `light`, `paper`, `dark` or `contrast` override it
    pub theme: String,
    /// What can be done and what is selected: `blue`, `teal`, `violet` or `graphite`
    pub accent: String,
    /// Lines in drawings: `calm`, `colourful` or `mono`
    pub series: String,
    /// The name written into the history of projects. Empty until the user gives one.
    pub author_name: String,
    /// The first-start notice version the user acknowledged (0 = never)
    pub consent_version: u32,
    /// Completed guide steps: guide id → step ids
    pub guide_progress: BTreeMap<String, Vec<String>>,
    /// Source checkouts of tools that have no release yet: tool id → folder
    pub dev_checkouts: BTreeMap<String, PathBuf>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            language: String::new(),
            workspace_dir: None,
            tools_dir: None,
            auto_check_updates: false,
            keep_previous_version: true,
            motion: "auto".into(),
            theme: "auto".into(),
            accent: "blue".into(),
            series: "calm".into(),
            author_name: String::new(),
            consent_version: 0,
            guide_progress: BTreeMap::new(),
            dev_checkouts: BTreeMap::new(),
        }
    }
}

impl Settings {
    pub fn sanitize(mut self) -> Self {
        if !matches!(self.language.as_str(), "cs" | "en" | "de" | "") {
            self.language = String::new();
        }
        if !matches!(self.motion.as_str(), "auto" | "reduced" | "off") {
            self.motion = "auto".into();
        }
        if !matches!(self.theme.as_str(), "auto" | "light" | "paper" | "dark" | "contrast") {
            self.theme = "auto".into();
        }
        if !matches!(self.accent.as_str(), "blue" | "teal" | "violet" | "graphite") {
            self.accent = "blue".into();
        }
        if !matches!(self.series.as_str(), "calm" | "colourful" | "mono") {
            self.series = "calm".into();
        }
        self.author_name = self.author_name.chars().filter(|c| !c.is_control()).take(100).collect::<String>().trim().to_string();
        for p in [&mut self.workspace_dir, &mut self.tools_dir] {
            if p.as_ref().is_some_and(|d| !d.is_absolute()) {
                *p = None;
            }
        }
        self.dev_checkouts.retain(|k, v| crate::catalog::tool(k).is_some_and(|t| t.dev_launch.is_some()) && v.is_absolute());
        self.guide_progress.retain(|k, _| k.len() <= 64);
        for steps in self.guide_progress.values_mut() {
            steps.retain(|s| s.len() <= 64);
            steps.truncate(64);
        }
        self
    }
}

/// One installed version of a tool.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledVersion {
    pub version: String,
    pub path: PathBuf,
    pub installed_at: String,
    pub asset: String,
    pub sha256: String,
    /// The SHA-256 matched the digest GitHub publishes for that release asset
    pub verified: bool,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolInstall {
    pub active: Option<String>,
    pub versions: Vec<InstalledVersion>,
}

impl ToolInstall {
    pub fn active_version(&self) -> Option<&InstalledVersion> {
        let active = self.active.as_ref()?;
        self.versions.iter().find(|v| &v.version == active)
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    pub tools: BTreeMap<String, ToolInstall>,
}

/// All folders the launcher reads or writes.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Paths {
    pub config_dir: PathBuf,
    pub data_dir: PathBuf,
    pub workspace: PathBuf,
    pub tools: PathBuf,
    pub downloads: PathBuf,
    pub roaming: Option<PathBuf>,
    pub local: Option<PathBuf>,
}

impl Paths {
    pub fn resolve(settings: &Settings) -> AppResult<Self> {
        let config_dir = dirs::config_dir()
            .ok_or_else(|| AppError::new("io", "no configuration folder"))?
            .join(APP_DIR);
        let data_dir = dirs::data_local_dir()
            .ok_or_else(|| AppError::new("io", "no local data folder"))?
            .join(APP_DIR);
        let workspace = settings.workspace_dir.clone().unwrap_or_else(default_workspace);
        let tools = settings.tools_dir.clone().unwrap_or_else(|| data_dir.join("Tools"));
        Ok(Self {
            downloads: data_dir.join("Downloads"),
            config_dir,
            data_dir,
            workspace,
            tools,
            roaming: dirs::config_dir(),
            local: dirs::data_local_dir(),
        })
    }

    /// The launcher deletes files in the tools folder and in the download cache, so the workspace must not lie
    /// there, and the tools not in the cache.
    pub fn check_separate(&self) -> AppResult<()> {
        for (outer, inner) in [(&self.tools, &self.workspace), (&self.downloads, &self.workspace), (&self.downloads, &self.tools)] {
            if contains(outer, inner) {
                return Err(AppError::new("folders_overlap", inner.display().to_string()));
            }
        }
        Ok(())
    }

    pub fn settings_file(&self) -> PathBuf {
        self.config_dir.join("settings.json")
    }

    /// Projects that were opened, newest first
    pub fn projects_file(&self) -> PathBuf {
        self.config_dir.join("projects.json")
    }

    pub fn manifest_file(&self) -> PathBuf {
        self.data_dir.join("installed.json")
    }

    pub fn release_cache_file(&self) -> PathBuf {
        self.data_dir.join("releases.json")
    }
}

/// A project that was opened on this computer. Only these can be used by the interface.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentProject {
    pub path: PathBuf,
    pub name: String,
    pub opened_at: String,
}

pub const MAX_RECENT_PROJECTS: usize = 30;

/// Put a project at the top of the list.
pub fn remember_project(list: &mut Vec<RecentProject>, project: RecentProject) {
    list.retain(|p| p.path != project.path);
    list.insert(0, project);
    list.truncate(MAX_RECENT_PROJECTS);
}

pub fn default_workspace() -> PathBuf {
    dirs::document_dir()
        .or_else(dirs::home_dir)
        .unwrap_or_else(std::env::temp_dir)
        .join("COYPU")
}

pub fn load_settings() -> Settings {
    let Ok(paths) = Paths::resolve(&Settings::default()) else {
        return Settings::default();
    };
    read_json::<Settings>(&paths.settings_file()).map(Settings::sanitize).unwrap_or_default()
}

pub fn read_json<T: for<'de> Deserialize<'de>>(path: &Path) -> Option<T> {
    let bytes = std::fs::read(path).ok()?;
    serde_json::from_slice(&bytes).ok()
}

/// Whether `inner` is `outer` or lies in it. Follows links as far as the path exists; on Windows the case of
/// letters makes no difference.
pub fn contains(outer: &Path, inner: &Path) -> bool {
    let real = |p: &Path| {
        let found = p.ancestors().find_map(|a| Some(std::fs::canonicalize(a).ok()?.join(p.strip_prefix(a).ok()?)));
        let path = found.unwrap_or_else(|| p.to_path_buf());
        if cfg!(windows) { PathBuf::from(path.to_string_lossy().to_lowercase()) } else { path }
    };
    real(inner).starts_with(real(outer))
}

/// Write JSON through a temporary file and a rename, so a crash never leaves a half-written file.
pub fn write_json_atomic<T: Serialize>(path: &Path, value: &T) -> AppResult<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("json.tmp");
    let mut file = std::fs::File::create(&tmp)?;
    file.write_all(&serde_json::to_vec_pretty(value)?)?;
    // On the disk before the rename: otherwise a power cut can leave the new name with an empty file
    file.sync_all()?;
    drop(file);
    std::fs::rename(&tmp, path)?;
    Ok(())
}

/// Replace `{workspace}` in a catalogue template.
pub fn expand(template: &str, paths: &Paths) -> String {
    template.replace("{workspace}", &paths.workspace.to_string_lossy())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitize_rejects_unknown_values_and_relative_folders() {
        let s = Settings {
            language: "xx".into(),
            motion: "fast".into(),
            theme: "blue".into(),
            accent: "orange".into(),
            series: "red".into(),
            author_name: " A.\nN. ".into(),
            workspace_dir: Some(PathBuf::from("relative/folder")),
            ..Settings::default()
        }
        .sanitize();
        assert_eq!(s.language, "");
        assert_eq!(s.motion, "auto");
        assert_eq!(s.theme, "auto");
        assert_eq!((s.accent.as_str(), s.series.as_str()), ("blue", "calm"));
        assert_eq!(s.author_name, "A.N.");
        assert!(s.workspace_dir.is_none());
    }

    #[test]
    fn a_project_is_listed_once_and_newest_first() {
        let p = |n: usize| RecentProject { path: PathBuf::from(format!("/p/{n}")), name: n.to_string(), opened_at: String::new() };
        let mut list = Vec::new();
        for n in 0..40 {
            remember_project(&mut list, p(n));
        }
        remember_project(&mut list, p(20));
        assert_eq!((list.len(), list[0].name.as_str(), list[1].name.as_str()), (MAX_RECENT_PROJECTS, "20", "39"));
    }

    #[test]
    fn settings_round_trip_with_defaults_for_missing_keys() {
        let s: Settings = serde_json::from_str(r#"{"language":"de"}"#).unwrap();
        assert_eq!(s.language, "de");
        assert!(!s.auto_check_updates, "update checks must stay off until the user enables them");
        assert!(s.keep_previous_version);
        assert_eq!(s.consent_version, 0);
        // Settings of a version without accents and chart colours: the look stays as it was
        let s = serde_json::from_str::<Settings>(r#"{"theme":"dark"}"#).unwrap().sanitize();
        assert_eq!((s.theme.as_str(), s.accent.as_str(), s.series.as_str()), ("dark", "blue", "calm"));
    }

    #[test]
    fn every_look_of_the_manual_can_be_saved() {
        for theme in ["auto", "light", "paper", "dark", "contrast"] {
            for accent in ["blue", "teal", "violet", "graphite"] {
                for series in ["calm", "colourful", "mono"] {
                    let s = Settings { theme: theme.into(), accent: accent.into(), series: series.into(), ..Settings::default() }.sanitize();
                    assert_eq!((s.theme.as_str(), s.accent.as_str(), s.series.as_str()), (theme, accent, series));
                }
            }
        }
    }

    #[test]
    fn the_workspace_never_lies_where_the_launcher_deletes() {
        let t = tempfile::tempdir().unwrap();
        let docs = t.path().join("Documents");
        std::fs::create_dir_all(docs.join("COYPU")).unwrap();
        let mut p = Paths::resolve(&Settings::default()).unwrap();
        p.check_separate().unwrap();
        p.workspace = docs.join("COYPU");
        p.downloads = t.path().join("Downloads");
        for tools in [docs.clone(), docs.join("COYPU"), p.downloads.join("x")] {
            p.tools = tools;
            assert_eq!(p.check_separate().unwrap_err().code, "folders_overlap", "{}", p.tools.display());
        }
        // A folder of its own is fine, also below the workspace
        for tools in [t.path().join("Tools"), docs.join("COYPU").join("Tools"), docs.join("COYPU 2")] {
            p.tools = tools;
            p.check_separate().unwrap();
        }
        #[cfg(windows)]
        {
            p.tools = docs.join("coypu");
            assert!(p.check_separate().is_err());
        }
    }
}
