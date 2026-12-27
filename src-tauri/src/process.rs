//! Whether another program still runs. COYPU Builder notes in a lock beside a project which process has it open; a
//! process that was stopped leaves its lock behind. The rule is the one in Builder's
//! docs/data-contracts/project-file.md, "Live or stale".

/// What the system says about a process number.
#[derive(Debug, PartialEq)]
pub enum Process {
    Gone,
    /// When it started, as the system counts it. The number alone can be given to another process later.
    /// `None` when the system does not tell.
    Runs(Option<String>),
}

/// Whether the process that wrote `host`, `pid` and `started` still runs. One on another computer cannot be
/// checked from here, so it counts as running.
pub fn still_runs(host: &str, pid: u32, started: &str) -> bool {
    if !is_here(host) {
        return true;
    }
    match system::process(pid) {
        Process::Gone => false,
        Process::Runs(Some(now)) if !started.is_empty() => now == started,
        Process::Runs(_) => true,
    }
}

/// Whether `host` is this computer. Compared by the first part of the name, without case.
pub fn is_here(host: &str) -> bool {
    let label = |h: &str| h.split('.').next().unwrap_or_default().to_lowercase();
    system::host().is_some_and(|here| label(&here) == label(host))
}

#[cfg(windows)]
mod system {
    use super::Process;
    use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ACCESS_DENIED, FILETIME, STILL_ACTIVE};
    use windows_sys::Win32::System::SystemInformation::{ComputerNamePhysicalDnsHostname, GetComputerNameExW};
    use windows_sys::Win32::System::Threading::{GetExitCodeProcess, GetProcessTimes, OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION};

    pub fn host() -> Option<String> {
        let mut name = [0u16; 256];
        let mut len = name.len() as u32;
        // SAFETY: the buffer is writable for `len` characters, and the call writes no more than that
        let ok = unsafe { GetComputerNameExW(ComputerNamePhysicalDnsHostname, name.as_mut_ptr(), &mut len) };
        (ok != 0).then(|| String::from_utf16_lossy(&name[..len as usize]))
    }

    pub fn process(pid: u32) -> Process {
        // SAFETY: a call without pointers; the handle is checked and closed once below
        let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid) };
        if handle.is_null() {
            // SAFETY: a call without arguments. A process of somebody else exists, but it is not shown to us
            return if unsafe { GetLastError() } == ERROR_ACCESS_DENIED { Process::Runs(None) } else { Process::Gone };
        }
        let mut code = 0u32;
        let zero = FILETIME { dwLowDateTime: 0, dwHighDateTime: 0 };
        let (mut started, mut ended, mut kernel, mut user) = (zero, zero, zero, zero);
        // SAFETY: the handle is open, and all pointers are to local variables that outlive the calls
        let (has_code, has_times) = unsafe {
            let calls = (GetExitCodeProcess(handle, &mut code), GetProcessTimes(handle, &mut started, &mut ended, &mut kernel, &mut user));
            CloseHandle(handle);
            calls
        };
        if has_code != 0 && code != STILL_ACTIVE as u32 {
            return Process::Gone;
        }
        let ticks = (u64::from(started.dwHighDateTime) << 32) | u64::from(started.dwLowDateTime);
        Process::Runs((has_times != 0).then(|| ticks.to_string()))
    }
}

#[cfg(target_os = "linux")]
mod system {
    use super::Process;
    use std::fs::read_to_string;

    pub fn host() -> Option<String> {
        read_to_string("/proc/sys/kernel/hostname").ok().map(|h| h.trim().to_string())
    }

    pub fn process(pid: u32) -> Process {
        if !std::path::Path::new(&format!("/proc/{pid}")).exists() {
            return Process::Gone;
        }
        // The name of the program in brackets can hold spaces and brackets; the start is the 20th field after it
        let ticks = read_to_string(format!("/proc/{pid}/stat")).ok().and_then(|s| s.rsplit(')').next()?.split_whitespace().nth(19).map(String::from));
        let boot = read_to_string("/proc/sys/kernel/random/boot_id").ok();
        Process::Runs(boot.zip(ticks).map(|(b, t)| format!("{}:{t}", b.trim())))
    }
}

/// The launcher is made for Windows; elsewhere every lock counts.
#[cfg(not(any(windows, target_os = "linux")))]
mod system {
    use super::Process;

    pub fn host() -> Option<String> {
        None
    }

    pub fn process(_: u32) -> Process {
        Process::Runs(None)
    }
}

/// For the tests of the projects, which need the lock of a process that runs or has stopped
#[cfg(test)]
pub fn here() -> String {
    system::host().unwrap()
}

#[cfg(test)]
pub fn started(pid: u32) -> Option<String> {
    if let Process::Runs(s) = system::process(pid) { s } else { None }
}

/// Hands on the number of a process that has stopped. On Windows a number is free again when nobody holds the
/// process any more, so it is held until `check` is done.
#[cfg(test)]
pub fn with_stopped(check: impl FnOnce(u32)) {
    let mut child = std::process::Command::new(std::env::current_exe().unwrap()).arg("--list").stdout(std::process::Stdio::null()).spawn().unwrap();
    child.wait().unwrap();
    check(child.id());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_process_is_told_from_a_stopped_one_and_from_a_later_one() {
        let (host, me) = (here(), std::process::id());
        let now = started(me).unwrap();
        assert!(still_runs(&host, me, &now));
        assert!(still_runs(&format!("{}.example.lan", host.to_uppercase()), me, ""), "an older lock does not say when it started");
        assert!(!still_runs(&host, me, "1"), "another process had this number before");
        with_stopped(|pid| {
            assert!(!still_runs(&host, pid, ""));
            assert!(still_runs("another-computer", pid, ""));
        });
    }
}
