//! Starting tools and handing folders, files and web pages to the operating system.

use crate::builder;
use crate::catalog::Tool;
use crate::error::{AppError, AppResult};
use crate::install::launch_target;
use crate::settings::{expand, Paths};
use std::path::Path;
use std::process::{Child, Command};

pub fn start(tool: &Tool, install_dir: &Path, paths: &Paths) -> AppResult<Child> {
    let spec = tool.launch.as_ref().ok_or_else(|| AppError::new("not_installable", tool.id.clone()))?;
    let target = launch_target(tool, install_dir).ok_or_else(|| AppError::new("program_missing", spec.search.clone()))?;
    let workdir = target.parent().unwrap_or(install_dir).to_path_buf();
    let is_script = target.extension().is_some_and(|e| e.eq_ignore_ascii_case("cmd") || e.eq_ignore_ascii_case("bat"));
    let args: Vec<String> = spec.args.iter().map(|a| expand(a, paths)).collect();
    for a in &args {
        if a.contains('"') {
            return Err(AppError::new("launch_failed", "argument contains a quote"));
        }
    }

    let mut cmd = if is_script { script_command(&target, &args)? } else {
        let mut c = Command::new(&target);
        c.args(&args);
        c
    };
    cmd.current_dir(&workdir);
    for (k, v) in &spec.env {
        cmd.env(k, expand(v, paths));
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NEW_CONSOLE: u32 = 0x0000_0010;
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x0000_0200;
        let mut flags = CREATE_NEW_PROCESS_GROUP;
        if spec.console {
            flags |= CREATE_NEW_CONSOLE;
        }
        cmd.creation_flags(flags);
    }
    cmd.spawn().map_err(|e| AppError::new("launch_failed", e.to_string()))
}

/// Start a tool from the user's source checkout, optionally opening `file`, for reading only if asked for.
pub fn start_dev(tool: &Tool, checkout: &Path, file: Option<&Path>, read_only: bool) -> AppResult<Child> {
    let spec = tool.dev_launch.as_ref().ok_or_else(|| AppError::new("not_installable", tool.id.clone()))?;
    if !checkout.join(&spec.marker).is_file() {
        return Err(AppError::new("no_checkout", checkout.display().to_string()));
    }
    let dir = checkout.join(&spec.dir);
    let program = std::fs::read_dir(&dir)
        .ok()
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| {
            let n = p.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
            p.is_file() && n.starts_with(&spec.prefix) && n.ends_with(&spec.suffix)
        })
        .max()
        .ok_or_else(|| AppError::new("program_missing", format!("{}/{}*{}", spec.dir, spec.prefix, spec.suffix)))?;
    let mut cmd = Command::new(&program);
    cmd.current_dir(checkout).args(&spec.args);
    if let Some(f) = file {
        if !f.is_file() {
            return Err(AppError::new("not_a_file", f.display().to_string()));
        }
        let fs = f.display().to_string();
        cmd.args(spec.file_args.iter().map(|a| a.replace("{file}", &fs)));
    }
    if read_only {
        // The switch belongs to a project of Builder; with anything else the tool would open for editing
        if tool.id != "builder" || !file.is_some_and(builder::is_project) {
            return Err(AppError::new("not_openable", file.map(|f| f.display().to_string()).unwrap_or_default()));
        }
        cmd.arg(builder::read_only_switch(checkout)?);
    }
    cmd.spawn().map_err(|e| AppError::new("launch_failed", e.to_string()))
}

#[cfg(windows)]
fn script_command(target: &Path, args: &[String]) -> AppResult<Command> {
    use std::os::windows::process::CommandExt;
    let path = target.display().to_string();
    // cmd.exe expands %VAR% even inside quotes; refuse such paths instead of guessing
    if path.contains(['"', '%']) || args.iter().any(|a| a.contains('%')) {
        return Err(AppError::new("launch_failed", "the installation path contains a character cmd.exe cannot start"));
    }
    let quoted_args: String = args.iter().map(|a| format!(" \"{a}\"")).collect();
    let mut c = Command::new("cmd.exe");
    // cmd /C strips the outer pair of quotes: ""C:\path with spaces\Karto.cmd" "arg""
    c.raw_arg(format!("/D /C \"\"{path}\"{quoted_args}\""));
    Ok(c)
}

#[cfg(not(windows))]
fn script_command(target: &Path, args: &[String]) -> AppResult<Command> {
    // Development builds on Linux/macOS: run the tool's POSIX launcher next to the .cmd if there is one
    let sh = target.with_file_name("karto.sh");
    if !sh.is_file() {
        return Err(AppError::new("launch_failed", "this tool can only be started on Windows"));
    }
    let mut c = Command::new("sh");
    c.arg(sh).args(args);
    Ok(c)
}

pub fn open_folder(dir: &Path) -> AppResult<()> {
    #[cfg(windows)]
    {
        Command::new("explorer.exe").arg(dir).spawn().map(|_| ()).map_err(AppError::from)
    }
    #[cfg(not(windows))]
    {
        open::that_detached(dir).map_err(AppError::from)
    }
}

/// The part of a path that Explorer can still show: it opens some other folder for a path of 260 characters or more.
#[cfg(any(windows, test))]
fn showable(path: &Path) -> &Path {
    path.ancestors().find(|p| p.to_string_lossy().encode_utf16().count() < 260).unwrap_or(path)
}

pub fn reveal(file: &Path) -> AppResult<()> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let path = showable(file).display().to_string();
        if path.contains('"') {
            return Err(AppError::new("not_a_file", path));
        }
        Command::new("explorer.exe").raw_arg(format!("/select,\"{path}\"")).spawn().map(|_| ()).map_err(AppError::from)
    }
    #[cfg(not(windows))]
    {
        open_folder(file.parent().unwrap_or(file))
    }
}

/// Web pages the launcher opens in the user's browser: the COYPU repositories and a short list of
/// reference sites used by the Academy. Everything else is refused.
const ALLOWED_HOSTS: &[&str] = &[
    "www.openstreetmap.org",
    "wiki.openstreetmap.org",
    "osmfoundation.org",
    "www.openrailwaymap.org",
    "openrailwaymap.org",
    "spravazeleznic.cz",
    "www.spravazeleznic.cz",
    "provoz.spravazeleznic.cz",
    "www.era.europa.eu",
    "eur-lex.europa.eu",
    "transport.ec.europa.eu",
    "cuzk.gov.cz",
    "www.cuzk.gov.cz",
    "geoportal.cuzk.gov.cz",
    "www.landxml.org",
    "opendatacommons.org",
    "creativecommons.org",
    "www.naturalearthdata.com",
    "epsg.io",
    "uoou.gov.cz",
    "www.uoou.gov.cz",
    "www.mdcr.cz",
    "nodejs.org",
    "developer.microsoft.com",
    "tauri.app",
];

pub fn url_allowed(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    if url.len() > 2048 || url.chars().any(|c| c.is_whitespace() || c.is_control() || c == '\\' || c == '@') {
        return false;
    }
    let (host, path) = match rest.find(['/', '?', '#']) {
        Some(i) => (&rest[..i], &rest[i..]),
        None => (rest, ""),
    };
    if host == "github.com" {
        return path.starts_with("/surovskyjk/");
    }
    ALLOWED_HOSTS.contains(&host)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_path_too_long_for_explorer_shows_its_folder() {
        let folder = Path::new("/").join("a".repeat(200));
        assert_eq!(showable(&folder.join("b.zip")), folder.join("b.zip"));
        assert_eq!(showable(&folder.join("b".repeat(100)).join("c.zip")), folder);
    }

    /// A program that writes down its arguments stands in for Godot.
    #[cfg(unix)]
    #[test]
    fn builder_gets_the_switch_for_reading_only_if_it_knows_it() {
        use std::os::unix::fs::PermissionsExt;
        let t = tempfile::tempdir().unwrap();
        let put = |rel: &str, text: &str| {
            let f = t.path().join(rel);
            std::fs::create_dir_all(f.parent().unwrap()).unwrap();
            std::fs::write(&f, text).unwrap();
            f
        };
        let tool = crate::catalog::tool("builder").unwrap();
        let project = put("a line.coypub", "");
        assert_eq!(start_dev(tool, t.path(), Some(&project), true).unwrap_err().code, "no_checkout");
        put("client/project.godot", "");
        let godot = put("tools/godot/Godot_v4.7-stable_win64.exe", "#!/bin/sh\nprintf '%s\\n' \"$@\" > args\n");
        std::fs::set_permissions(&godot, std::fs::Permissions::from_mode(0o755)).unwrap();
        let args = |file: &Path, read_only: bool| -> AppResult<Vec<String>> {
            assert!(start_dev(tool, t.path(), Some(file), read_only)?.wait().unwrap().success());
            Ok(std::fs::read_to_string(t.path().join("args")).unwrap().lines().map(String::from).collect())
        };
        let path = project.display().to_string();
        assert_eq!(args(&project, false).unwrap(), ["--path", "client", "--", "--project", &path]);
        // An older Builder would open the project for editing
        assert_eq!(args(&project, true).unwrap_err().code, "builder_too_old");
        put("client/addons/coypu_core/core/cli_args.gd", "\"--read-only\": \"read_only\"");
        assert_eq!(args(&project, true).unwrap(), ["--path", "client", "--", "--project", &path, "--read-only"]);
        assert_eq!(args(&put("a.xml", ""), true).unwrap_err().code, "not_openable");
        assert_eq!(start_dev(tool, t.path(), None, true).unwrap_err().code, "not_openable");
    }

    #[test]
    fn url_allowlist() {
        assert!(url_allowed("https://github.com/surovskyjk/COYPU/releases"));
        assert!(url_allowed("https://www.openstreetmap.org/copyright"));
        assert!(!url_allowed("http://www.openstreetmap.org/"));
        assert!(!url_allowed("https://github.com/someone-else/repo"));
        assert!(!url_allowed("https://github.com.evil.example/surovskyjk/"));
        assert!(!url_allowed("https://www.openstreetmap.org@evil.example/"));
        assert!(!url_allowed("https://evil.example/?https://www.openstreetmap.org"));
        assert!(!url_allowed("file:///C:/Windows/System32/calc.exe"));
        assert!(!url_allowed("https://www.openstreetmap.org:8443/"));
    }
}
