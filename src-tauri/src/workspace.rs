//! The COYPU workspace: one folder tree where the tools' inputs and outputs meet.

use crate::catalog::{catalog, Tool};
use crate::error::{AppError, AppResult};
use crate::install::{dir_size, join_rel};
use crate::preview::{iso_time, type_key};
use crate::settings::{Manifest, Paths};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderInfo {
    pub id: String,
    pub group: String,
    pub tool: Option<String>,
    pub path: String,
    pub exists: bool,
    pub bytes: u64,
    pub files: u64,
    /// The launcher may delete this folder's contents (downloads cache, old tool versions)
    pub cleanable: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceFile {
    pub name: String,
    pub path: String,
    pub folder: String,
    pub type_key: String,
    pub bytes: u64,
    pub modified: Option<String>,
}

/// Create the workspace folders every tool expects, and seed COYPU Karto's local configuration so
/// its data and exports live in the workspace (and survive Karto updates).
pub fn ensure(paths: &Paths) -> AppResult<()> {
    fs::create_dir_all(&paths.workspace)?;
    for tool in &catalog().tools {
        for d in &tool.workspace_dirs {
            fs::create_dir_all(join_rel(&paths.workspace, d))?;
        }
    }
    seed_karto_config(paths)?;
    let readme = paths.workspace.join("README.txt");
    if !readme.exists() {
        fs::write(readme, WORKSPACE_README)?;
    }
    Ok(())
}

const WORKSPACE_README: &str = "COYPU workspace / pracovní složka COYPU / COYPU-Arbeitsordner\r\n\
\r\n\
Feeder/                LandXML alignments, .coypuf projects and stations CSV from COYPU Feeder\r\n\
COYPU/                 .coypu projects and reports from COYPU Speed\r\n\
Karto/Data/CZ/         .coypu files that COYPU Karto draws on its map\r\n\
Karto/Exports/         PDF, PNG and HTML maps exported by COYPU Karto\r\n\
Builder/               COYPU Builder documents\r\n\
TrackDesignUtility/    cadastral data stored by COYPU Cadastre\r\n\
\r\n\
Created by COYPU Launcher. You may move or rename files; the launcher only reads this folder,\r\n\
except when you ask it to copy a file into Karto/Data/CZ.\r\n";

/// Karto reads `KARTO_LOCAL_CONFIG` (set by the launcher when it starts Karto). The file holds only
/// folder paths and Karto's own display preferences, never credentials.
pub fn karto_config_path(paths: &Paths) -> PathBuf {
    paths.workspace.join("Karto").join("karto.local.json")
}

fn seed_karto_config(paths: &Paths) -> AppResult<()> {
    let file = karto_config_path(paths);
    if file.exists() {
        return Ok(());
    }
    let data = paths.workspace.join("Karto").join("Data").join("CZ");
    let exports = paths.workspace.join("Karto").join("Exports");
    let value = serde_json::json!({
        "dataFolder": data.to_string_lossy(),
        "exportFolder": exports.to_string_lossy(),
    });
    fs::write(file, format!("{}\n", serde_json::to_string_pretty(&value)?))?;
    Ok(())
}

/// Karto's data folder as configured (the user may have changed it inside Karto).
pub fn karto_data_dir(paths: &Paths) -> PathBuf {
    let default = paths.workspace.join("Karto").join("Data").join("CZ");
    crate::settings::read_json::<serde_json::Value>(&karto_config_path(paths))
        .and_then(|v| v.get("dataFolder").and_then(|d| d.as_str()).map(PathBuf::from))
        .filter(|p| p.is_absolute())
        .unwrap_or(default)
}

pub fn tool_data_dir(tool: &Tool, base: &str, rel: &str, paths: &Paths, manifest: &Manifest) -> Option<PathBuf> {
    let base = match base {
        "roaming" => paths.roaming.clone()?,
        "local" => paths.local.clone()?,
        "install" => manifest.tools.get(&tool.id)?.active_version()?.path.clone(),
        _ => return None,
    };
    Some(join_rel(&base, rel))
}

pub fn folders(paths: &Paths, manifest: &Manifest) -> Vec<FolderInfo> {
    let mut out = Vec::new();
    let mut push = |id: String, group: &str, tool: Option<&str>, path: PathBuf, cleanable: bool| {
        let mut budget = 300_000;
        let exists = path.is_dir();
        let (bytes, files) = if exists { dir_size(&path, &mut budget) } else { (0, 0) };
        out.push(FolderInfo { id, group: group.into(), tool: tool.map(String::from), path: path.display().to_string(), exists, bytes, files, cleanable });
    };
    push("workspace".into(), "workspace", None, paths.workspace.clone(), false);
    for tool in &catalog().tools {
        for d in &tool.workspace_dirs {
            push(format!("ws:{d}"), "workspace", Some(&tool.id), join_rel(&paths.workspace, d), false);
        }
    }
    push("tools".into(), "launcher", None, paths.tools.clone(), false);
    push("downloads".into(), "launcher", None, paths.downloads.clone(), true);
    for tool in &catalog().tools {
        if let Some(active) = manifest.tools.get(&tool.id).and_then(|i| i.active_version()) {
            push(format!("install:{}", tool.id), "install", Some(&tool.id), active.path.clone(), false);
        }
        for d in &tool.data_dirs {
            if let Some(p) = tool_data_dir(tool, &d.base, &d.path, paths, manifest) {
                push(d.id.clone(), "toolData", Some(&tool.id), p, false);
            }
        }
    }
    out
}

const SCAN_KEYS: &[&str] = &["landxml", "coypu", "coypuf", "coypub", "ifc", "csv", "tdu-project", "json", "pdf", "image", "html", "dxf", "gpkg", "xlsx", "docx"];

/// Files of known types under the workspace, newest first.
pub fn scan(paths: &Paths, limit: usize) -> Vec<WorkspaceFile> {
    let mut out = Vec::new();
    let mut budget: u32 = 50_000;
    walk(&paths.workspace, &paths.workspace, 0, &mut budget, &mut out, limit);
    out.sort_by(|a, b| b.modified.cmp(&a.modified));
    out
}

fn walk(root: &Path, dir: &Path, depth: u32, budget: &mut u32, out: &mut Vec<WorkspaceFile>, limit: usize) {
    if depth > 6 || out.len() >= limit {
        return;
    }
    let Ok(rd) = fs::read_dir(dir) else { return };
    for e in rd.flatten() {
        if *budget == 0 || out.len() >= limit {
            return;
        }
        *budget -= 1;
        let path = e.path();
        let Ok(meta) = fs::symlink_metadata(&path) else { continue };
        let name = e.file_name().to_string_lossy().into_owned();
        if name.starts_with('.') || name == "node_modules" {
            continue;
        }
        if meta.is_dir() {
            // A project has a screen of its own; its copies and history would only fill this list
            if path.join(crate::project::MARKER).exists() {
                continue;
            }
            walk(root, &path, depth + 1, budget, out, limit);
        } else if meta.is_file() {
            let key = type_key(&path);
            if SCAN_KEYS.contains(&key.as_str()) && name != "karto.local.json" {
                let folder = path.parent().and_then(|p| p.strip_prefix(root).ok()).map(|p| p.display().to_string()).unwrap_or_default();
                out.push(WorkspaceFile { name, path: path.display().to_string(), folder, type_key: key, bytes: meta.len(), modified: meta.modified().ok().map(iso_time) });
            }
        }
    }
}

/// Copy a `.coypu` project into COYPU Karto's data folder. Returns the new path.
pub fn send_to_karto(paths: &Paths, file: &Path) -> AppResult<PathBuf> {
    if type_key(file) != "coypu" || !file.is_file() {
        return Err(AppError::new("wrong_type", "only .coypu projects can be added to COYPU Karto"));
    }
    let dir = karto_data_dir(paths);
    fs::create_dir_all(&dir)?;
    let name = file.file_name().ok_or_else(|| AppError::new("wrong_type", "no file name"))?;
    let target = dir.join(name);
    if fs::canonicalize(file).ok() == fs::canonicalize(&target).ok() {
        return Ok(target);
    }
    fs::copy(file, &target)?;
    Ok(target)
}

/// Extensions the launcher will hand to the operating system's default application.
/// Programs, scripts and shortcuts are never opened this way.
pub const OPENABLE: &[&str] = &[
    "pdf", "png", "jpg", "jpeg", "webp", "svg", "csv", "txt", "md", "html", "htm", "json", "geojson", "xml", "landxml", "xlsx", "docx", "dxf",
];

pub fn is_openable(path: &Path) -> bool {
    path.extension()
        .map(|e| e.to_string_lossy().to_ascii_lowercase())
        .is_some_and(|e| OPENABLE.contains(&e.as_str()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::settings::Settings;

    fn paths_in(dir: &Path) -> Paths {
        let mut p = Paths::resolve(&Settings::default()).unwrap();
        p.workspace = dir.join("COYPU");
        p.tools = dir.join("Tools");
        p.downloads = dir.join("Downloads");
        p
    }

    #[test]
    fn workspace_is_created_and_karto_points_into_it() {
        let t = tempfile::tempdir().unwrap();
        let p = paths_in(t.path());
        ensure(&p).unwrap();
        assert!(p.workspace.join("Feeder").is_dir());
        assert!(p.workspace.join("Karto/Data/CZ").is_dir());
        assert_eq!(karto_data_dir(&p), p.workspace.join("Karto").join("Data").join("CZ"));
        // A user's own choice inside Karto is respected and never overwritten
        fs::write(karto_config_path(&p), r#"{"dataFolder":"relative"}"#).unwrap();
        ensure(&p).unwrap();
        assert_eq!(karto_data_dir(&p), p.workspace.join("Karto").join("Data").join("CZ"));
        assert!(fs::read_to_string(karto_config_path(&p)).unwrap().contains("relative"));
    }

    #[test]
    fn scan_finds_known_types_and_send_to_karto_copies() {
        let t = tempfile::tempdir().unwrap();
        let p = paths_in(t.path());
        ensure(&p).unwrap();
        let f = p.workspace.join("COYPU").join("line 092.coypu");
        fs::write(&f, b"PK").unwrap();
        fs::write(p.workspace.join("Feeder").join("notes.exe"), b"MZ").unwrap();
        let project = p.workspace.join("Projects").join("Demo");
        fs::create_dir_all(&project).unwrap();
        fs::write(project.join(crate::project::MARKER), b"{}").unwrap();
        fs::write(project.join("copy.coypu"), b"PK").unwrap();
        let files = scan(&p, 100);
        assert!(!files.iter().any(|w| w.name == "copy.coypu"), "files of a project are not listed");
        assert!(files.iter().any(|w| w.type_key == "coypu"));
        assert!(!files.iter().any(|w| w.name == "notes.exe"));
        let copied = send_to_karto(&p, &f).unwrap();
        assert!(copied.is_file());
        assert!(send_to_karto(&p, &p.workspace.join("README.txt")).is_err());
    }

    #[test]
    fn programs_are_never_openable() {
        for bad in ["a.exe", "a.cmd", "a.bat", "a.ps1", "a.lnk", "a.js", "a.vbs", "a.msi", "a.scr", "a"] {
            assert!(!is_openable(Path::new(bad)), "{bad}");
        }
        assert!(is_openable(Path::new("map.PDF")));
    }
}
