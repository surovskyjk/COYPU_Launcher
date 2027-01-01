# 7 Troubleshooting

[Contents](index.md) · Previous: [Settings and privacy](06-settings-and-privacy.md) · Next: [Projects](08-projects.md)

When something does not work, the Launcher says so in red above the screen, or above the buttons of an open dialog. The
message stays until you close it or go to another screen. What the Launcher is doing or has just finished stands in the
status bar at the bottom.

## Installing and starting the Launcher

**Windows protected your PC.** The installer is not code-signed yet. Check the file against `SHA256SUMS`
(see [Installation](01-installation.md#download-and-check-the-installer)), then click **More info → Run
anyway**.

**Failed to install WebView2! The app can't run without it.** The installer could not download the Microsoft
Edge WebView2 Runtime. Check the internet connection and run the installer again, or install the WebView2
Runtime from Microsoft's website first.

**The Launcher shows only its name and an error message.** It could not read or create its folders, for
example because `Documents` is redirected to a network drive that is not available. Make sure `%APPDATA%`,
`%LOCALAPPDATA%` and your workspace are reachable, then start it again. (A damaged settings file is not the
cause: the Launcher then ignores it and starts like the first time.)

## Checking for updates

| Message | What to do |
|---|---|
| **Could not connect. Check your internet connection.** / **The connection timed out.** | Check the connection, a proxy or a firewall that blocks `api.github.com`. |
| **GitHub accepts no more requests without signing in for now. Try again in an hour.** | GitHub allows only a limited number of requests per hour without signing in from one IP address (shared, for example, by everyone in an office). Wait up to an hour. |
| **The program is not public yet, so it cannot be downloaded.** | The tool cannot be downloaded yet. Install a package you received with **Install from a downloaded file…**. |
| **GitHub answered with an error (…).** | A temporary problem on GitHub's side. Try again later. |

## Installing and updating tools

| Message | What to do |
|---|---|
| **The checksum does not match. The package was not installed.** | The download was damaged or changed on the way; the Launcher has deleted it. Install again. If it repeats, report it (see below). |
| **The release publishes no checksum for this package, so it cannot be verified.** | GitHub publishes no checksum for the file and the release has no `SHA256SUMS`, so the Launcher will not download it. Ask the tool's author to publish checksums, or download the package from the release page and use **Install from a downloaded file…** if you trust it. |
| **The download was incomplete. Try again.** | Try again; the Launcher starts the download from the beginning. |
| **The package would write outside its own folder, so it was refused.** | The archive tried to write outside its folder. Do not use it; report it. |
| **This file is not a package of this tool (…).** | You chose the package of another tool, or another kind of file. |
| **The release has no Windows package for this tool.** | The newest release has no file the Launcher recognises. Wait for the next release or install a package by hand. |
| **Close the tool first.** | The tool or an older version of it is running, or a console window is open in its folder. The tool stays as it was. Close it (for COYPU Karto and COYPU Cadastre, close their console window), then try again. |
| **Choose another folder. The Launcher deletes files in the tools folder and in the folder of downloaded packages, …** | The workspace would lie in the tools folder, or one of the two in the folder of downloaded packages. Choose an empty folder of its own for the tools. The same message comes when you create a project in the downloaded packages or in the folder of an installed version. |
| **Another operation is still running for this tool.** | Wait until the current installation finishes. |
| **The program was not found in the installation folder. Reinstall the tool.** | The installation is incomplete, for example after an antivirus program removed a file. Uninstall the tool and install it again. |

## Starting tools and opening files

**The tool could not be started: …** — the message says why. Common causes: an antivirus program blocked the
program, or the installation folder was moved. Reinstall the tool.

**Choose the source code folder in Settings first.** — COYPU Builder needs a source checkout (see
[Home and tools](02-home-and-tools.md#coypu-builder-from-a-source-checkout)), or the chosen folder is not a
COYPU Builder checkout.

**This Builder cannot open a project read-only yet…** — an older Builder would open the project for editing, so the
Launcher does not start it. Update the source code as Builder's manual describes (`git pull` and the steps after it).

**COYPU Builder did not tell its version within a minute.** — Builder loads its whole backend before it answers, and the
first time after a set-up takes longest. Try again.

**COYPU Builder did not tell its version.** — its backend does not run. Repeat the step of Builder's manual that sets it up.

**For your safety, the Launcher does not open this type of file.** — the Launcher opens only documents and
data in their default program, never programs or scripts. Open the file in Windows Explorer if you trust it.

**This address is not on the Launcher's list of allowed sites.** — the Launcher opens links only to known
sites (GitHub, the sources of the Academy). Copy the address into your browser if you trust it.

**Only COYPU Speed projects (.coypu) can be added to COYPU Karto.** — COYPU Karto reads only `.coypu` projects.

**A tool's new file does not appear on the Files screen.** Click **Load again**. The list shows only files inside
the workspace; save or export into the workspace folders, or open the file with **Open a file…**.

**COYPU Karto does not show a line I added.** The project needs the COYPU Karto dataset: the preview must say
**Contains the COYPU Karto dataset**. If it does not, open the project in COYPU Speed, run the calculation and save
it again. Then reload the data in COYPU Karto.

## Projects

| Message | What to do |
|---|---|
| **This folder is not the folder of a project (…).** | Choose the folder that holds `coypu-project.json`, not one above or below it. |
| **Somebody changed this in the meantime. The newest state is shown now; please try again.** | Look at the new state, then repeat your change. |
| **Two people changed this file at the same time** | Choose the change that counts (see [Projects](08-projects.md#working-together-in-one-folder)). |
| **The history of … is incomplete.** | The folder is probably still being synchronised. Wait, then click **Refresh**. If it stays, put the folder `history` back from a backup. |
| **The history of … is damaged** | A file in `history` was changed. Put it back from a backup. Until then the Launcher refuses changes. |
| **Files that do not match the history** | A recorded file was changed or deleted outside the Launcher. Put it back from a backup. |

## Reporting a problem

Report problems of the Launcher as an issue in the
[COYPU Launcher repository](https://github.com/surovskyjk/COYPU_Launcher/issues), problems of a tool in that
tool's repository. Describe what you did, what you expected and what happened, and add the Launcher version
(at the bottom right) and the Windows version.

Before you attach a screenshot or a file, remove what you would not publish: folder paths with your user
name, project data, personal data. Issues are public.

Report a security vulnerability privately, as [SECURITY.md](../../../SECURITY.md) describes — never in a
public issue.
