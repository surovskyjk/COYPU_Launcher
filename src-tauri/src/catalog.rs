//! The bundled catalogue of COYPU tools: where each one is released, how it is installed and started.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::OnceLock;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Catalog {
    pub schema: u32,
    pub launcher: RepoRef,
    pub tools: Vec<Tool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RepoRef {
    pub owner: String,
    pub repo: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ToolStatus {
    /// Published on GitHub Releases, installable by the launcher
    Released,
    /// Source code exists, but there is no release to install yet
    Development,
    /// Announced, not available
    Planned,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Tool {
    pub id: String,
    pub name: String,
    pub group: String,
    pub stage: u32,
    pub train_category: String,
    pub accent: String,
    pub status: ToolStatus,
    #[serde(default)]
    pub owner: Option<String>,
    #[serde(default)]
    pub repo: Option<String>,
    #[serde(default)]
    pub branch: Option<String>,
    #[serde(default)]
    pub asset: Option<AssetRule>,
    #[serde(default)]
    pub launch: Option<LaunchSpec>,
    /// How to start the tool from a source checkout chosen by the user (tools without releases)
    #[serde(default)]
    pub dev_launch: Option<DevLaunch>,
    #[serde(default)]
    pub carry_over: Vec<String>,
    #[serde(default)]
    pub data_dirs: Vec<DataDir>,
    #[serde(default)]
    pub workspace_dirs: Vec<String>,
    #[serde(default)]
    pub produces: Vec<String>,
    #[serde(default)]
    pub consumes: Vec<String>,
    #[serde(default)]
    pub manual: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AssetKind {
    Exe,
    Zip,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetRule {
    pub kind: AssetKind,
    #[serde(default)]
    pub exact: Option<String>,
    #[serde(default)]
    pub prefix: Option<String>,
    #[serde(default)]
    pub suffix: Option<String>,
}

impl AssetRule {
    /// Whether a release asset name is the Windows package this rule describes.
    pub fn matches(&self, name: &str) -> bool {
        if let Some(exact) = &self.exact {
            return name == exact;
        }
        match (&self.prefix, &self.suffix) {
            (Some(p), Some(s)) => name.len() > p.len() + s.len() && name.starts_with(p) && name.ends_with(s),
            _ => false,
        }
    }

    /// The version embedded in an asset name (`COYPU-Feeder-v1.3.0-windows-x64.zip` → `1.3.0`).
    pub fn version_in(&self, name: &str) -> Option<String> {
        let (p, s) = (self.prefix.as_ref()?, self.suffix.as_ref()?);
        if !self.matches(name) {
            return None;
        }
        let v = &name[p.len()..name.len() - s.len()];
        let v = v.trim_start_matches('v');
        (!v.is_empty() && v.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-')).then(|| v.to_string())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchSpec {
    /// Paths relative to the installation folder, tried in order
    pub candidates: Vec<String>,
    /// File name searched for (up to three levels deep) when no candidate exists
    pub search: String,
    /// The program is a console application and gets its own console window
    #[serde(default)]
    pub console: bool,
    /// Arguments; `{workspace}` is replaced with the COYPU workspace folder
    #[serde(default)]
    pub args: Vec<String>,
    /// Environment variables; values use the same placeholders as `args`
    #[serde(default)]
    pub env: BTreeMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DevLaunch {
    /// Folder of the checkout holding the program
    pub dir: String,
    pub prefix: String,
    pub suffix: String,
    /// A file that must exist for a folder to count as a checkout of this tool
    pub marker: String,
    pub args: Vec<String>,
    /// Extra arguments to open a file; `{file}` is replaced with its path
    pub file_args: Vec<String>,
    /// File types (preview type keys) the tool can open
    pub file_types: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DataDir {
    pub id: String,
    /// `roaming` (%APPDATA%), `local` (%LOCALAPPDATA%) or `install` (the active installation folder)
    pub base: String,
    pub path: String,
}

static CATALOG: OnceLock<Catalog> = OnceLock::new();

pub fn catalog() -> &'static Catalog {
    CATALOG.get_or_init(|| {
        serde_json::from_str(include_str!("../catalog.json")).expect("bundled catalog.json is valid")
    })
}

pub fn tool(id: &str) -> Option<&'static Tool> {
    catalog().tools.iter().find(|t| t.id == id)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn catalog_parses_and_ids_are_unique() {
        let c = catalog();
        let mut ids: Vec<_> = c.tools.iter().map(|t| t.id.as_str()).collect();
        ids.sort();
        ids.dedup();
        assert_eq!(ids.len(), c.tools.len());
        for t in &c.tools {
            if t.status == ToolStatus::Released {
                assert!(t.asset.is_some() && t.launch.is_some() && t.repo.is_some(), "{}", t.id);
            }
        }
    }

    #[test]
    fn asset_rules_match_real_release_names() {
        let feeder = tool("feeder").unwrap().asset.clone().unwrap();
        assert!(feeder.matches("COYPU-Feeder-v1.3.0-windows-x64.zip"));
        assert_eq!(feeder.version_in("COYPU-Feeder-v1.3.0-windows-x64.zip").as_deref(), Some("1.3.0"));
        let karto = tool("karto").unwrap().asset.clone().unwrap();
        assert!(karto.matches("COYPU-Karto-0.1.2-win-x64.zip"));
        assert!(!karto.matches("COYPU-Karto-0.1.2-portable.zip"));
        assert!(!karto.matches("SHA256SUMS.txt"));
        assert_eq!(karto.version_in("COYPU-Karto-0.1.2-win-x64.zip").as_deref(), Some("0.1.2"));
        let coypu = tool("coypu").unwrap().asset.clone().unwrap();
        assert!(coypu.matches("COYPU.exe"));
        let tdu = tool("tdu").unwrap().asset.clone().unwrap();
        assert_eq!(tdu.version_in("TrackDesignUtility-0.3.0-windows.zip").as_deref(), Some("0.3.0"));
        assert_eq!(tdu.version_in("TrackDesignUtility-..\\x-windows.zip"), None);
    }
}
