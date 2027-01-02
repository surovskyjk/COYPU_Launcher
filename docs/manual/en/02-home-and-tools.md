# 2 Home and tools

[Contents](index.md) · Previous: [Installation](01-installation.md) · Next: [Files](03-files.md)

The menu on the left leads to every screen: **Home**, **Tools**, **Projects**, **Files**, **Guides**, **Academy** and
**Data & folders**, and at its lower end **Settings**, **About** and the **Language**. In a window narrower than
1000 pixels only the drawings stay; point at one and it says its name.

The status bar at the bottom shows when the Launcher last checked for updates, your workspace (click it to open the
folder), which tools are running, and on the right the version of the Launcher with the
label **In development**; rest the pointer on it to read what that means.

## The home screen

![The home screen](../img/en/01-home.png)

### The railway map

The map shows the railway lines of Czechia that are in service, and in blue the lines of the projects on this computer.
It is part of the Launcher and works without the internet.

- **All lines** and **My lines** above the map choose what stands out: the whole network, or only the lines of your
  projects, also those abroad.
- **Search for a line, station or project** finds a line by its number or its name, a station or halt, and a project. It
  does not need the diacritics. Choose with the arrow keys and **Enter**, or with a click.
- **A click on a blue line opens its project.** When more projects lie at that place, the panel on the right lists them.
- A click on another line marks it and shows its number, its name and its length on the map. **New project…** then starts
  a project with the name of that line. Nothing is created before you confirm the window.
- The wheel and the buttons at the top right change the scale; drag the map to move it. Names of stations and halts
  appear as you come closer.

![A line without a project](../img/en/02-home-line.png)

The line of a project comes from its files: a LandXML alignment, or else a COYPU Feeder or COYPU Speed project. The
Launcher only reads them. If a line is missing, the panel on the right says why, for example that the project has no
alignment yet, or that the coordinate system of the file is one the Launcher does not know. It knows S-JTSK / Krovak East
North (EPSG:5514), UTM on ETRS89 or WGS 84, and geographic coordinates.

The lines, their numbers and the stations come from © OpenStreetMap contributors and are simplified. A number or a name
can differ from the newest timetable. **Do not take lengths or positions for a design from this map.**

### The last project

The panel on the right shows the project you opened last:

- **the alignment strip**: the curvature of the track, right curves above the line and left curves below it, with the
  stations as rings,
- **the way from the alignment to the model**: **Track alignment**, **Cant, speed and running time** and **3D model**,
  each with its newest revision. A step whose source has a newer revision says **Out of date**. Click a step to open its
  file in the project,
- **Checks beside the model**: **Affected land** (COYPU Cadastre) and **Substructure and superstructure** (COYPU
  Designer, which is not released yet).

**Open the project** opens it, **Another project…** leads to the list of [projects](08-projects.md). A guide you have
begun stands below. Without a project, the panel offers **New project…**, **Open a project…** and the guide
*First steps*.

### The tools

The bar below the map holds the tools in the order in which they hand data to each other, **From the map to the model**:
COYPU Feeder, COYPU Speed, COYPU Karto and COYPU Builder. **Checks beside the model** are COYPU Cadastre and COYPU
Designer. **Start** starts a tool, and the name of a tool, **Install** and
**Update to &lt;version&gt;** lead to it on the **Tools** screen. Every tool is marked **In development**: its functions,
files and results may still change.

If automatic update checks are off and the Launcher has no release information yet, the home screen shows
**Automatic update checks are off.** with a **Check for updates** button.

## The Tools screen

![The Tools screen](../img/en/03-tools.png)

The **Tools** screen lists every tool, in the order of the work: **From the map to the model** and
**Checks beside the model**.
**Check for updates** at the top right asks GitHub for the newest release of every tool (and of the
Launcher); the status bar shows when that happened.

Every tool is one row: its name with the label **In development**, what it does, its state, and the button for
what you can do now. The state of an installed tool is its version, and when a newer release exists,
**Update to &lt;version&gt;** stands under it, so the tool can still be started without the update. These states exist:

| State | Meaning |
|---|---|
| **Version &lt;version&gt;** | Installed and ready to start. |
| **No published checksum** | Installed from a file that the Launcher could not compare with a published checksum. |
| **Running** | The tool is running (started from the Launcher). |
| **Not installed** | A release exists; click **Install**. |
| **Not checked** | The Launcher has not asked GitHub yet; click **Check**. |
| **Cannot check now** | Too many requests to GitHub from your network this hour; try later. |
| **Check failed** | GitHub could not be reached; click **Check** to try again, or see [Troubleshooting](07-troubleshooting.md). |
| **Not public yet** | The program is private for now; the Launcher cannot download it. |
| **No release yet** | The tool has no published release. Developers run COYPU Builder from source. |
| **From source code** | COYPU Builder is started from a source checkout you chose. |
| **Not released yet** | Announced, not available (COYPU Designer). |

The arrow at the end of a row unfolds the details: what the tool does, the installed version and the newest release
with their dates and checksum, and the less frequent commands: **Manual** (the tool's manual on GitHub, in English or
Czech according to the interface language), **Source code**, **Release page**, **Install from a downloaded file…**,
**Installation folder** and **Uninstall**. **Release notes** unfold the notes of the newest release. The details of
several tools can be open at once.

A command that is not available now is grey; rest the pointer on it to see why.

### Install a tool

1. Click **Check for updates** (once; with automatic checks on, the Launcher does this at start).
2. Click **Install** next to the tool.
3. The progress bar shows **Downloading**, **Verifying checksum…** and **Unpacking…**, then **Installed**.

Before unpacking, the Launcher compares the SHA-256 checksum of the downloaded package with the checksum
GitHub publishes for that release file. If they differ, or GitHub publishes no checksum, the package is not
installed. Archives are also checked for entries that would write outside the installation folder.

Every version goes into its own folder (`Tools\<tool>\<version>`), so an update never overwrites the running
version.

### Start a tool

Click **Start**. While a tool is running, its state is **Running**, and the Launcher will not update or
uninstall it — close the tool first.

- **COYPU Karto** and **COYPU Cadastre** run in a console window: *This tool runs in a console window;
  closing that window stops it.* COYPU Karto then opens its interface in an app window of your browser.
- The Launcher starts COYPU Karto with its data and export folders inside your workspace, and
  COYPU Cadastre with its data folder inside your workspace (see [Data and folders](05-data-and-folders.md)).

### Update a tool

When a newer release exists, the home screen and the **Tools** screen show it. On the **Tools** screen click
**Update to &lt;version&gt;** under the version. The new version is installed next to the old one and becomes active. COYPU Speed's own
`config` and `vehicles` folders and COYPU Karto's local configuration and data are carried over to the new
version.

### Go back to the previous version

With **Settings → Keep the previous version of each tool, so that you can go back to it** on (the default), the Launcher keeps
the version you updated from. The details of the tool then list **Installed versions**; click **Use this version** next to
the one you want. Older versions are removed automatically.

### Install from a downloaded file

![The unfolded details of a tool](../img/en/04-tool-details.png)

**Install from a downloaded file…** installs a package you already have — for example a tool whose
program is not public yet, or a computer without internet access.

1. Unfold the details of the tool, click **Install from a downloaded file…** and choose the package (`.zip`, or `COYPU.exe` for COYPU Speed).
2. The Launcher computes the file's SHA-256 checksum and shows one of three results:
   - *The file matches the checksum GitHub publishes for …* — the package is genuine; click **Install**.
   - *The Launcher cannot compare this file with a published checksum* — there is no release information,
     or the program is not public. Install it only if you trust where it came from:
     **Install unverified package**. The row of the tool then says **No published checksum**.
   - *The file does not match the published checksum.* — the file was changed or damaged. It cannot be
     installed.
3. The Launcher also checks that the file is a package of that tool.

`COYPU.exe` does not say its version. If the Launcher cannot find it out, the Launcher shows a name made from the
checksum, for example `file-1a2b3c4d`.

### Uninstall a tool

Unfold the details of the tool, click **Uninstall** and confirm. The program files are deleted; *your projects in the workspace
stay where they are*. Settings the tool keeps itself (for example COYPU Feeder's settings in
`%APPDATA%\COYPU Feeder`) stay too; they are listed on the **Data & folders** screen.

COYPU Speed keeps its presets, shortcuts and vehicle catalogue in its installation folder, so **they are deleted with
it**. The dialog names these folders. If you want to keep them, copy them first (**Installation folder**).

### COYPU Builder from a source checkout

COYPU Builder has no installable release yet. Developers run it from a git checkout of its repository (see
its manual). To let the Launcher start it:

1. Prepare the checkout as its manual describes, including the Godot editor in `tools\godot`.
2. In the row of COYPU Builder click **Choose the folder…** (or use **Settings → Source code of COYPU Builder → Change…**) and choose the checkout folder. It must contain `client\project.godot` and the Godot
   editor (`tools\godot\Godot_v…_win64.exe`); otherwise **Start** reports that no usable checkout is set.
3. **Start** now runs the Builder client from that folder, and **Open in COYPU Builder** on the **Files**
   screen opens LandXML, `.coypu` and `.coypub` files in it.

**Show version** in its details asks Builder which build it is. Then **Version 0.1.424**, for example, stands in its row and on the
home screen, and the details also show the commit. The number rises with every change of Builder. The Launcher starts Builder's own
program for this, without network, so it asks only when you click, and it may take up to a minute. After you update the
source code, click again. *Version not known* means that Builder cannot tell its build, for example in a copy without git. *Its
backend is not set up…* means that a step of its manual is missing.

**Forget the folder** in its details removes the link; the folder itself is not touched.

### COYPU Designer

COYPU Designer, the tool for the design and assessment of the railway substructure and superstructure, is being prepared. It is
listed with **Not released yet**; it will appear as a normal tool when it is released.

### COYPU Cadastre

COYPU Cadastre is a tool for railway, tram and road designers: it finds the parcels of the
Czech cadastre that a construction touches. The program is not public yet, so its state is **Not public
yet**; a package you received can be installed with **Install from a downloaded file…**. Once it
is public, the Launcher installs and updates it like the other tools.
