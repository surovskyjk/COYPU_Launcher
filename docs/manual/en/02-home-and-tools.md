# 2 Home and tools

[Contents](index.md) · Previous: [Installation](01-installation.md) · Next: [Files](03-files.md)

The tabs at the top lead to every screen: **Home**, **Tools**, **Projects**, **Files**, **Guides**, **Academy**
and **Data & folders**, and on the right **Settings** and **About**. Below the tabs every screen has a bar with its
name and its commands.

The status bar at the bottom shows your workspace (click it to open the folder), when the launcher last checked for
updates and which tools are running. On its right are the language switch **CS / EN / DE** and the version of the
launcher.

## The home screen

![The home screen](../img/en/01-home.png)

The commands at the top right lead to the most common tasks:

- **Install tools** opens the **Tools** screen,
- **Preview a file** opens the **Files** screen,
- **Follow the guide** opens the guide *From OpenStreetMap to a travel-time map*.

### Tools

The table lists the tools. The **Version** column shows the installed version, and **State** says what you can do
with the tool:

| State | Meaning |
|---|---|
| **Ready** | Installed and ready to start. |
| **Update &lt;version&gt;** | A newer release is available. |
| **Running** | The tool is running (started from the launcher). |
| **Not installed** | A release exists; click **Install**. |
| **Not checked** | The launcher has not asked GitHub yet; click **Check for updates**. |
| **GitHub limit reached** | Too many anonymous requests from your network this hour; try later. |
| **Check failed** | GitHub could not be reached; see [Troubleshooting](07-troubleshooting.md). |
| **Not public yet** | The repository is private for now; the launcher cannot download it. |
| **No release yet** | The repository has no published release. |
| **In development** | No installable release; developers run it from source (COYPU Builder). |
| **Source checkout** | COYPU Builder is started from a source checkout you chose. |
| **Coming soon** | Announced, not available (COYPU Designer). |

**Start** starts the tool; **Install** and a click on a row open the **Tools** screen.

### Railway network

![What COYPU Karto does to the network](../img/en/02-home-network.png)

The map shows the main lines of the Czech railway network with running trains. Point at a tool, in the table or in
the chain below, and the map shows what that tool does to a line: COYPU Karto, for example, draws travel times from
Praha. Move the pointer over the map to see the names of the stations; click a station to send a train from it.

If animations bother you, choose **Reduced** or **Off** under **Settings → Animations**. With **Follow the
system setting** the launcher reduces them when Windows has *Animation effects* turned off
(**Settings → Accessibility → Visual effects**).

### The chain

**From OpenStreetMap to a map and a 3D model** shows how the tools hand data to each other: OSM data → COYPU
Feeder → LandXML → COYPU → `.coypu` → COYPU Karto → map, with COYPU Builder (3D model), COYPU Designer
(substructure) and TrackDesignUtility (land parcels) branching off. Click a tool in the chain to open the **Tools**
screen.

If automatic update checks are off and the launcher has no release information yet, the home screen shows
**Automatic update checks are off.** with a **Check for updates** button.

## The Tools screen

![The Tools screen](../img/en/03-tools.png)

The **Tools** screen lists every tool, in two groups: **COYPU chain** and **Companion tools**.
**Check for updates** at the top right asks GitHub for the newest release of every tool (and of the
launcher); the status bar shows when that happened.

Every tool has what it does on the left, its state in the middle, with the installed version (**Installed 1.3.0,
checksum verified**) and the newest release (**Latest 1.3.0, published 10 Oct 2026**), and the button for what you
can do now on the right. Under the description are links: **Manual** (the tool's manual on GitHub, in English or
Czech according to the interface language), **Source code**, **Release page**, **Install from a downloaded file…**,
**Installation folder** and **Uninstall**. **Release notes** unfold the notes of the newest release.

### Install a tool

1. Click **Check for updates** (once; with automatic checks on, the launcher does this at start).
2. Click **Install** next to the tool.
3. The progress bar shows **Downloading**, **Verifying checksum…** and **Unpacking…**, then **Installed**.

Before unpacking, the launcher compares the SHA-256 checksum of the downloaded package with the checksum
GitHub publishes for that release file. If they differ, or GitHub publishes no checksum, the package is not
installed. Archives are also checked for entries that would write outside the installation folder.

Every version goes into its own folder (`Tools\<tool>\<version>`), so an update never overwrites the running
version.

### Start a tool

Click **Start**. While a tool is running, its state is **Running**, and the launcher will not update or
uninstall it — close the tool first.

- **COYPU Karto** and **TrackDesignUtility** run in a console window: *This tool runs in a console window;
  closing that window stops it.* COYPU Karto then opens its interface in an app window of your browser.
- The launcher starts COYPU Karto with its data and export folders inside your workspace, and
  TrackDesignUtility with its data folder inside your workspace (see [Data and folders](05-data-and-folders.md)).

### Update a tool

When a newer release exists, the home screen and the **Tools** screen show **Update &lt;version&gt;**. Click
**Update to &lt;version&gt;**. The new version is installed next to the old one and becomes active. COYPU's own
`config` and `vehicles` folders and COYPU Karto's local configuration and data are carried over to the new
version.

### Go back to the previous version

With **Settings → Keep the previous version of each tool for rollback** on (the default), the launcher keeps
the version you updated from. The **Tools** screen then lists **Installed versions**; click **Use this version** next to
the one you want. Older versions are removed automatically.

### Install from a downloaded file

![Companion tools and tools without a public release](../img/en/04-tools-companions.png)

**Install from a downloaded file…** installs a package you already have — for example a tool whose
repository is not public yet, or a computer without internet access.

1. Click **Install from a downloaded file…** and choose the package (`.zip`, or `COYPU.exe` for COYPU).
2. The launcher computes the file's SHA-256 checksum and shows one of three results:
   - *The file matches the checksum GitHub publishes for …* — the package is genuine; click **Install**.
   - *The launcher cannot compare this file with a published checksum* — there is no release information,
     or the repository is not public. Install it only if you trust where it came from:
     **Install unverified package**. The **Tools** screen then says **installed without a published checksum**.
   - *The file does NOT match the published checksum.* — the file was changed or damaged. It cannot be
     installed.
3. The launcher also checks that the file is a package of that tool.

`COYPU.exe` does not say its version. If the launcher cannot find it out, the launcher shows a name made from the
checksum, for example `file-1a2b3c4d`.

### Uninstall a tool

Click **Uninstall** under the tool and confirm. The program files are deleted; *your projects in the workspace
stay where they are*. Settings the tool keeps itself (for example COYPU Feeder's settings in
`%APPDATA%\COYPU Feeder`) stay too; they are listed on the **Data & folders** screen.

COYPU keeps its presets, shortcuts and vehicle catalogue in its installation folder, so **they are deleted with
it**. The dialog names these folders. If you want to keep them, copy them first (**Installation folder**).

### COYPU Builder from a source checkout

COYPU Builder has no installable release yet. Developers run it from a git checkout of its repository (see
its manual). To let the launcher start it:

1. Prepare the checkout as its manual describes, including the Godot editor in `tools\godot`.
2. Next to COYPU Builder click **Use source checkout…** (or use **Settings → COYPU Builder source
   checkout → Change…**) and choose the checkout folder. It must contain `client\project.godot` and the Godot
   editor (`tools\godot\Godot_v…_win64.exe`); otherwise **Start** reports that no usable checkout is set.
3. **Start** now runs the Builder client from that folder, and **Open in COYPU Builder** on the **Files**
   screen opens LandXML, `.coypu` and `.coypub` files in it.

**Show version** asks Builder which build it is and shows, for example, **Version 0.1.424, commit 1a2b3c4d**. The number
rises with every change of Builder. The launcher starts Builder's own program for this, without network, so it asks only
when you click; after you update the checkout, click again. *Version not known* means that Builder cannot tell its build,
for example in a copy without git. *Its backend is not set up…* means that a step of its manual is missing.

**Forget checkout** removes the link; the folder itself is not touched.

### COYPU Designer

COYPU Designer, the tool for designing and analysing the railway substructure, is being prepared. It is
listed with **Coming soon**; it will appear as a normal tool when it is released.

### TrackDesignUtility

TrackDesignUtility is a companion tool for railway, tram and road designers: it finds the parcels of the
Czech cadastre that a construction touches. Its repository is not public yet, so its state is **Not public
yet**; a package you received can be installed with **Install from a downloaded file…**. Once the repository
is public, the launcher installs and updates it like the other tools.
