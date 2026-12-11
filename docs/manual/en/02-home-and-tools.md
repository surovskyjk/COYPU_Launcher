# 2 Home and tools

[Contents](index.md) · Previous: [Installation](01-installation.md) · Next: [Files](03-files.md)

The sidebar on the left leads to every screen: **Home**, **Tools**, **Files**, **Guides**, **Academy**,
**References**, **Data & folders**, and at the bottom **Settings** and **About**. Below them are the language switch
**CS / EN / DE** and the version of the launcher.

## The home screen

![The home screen](../img/en/01-home.png)

The top of the home screen shows the Czech railway network drawn from ČÚZK Data200 open data: main lines
in bold, branch lines thin, with marks for lines with two or more tracks, electrified lines and narrow
gauge (see the legend under the map). Move the pointer over the map to see station names; click a station
to dispatch a train from it. **Map data** under the map opens ČÚZK's terms of use.

The buttons above the map switch its view. **Network** shows the lines as described above; each tool's
button shows what that tool does with a line:

| View | What the map shows |
|---|---|
| **Feeder** | The vertices of the line polylines, which COYPU Feeder fits an alignment to |
| **COYPU** | Traction: electrified and non-electrified lines |
| **Karto** | The approximate distance along the rails from Praha hl. n., in five bands |
| **Builder** | Sleepers along the main lines |
| **Designer** | A 20 km survey grid (COYPU Designer is planned) |
| **TrackDesignUtility** | A corridor along a line, whose land parcels the tool finds |

The buttons next to the map lead to the most common tasks:

- **Get the tools** opens the **Tools** screen,
- **Follow the guide** opens the guide *From OpenStreetMap to a travel-time map*,
- **Preview a file** opens the **Files** screen.

If animations bother you, choose **Reduced** or **Off** under **Settings → Animations**. With **Follow the
system setting** the launcher reduces them when Windows has *Animation effects* turned off
(**Settings → Accessibility → Visual effects**).

### Departures

![The departure board and the chain](../img/en/02-home-board.png)

Below the map, the **Departures** board lists the tools like trains on a station board. The **Train**
column gives each tool a train category and number (Os, R, Ex, Sp, Nex, Mn) for orientation only, the
**Version** column shows the installed version, and **Remark** shows its state:

| Remark | Meaning |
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

**Start** on the board starts the tool; **Install** and a click on a row open the **Tools** screen.

### The chain

**The chain** shows how the tools hand data to each other: OSM data → COYPU Feeder → LandXML → COYPU →
`.coypu` → COYPU Karto → map, with branches LandXML and `.coypu` → COYPU Builder → 3D model, LandXML →
COYPU Designer → substructure, and LandXML → TrackDesignUtility → land parcels. Move the pointer over a tool,
on the board or in the chain, and the map at the top switches to that tool's view until you move away. Click a tool in the chain to open the
**Tools** screen.

If automatic update checks are off and the launcher has no release information yet, the header of the
**Departures** board shows **Automatic update checks are off.** with a **Check for updates** button.

## The Tools screen

![The Tools screen](../img/en/03-tools.png)

The **Tools** screen has a card for every tool, in two groups: **COYPU chain** and **Companion tools**.
**Check for updates** at the top right asks GitHub for the newest release of every tool (and of the
launcher); **Last checked** shows when that happened.

A card shows what the tool does, the installed version (**Installed 1.3.0 · checksum verified**), the newest
release (**Latest 1.3.0 · published 10 Oct 2026**) and the buttons for what you can do now. Under them are
links: **Manual** (the tool's manual on GitHub, in English or Czech according to the interface language),
**Source code**, **Release page**, **Installation folder** and **Uninstall**. **Release notes** unfold the
notes of the newest release.

### Install a tool

1. Click **Check for updates** (once; with automatic checks on, the launcher does this at start).
2. On the tool's card click **Install**.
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

When a newer release exists, the card and the departure board show **Update &lt;version&gt;**. Click
**Update to &lt;version&gt;**. The new version is installed next to the old one and becomes active. COYPU's own
`config` and `vehicles` folders and COYPU Karto's local configuration and data are carried over to the new
version.

### Go back to the previous version

With **Settings → Keep the previous version of each tool for rollback** on (the default), the launcher keeps
the version you updated from. The card then lists **Installed versions**; click **Use this version** next to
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
     **Install unverified package**. The card then says **installed without a published checksum**.
   - *The file does NOT match the published checksum.* — the file was changed or damaged. It cannot be
     installed.
3. The launcher also checks that the file is a package of that tool.

### Uninstall a tool

Click **Uninstall** on the card and confirm. The program files are deleted; *your projects in the workspace
stay where they are*. Settings the tool keeps itself (for example COYPU Feeder's settings in
`%APPDATA%\COYPU Feeder`) stay too; they are listed on the **Data & folders** screen.

### COYPU Builder from a source checkout

COYPU Builder has no installable release yet. Developers run it from a git checkout of its repository (see
its manual). To let the launcher start it:

1. Prepare the checkout as its manual describes, including the Godot editor in `tools\godot`.
2. On the COYPU Builder card click **Use source checkout…** (or use **Settings → COYPU Builder source
   checkout → Change…**) and choose the checkout folder. It must contain `client\project.godot` and the Godot
   editor (`tools\godot\Godot_v…_win64.exe`); otherwise **Start** reports that no usable checkout is set.
3. **Start** now runs the Builder client from that folder, and **Open in COYPU Builder** on the **Files**
   screen opens LandXML, `.coypu` and `.coypub` files in it.

**Forget checkout** removes the link; the folder itself is not touched.

### COYPU Designer

COYPU Designer, the tool for designing and analysing the railway substructure, is being prepared. Its card is
greyed out with **Coming soon**; it will appear as a normal tool when it is released.

### TrackDesignUtility

TrackDesignUtility is a companion tool for railway, tram and road designers: it finds the parcels of the
Czech cadastre that a construction touches. Its repository is not public yet, so the card shows **Not public
yet**; a package you received can be installed with **Install from a downloaded file…**. Once the repository
is public, the launcher installs and updates it like the other tools.
