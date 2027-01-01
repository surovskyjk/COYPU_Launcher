# 1 Installation

[Contents](index.md) · Next: [Home and tools](02-home-and-tools.md)

## Requirements

- Windows 10 or Windows 11, 64-bit.
- Microsoft Edge WebView2 Runtime. It is part of current Windows; if it is missing, the installer downloads
  it from Microsoft.
- An internet connection to download the tools and check for updates. Without one, the launcher still
  starts tools that are already installed, previews files and shows the guides and the Academy, and it
  can install a tool package you copied to the computer.
- No administrator rights. The launcher and the tools it installs are installed for your user account only.

## Download and check the installer

1. Open the [releases of COYPU Launcher](https://github.com/surovskyjk/COYPU_Launcher/releases) and
   download two files of the newest release:
   - `COYPU-Launcher-<version>-setup-x64.exe` — the installer,
   - `SHA256SUMS` — the checksums of the release.
2. Recommended: check that the installer is the file that was published. Open PowerShell in the download
   folder and run

   ```powershell
   Get-FileHash .\COYPU-Launcher-<version>-setup-x64.exe -Algorithm SHA256
   ```

   Compare the printed hash with the line for the installer in `SHA256SUMS` (upper or lower case does not
   matter). If they differ, delete the file and do not run it.

## Install

1. Run the installer and choose the installer language (Czech, English or German).
2. Confirm the installation folder. The default is `%LOCALAPPDATA%\COYPU Launcher`.
3. The installer is not code-signed yet, so Windows SmartScreen may show **Windows protected your PC**.
   Click **More info**, check that the file name is the one you downloaded, then click **Run anyway**.
4. When the installer finishes, start **COYPU Launcher** from the Start menu.

## The first start

At the first start the launcher shows a welcome dialog. Nothing is sent anywhere before you confirm it.

![The welcome dialog at the first start](../img/en/00-first-start.png)

1. **Choose your language** — Czech, English or German. The launcher suggests the language of Windows.
   You can change it at any time with the **Language** list at the lower end of the menu on the left.
2. **Your data stays with you** — a short privacy summary. **Privacy notice** opens the full text.
3. **Check for new releases automatically when the launcher starts** — off by default. Leave it off and
   the launcher contacts GitHub only when you click **Check for updates**; turn it on to check at every
   start. The check is an anonymous HTTPS request to GitHub; see
   [Settings and privacy](06-settings-and-privacy.md).
4. **Your COYPU workspace** — the folder where the inputs and outputs of all tools meet. The default is
   `Documents\COYPU`. **Change…** picks another folder; you can also change it later in
   **Data & folders**.
5. Click **Start**. The launcher creates the workspace folders (see [Data and folders](05-data-and-folders.md))
   and opens the home screen.

## Where the launcher keeps its data

| What | Where (default) |
|---|---|
| The program (installed by the installer) | `%LOCALAPPDATA%\COYPU Launcher` |
| Settings (`settings.json`) | `%APPDATA%\COYPU Launcher` |
| Installed tools, one folder per tool and version | `%LOCALAPPDATA%\COYPU Launcher\Tools` |
| List of installed tools (`installed.json`), cached release information (`releases.json`) | `%LOCALAPPDATA%\COYPU Launcher` |
| Downloaded packages | `%LOCALAPPDATA%\COYPU Launcher\Downloads` |
| Window data of the built-in web view | `%LOCALAPPDATA%\io.github.surovskyjk.coypu-launcher` |
| Your work | the workspace, by default `Documents\COYPU` |

The workspace, the installed tools and the downloaded packages are listed, with their sizes, on the **Data & folders** screen.

## Updating the launcher

When update checks are on (or after you click **Check for updates**), the home screen shows
**COYPU Launcher &lt;version&gt; is available.** with a **Release page** button. Download the new installer
from that page, check it as described above and run it. It replaces the program; your settings, the
installed tools and the workspace stay as they are.

## Removing the launcher

The Windows uninstaller removes only the program files. Installed tools, the launcher's settings and temporary data
and your workspace stay on the disk. To remove everything the launcher stored:

1. In the launcher, open **Settings** and click **Remove launcher data…**. In the dialog, tick **Also
   uninstall every tool installed by the launcher** and confirm with **Remove launcher data**. The workspace
   is never touched.
2. Uninstall **COYPU Launcher** in **Windows Settings → Apps → Installed apps**. In the uninstaller, tick
   **Delete the application data** to remove the web view data as well.
3. If you want to, delete the workspace folder yourself — it holds your own projects.
