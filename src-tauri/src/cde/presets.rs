//! Presets: the ones that ship with the launcher and the user's own, kept as JSON files in the launcher's
//! configuration folder.

use super::model::Preset;
use super::naming::validate_preset;
use super::safe;
use crate::error::{AppError, AppResult};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

const BUILTIN: &[&str] = &[include_str!("../../presets/iso19650.json"), include_str!("../../presets/cz-rail.json"), include_str!("../../presets/simple.json")];

/// Largest preset file accepted from disk.
pub const MAX_PRESET_BYTES: u64 = 1024 * 1024;

pub fn builtin() -> Vec<Preset> {
    BUILTIN.iter().map(|s| serde_json::from_str(s).expect("built-in preset")).collect()
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PresetEntry {
    pub builtin: bool,
    pub preset: Preset,
}

pub fn dir(config_dir: &Path) -> PathBuf {
    config_dir.join("cde-presets")
}

/// Every preset: built-in ones first, then the user's own (unreadable files are skipped).
pub fn all(config_dir: &Path) -> Vec<PresetEntry> {
    let mut out: Vec<PresetEntry> = builtin().into_iter().map(|preset| PresetEntry { builtin: true, preset }).collect();
    let Ok(rd) = fs::read_dir(dir(config_dir)) else { return out };
    let mut own: Vec<Preset> = rd
        .flatten()
        .filter(|e| e.path().extension().is_some_and(|x| x == "json"))
        .filter_map(|e| safe::read_limited(&e.path(), MAX_PRESET_BYTES).ok())
        .filter_map(|b| serde_json::from_slice::<Preset>(&b).ok())
        .filter(|p| validate_preset(p).is_ok() && !out.iter().any(|b| b.preset.id == p.id))
        .collect();
    own.sort_by(|a, b| a.id.cmp(&b.id));
    out.extend(own.into_iter().map(|preset| PresetEntry { builtin: false, preset }));
    out
}

pub fn find(config_dir: &Path, id: &str) -> AppResult<Preset> {
    all(config_dir).into_iter().find(|e| e.preset.id == id).map(|e| e.preset).ok_or_else(|| AppError::new("no_preset", id.to_string()))
}

pub fn parse(bytes: &[u8]) -> AppResult<Preset> {
    let p: Preset = serde_json::from_slice(bytes).map_err(|e| AppError::new("bad_preset", e.to_string()))?;
    validate_preset(&p)?;
    Ok(p)
}

/// Save (or replace) one of the user's presets. Built-in IDs are reserved.
pub fn save(config_dir: &Path, p: &Preset) -> AppResult<()> {
    validate_preset(p)?;
    if builtin().iter().any(|b| b.id == p.id) {
        return Err(AppError::new("preset_reserved", p.id.clone()));
    }
    safe::write_atomic(&dir(config_dir).join(format!("{}.json", p.id)), &serde_json::to_vec_pretty(p)?)
}

pub fn delete(config_dir: &Path, id: &str) -> AppResult<()> {
    super::naming::clean_code(id, 48, "id")?;
    if builtin().iter().any(|b| b.id == id) {
        return Err(AppError::new("preset_reserved", id.to_string()));
    }
    let f = dir(config_dir).join(format!("{id}.json"));
    if f.is_file() {
        fs::remove_file(f)?;
    }
    Ok(())
}

/// Folder names under `root` (up to four levels, at most 400), to start a preset from an existing structure.
pub fn folders_of(root: &Path) -> AppResult<Vec<String>> {
    if !root.is_dir() {
        return Err(AppError::new("not_a_folder", root.display().to_string()));
    }
    let mut out = Vec::new();
    fn walk(dir: &Path, prefix: &str, depth: u32, out: &mut Vec<String>) {
        if depth > 4 || out.len() >= 400 {
            return;
        }
        let Ok(rd) = fs::read_dir(dir) else { return };
        let mut names: Vec<(String, PathBuf)> = rd
            .flatten()
            .filter(|e| e.file_type().map(|t| t.is_dir() && !t.is_symlink()).unwrap_or(false))
            .map(|e| (e.file_name().to_string_lossy().into_owned(), e.path()))
            .filter(|(n, _)| !n.starts_with('.') && safe::is_safe_component(n))
            .collect();
        names.sort();
        for (n, p) in names {
            if out.len() >= 400 {
                return;
            }
            let rel = if prefix.is_empty() { n } else { format!("{prefix}/{n}") };
            out.push(rel.clone());
            walk(&p, &rel, depth + 1, out);
        }
    }
    walk(root, "", 1, &mut out);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn user_presets_round_trip_and_builtins_are_reserved() {
        let t = tempfile::tempdir().unwrap();
        let mut p = builtin().remove(0);
        assert_eq!(save(t.path(), &p).unwrap_err().code, "preset_reserved");
        p.id = "my-office".into();
        save(t.path(), &p).unwrap();
        assert!(all(t.path()).iter().any(|e| !e.builtin && e.preset.id == "my-office"));
        assert_eq!(find(t.path(), "my-office").unwrap(), p);
        delete(t.path(), "my-office").unwrap();
        assert!(find(t.path(), "my-office").is_err());
        assert!(parse(b"{\"schema\":1}").is_err());
        assert!(parse(br#"{"schema":1,"id":"x","name":"x","naming":{"delimiter":"-","fields":[]},"unknown":1}"#).is_err());
    }

    #[test]
    fn folder_structures_can_be_captured() {
        let t = tempfile::tempdir().unwrap();
        fs::create_dir_all(t.path().join("A/B/C")).unwrap();
        fs::create_dir_all(t.path().join(".git/x")).unwrap();
        fs::write(t.path().join("A/file.txt"), b"x").unwrap();
        assert_eq!(folders_of(t.path()).unwrap(), vec!["A", "A/B", "A/B/C"]);
    }
}
