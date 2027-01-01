//! What the launcher takes from COYPU Builder besides starting it: its version, its list of recent projects, and whether it
//! can open a project for reading only. The agreement is Builder's docs/data-contracts/launcher.md.

use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::mpsc;
use std::time::Duration;

/// Opens the project of `--project` without a lock, and refuses every change of it.
const READ_ONLY: &str = "--read-only";
/// A Builder has the switch exactly when this file holds its text in quotes. Builder keeps both as they are for this.
const SWITCHES: &str = "client/addons/coypu_core/core/cli_args.gd";
const BACKEND: &str = if cfg!(windows) { "backend/.venv/Scripts/coypu-builder-backend.exe" } else { "backend/.venv/bin/coypu-builder-backend" };
/// Builder loads its whole server before it answers. On a busy computer that took 26 seconds without Python's compiled
/// files, as in the first run after a set-up.
const ANSWER_TIME: Duration = Duration::from_secs(60);
const MAX_FILE: u64 = 1024 * 1024;
/// Builder lists 8 at most.
const MAX_RECENT: usize = 20;

/// The switch for reading only. An older Builder would ignore it and open the project for editing, so it is refused.
pub fn read_only_switch(checkout: &Path) -> AppResult<&'static str> {
    let has = read_text(&checkout.join(SWITCHES)).is_ok_and(|t| t.contains(&format!("\"{READ_ONLY}\"")));
    if has { Ok(READ_ONLY) } else { Err(AppError::new("builder_too_old", checkout.display().to_string())) }
}

fn read_text(file: &Path) -> std::io::Result<String> {
    let mut text = String::new();
    std::fs::File::open(file)?.take(MAX_FILE).read_to_string(&mut text)?;
    Ok(text)
}

/// Whether a file is a project of Builder, by its name.
pub fn is_project(file: &Path) -> bool {
    file.extension().is_some_and(|e| e.eq_ignore_ascii_case("coypub"))
}

// ------------------------------------------------------------------ version

#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "state", rename_all = "camelCase")]
pub enum Version {
    Known { version: String, commit: String },
    /// Builder itself cannot say which build it is, for example in a copy without git
    Unknown,
    /// The backend was never set up in this checkout
    NotSetUp,
}

/// Ask Builder which build it is. This runs its program, without network and without a window.
pub fn version(checkout: &Path) -> AppResult<Version> {
    let program = checkout.join(BACKEND);
    if !program.is_file() {
        return Ok(Version::NotSetUp);
    }
    let mut cmd = Command::new(&program);
    cmd.arg("--version");
    let text = answer(cmd, ANSWER_TIME).map_err(|e| {
        let slow = e.kind() == std::io::ErrorKind::TimedOut;
        AppError::new(if slow { "builder_slow" } else { "builder_no_answer" }, e.to_string())
    })?;
    parse_version(&text).ok_or_else(|| AppError::new("builder_no_answer", text.chars().take(100).collect::<String>()))
}

/// What a program prints, at most 4 kB of it. One that takes too long is stopped.
fn answer(mut cmd: Command, limit: Duration) -> std::io::Result<String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    let mut child = cmd.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn()?;
    let out = child.stdout.take();
    let (tx, rx) = mpsc::channel();
    // In a thread of its own: a process the program started can hold the pipe open after the program is gone
    std::thread::spawn(move || {
        let mut text = Vec::new();
        if let Some(out) = out {
            let _ = out.take(4096).read_to_end(&mut text);
        }
        let _ = tx.send(text);
    });
    let text = rx.recv_timeout(limit);
    // It has said everything or takes too long; one that ended by itself is not touched by this
    let _ = child.kill();
    let _ = child.wait();
    text.map(|t| String::from_utf8_lossy(&t).into_owned()).map_err(|_| std::io::ErrorKind::TimedOut.into())
}

/// `coypu-builder-backend 0.1.424+1a2b3c4d (protocol 2)`. Without a commit the build is not known.
fn parse_version(text: &str) -> Option<Version> {
    let full = text.strip_prefix("coypu-builder-backend ")?.split_whitespace().next()?;
    let (number, commit) = full.split_once('+').unwrap_or((full, ""));
    let parts: Vec<_> = number.split('.').collect();
    let sound = parts.len() == 3
        && parts.iter().all(|p| (1..=9).contains(&p.len()) && p.chars().all(|c| c.is_ascii_digit()))
        && commit.len() <= 40
        && commit.chars().all(|c| c.is_ascii_hexdigit());
    sound.then(|| if commit.is_empty() { Version::Unknown } else { Version::Known { version: number.into(), commit: commit.into() } })
}

// ------------------------------------------------------------------ recent projects

#[derive(Debug, Clone, PartialEq)]
pub struct Recent {
    pub path: PathBuf,
    /// When the user last opened or saved it in Builder, if Builder knows
    pub used_at: Option<String>,
}

#[derive(Deserialize)]
struct List {
    format: String,
    version: f64,
    projects: Vec<serde_json::Value>,
}

#[derive(Deserialize)]
struct Entry {
    path: PathBuf,
    used_at: Option<String>,
}

/// Where Builder keeps its list. `local` is the folder for local application data of this user.
pub fn recent_file(local: Option<&Path>) -> Option<PathBuf> {
    let own = std::env::var_os("COYPU_BUILDER_HOME").map(PathBuf::from).filter(|p| p.is_absolute());
    let folder = own.or_else(|| Some(local?.join(if cfg!(windows) { "COYPU Builder" } else { "coypu-builder" })))?;
    Some(folder.join("recent-projects.json"))
}

/// The projects of Builder's menu *Recent*, newest first. Without the file there is no list. The file is only read.
pub fn recent(file: &Path) -> AppResult<Vec<Recent>> {
    // Builder replaces the file by a rename, so on Windows it can be missing for a moment
    let text = read_text(file).or_else(|_| {
        std::thread::sleep(Duration::from_millis(200));
        read_text(file)
    });
    let text = match text {
        Ok(t) => t,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(vec![]),
        Err(e) => return Err(e.into()),
    };
    let strange = || AppError::new("parse", file.display().to_string());
    let list: List = serde_json::from_str(&text).map_err(|_| strange())?;
    if list.format != "coypu-recent-projects" || list.version != 1.0 {
        return Err(strange());
    }
    let mut out: Vec<Recent> = Vec::new();
    for e in list.projects.into_iter().filter_map(|v| serde_json::from_value::<Entry>(v).ok()) {
        // Builder may write `/` on Windows; the parts put together again have the separator of the system
        let path: PathBuf = e.path.components().collect();
        if out.len() < MAX_RECENT && path.is_absolute() && is_project(&path) && !out.iter().any(|r| r.path == path) {
            out.push(Recent { path, used_at: e.used_at });
        }
    }
    Ok(out)
}

/// The path of `file` below `folder` with `/` between the parts, if it lies there by its name. Asks no drive.
pub fn below(folder: &Path, file: &Path) -> Option<String> {
    let mut parts = file.components();
    for c in folder.components() {
        if !same(&c.as_os_str().to_string_lossy(), &parts.next()?.as_os_str().to_string_lossy()) {
            return None;
        }
    }
    let rest: Vec<_> = parts.map(|c| c.as_os_str().to_string_lossy().into_owned()).collect();
    (!rest.is_empty()).then(|| rest.join("/"))
}

/// Whether two paths or parts of them are the same to the system. On Windows the case of letters does not count.
pub fn same(a: &str, b: &str) -> bool {
    if cfg!(windows) { a.to_lowercase() == b.to_lowercase() } else { a == b }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn versions_are_read_as_builder_prints_them() {
        let known = |v: &str, c: &str| Some(Version::Known { version: v.into(), commit: c.into() });
        assert_eq!(parse_version("coypu-builder-backend 0.1.424+1a2b3c4d (protocol 2)\r\n"), known("0.1.424", "1a2b3c4d"));
        assert_eq!(parse_version("coypu-builder-backend 0.1.0 (protocol 2)\n"), Some(Version::Unknown));
        for bad in ["", "0.1.424+1a2b3c4d", "coypu-builder-backend", "coypu-builder-backend 0.1", "coypu-builder-backend 0.1.x+1a", "coypu-builder-backend 0.1.4+<b>"] {
            assert_eq!(parse_version(bad), None, "{bad}");
        }
    }

    #[test]
    fn a_checkout_without_a_backend_is_not_set_up() {
        assert_eq!(version(tempfile::tempdir().unwrap().path()).unwrap(), Version::NotSetUp);
    }

    #[test]
    fn a_program_that_does_not_end_is_stopped() {
        let program = |args: &[&str]| {
            let mut c = if cfg!(windows) { Command::new("cmd.exe") } else { Command::new("sh") };
            c.arg(if cfg!(windows) { "/C" } else { "-c" }).args(args);
            c
        };
        assert_eq!(answer(program(&["echo hello"]), Duration::from_secs(20)).unwrap().trim(), "hello");
        let slow = if cfg!(windows) { "ping -n 30 127.0.0.1 >nul" } else { "sleep 30" };
        let start = std::time::Instant::now();
        assert_eq!(answer(program(&[slow]), Duration::from_millis(300)).unwrap_err().kind(), std::io::ErrorKind::TimedOut);
        assert!(start.elapsed() < Duration::from_secs(15));
    }

    #[test]
    fn only_a_builder_with_the_switch_opens_for_reading() {
        let t = tempfile::tempdir().unwrap();
        assert_eq!(read_only_switch(t.path()).unwrap_err().code, "builder_too_old");
        let file = t.path().join(SWITCHES);
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        // Without the quotes it is only a comment
        std::fs::write(&file, "## `--read-only` is planned\n").unwrap();
        assert_eq!(read_only_switch(t.path()).unwrap_err().code, "builder_too_old");
        std::fs::write(&file, "const _SWITCHES := {\n\t\"--read-only\": \"read_only\",\n}\n").unwrap();
        assert_eq!(read_only_switch(t.path()).unwrap(), "--read-only");
    }

    #[test]
    fn the_list_of_builder_is_read_with_care() {
        let t = tempfile::tempdir().unwrap();
        let file = t.path().join("recent-projects.json");
        assert_eq!(recent(&file).unwrap(), [], "no file means no list");
        let base = if cfg!(windows) { "C:/data" } else { "/data" };
        let write = |format: &str, version: u32, projects: serde_json::Value| {
            std::fs::write(&file, serde_json::json!({ "format": format, "version": version, "projects": projects, "later": 1 }).to_string()).unwrap();
        };
        let project = |name: &str| serde_json::json!({ "path": format!("{base}/{name}"), "used_at": null, "project_id": null });
        write("coypu-recent-projects", 1, serde_json::json!([
            { "path": format!("{base}/line 092.coypub"), "used_at": "2026-12-27T09:30:42Z", "project_id": "0b6c5a0e6f0e4c0f9f3e0a1b2c3d4e5f", "later": {} },
            project("b.coypub"), project("b.coypub"), project("tool.exe"), { "path": "c.coypub" }, { "path": 5 }, "x"
        ]));
        let got = recent(&file).unwrap();
        assert_eq!(got, [
            Recent { path: Path::new(base).join("line 092.coypub"), used_at: Some("2026-12-27T09:30:42Z".into()) },
            Recent { path: Path::new(base).join("b.coypub"), used_at: None },
        ]);
        #[cfg(windows)]
        assert_eq!(got[0].path.to_str(), Some("C:\\data\\line 092.coypub"));

        write("coypu-recent-projects", 2, serde_json::json!([]));
        assert_eq!(recent(&file).unwrap_err().code, "parse");
        write("something", 1, serde_json::json!([]));
        assert_eq!(recent(&file).unwrap_err().code, "parse");
        std::fs::write(&file, "{").unwrap();
        assert_eq!(recent(&file).unwrap_err().code, "parse");
        write("coypu-recent-projects", 1, (0..100).map(|n| project(&format!("{n}.coypub"))).collect());
        assert_eq!(recent(&file).unwrap().len(), MAX_RECENT);
    }

    #[test]
    fn a_file_is_found_below_a_folder_by_its_name() {
        let p = |s: &str| if cfg!(windows) { PathBuf::from(format!("C:{s}")) } else { PathBuf::from(s) };
        assert_eq!(below(&p("/a/b"), &p("/a/b/wip/x/c.coypub")).as_deref(), Some("wip/x/c.coypub"));
        assert_eq!(below(&p("/a/b"), &p("/a/bc/d")), None);
        assert_eq!(below(&p("/a/b"), &p("/a/b")), None);
        assert_eq!(below(&p("/A/b"), &p("/a/B/c")).is_some(), cfg!(windows));
    }
}
