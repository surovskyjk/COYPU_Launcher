# 5 Data and folders

[Contents](index.md) · Previous: [Guides and Academy](04-guides-and-academy.md) · Next: [Settings and privacy](06-settings-and-privacy.md)

![The Data & folders screen](../img/en/16-folders.png)

The **Data & folders** screen shows where the tools keep your work, their programs and their own data, with
the size and number of files of every folder. Next to each folder, the buttons **Open folder** (opens it in
Windows Explorer) and **Copy path** (copies the path to the clipboard) help you find it.

## The workspace

The workspace is the one folder where the inputs and outputs of all tools meet. The default is
`Documents\COYPU`. The Launcher creates these folders in it:

| Folder | Contents |
|---|---|
| `Feeder\` | LandXML alignments, `.coypuf` projects and station CSV files from COYPU Feeder |
| `COYPU\` | `.coypu` projects and reports from COYPU Speed |
| `Karto\Data\CZ\` | `.coypu` projects COYPU Karto draws on its map |
| `Karto\Exports\` | PDF, PNG and HTML maps exported by COYPU Karto |
| `Builder\` | COYPU Builder documents |
| `TrackDesignUtility\` | the data folder of COYPU Cadastre |

It also writes a short `README.txt` describing these folders, and `Karto\karto.local.json`, the local
configuration that tells COYPU Karto to use `Karto\Data\CZ` and `Karto\Exports`. The Launcher writes that file
only when it does not exist yet; if you change the folders inside COYPU Karto, the Launcher follows your
choice (for example for **Add to COYPU Karto**).

The tools do not have to save into the workspace, but the Launcher lists only files there on the **Files**
screen, and the guides refer to these folders. In each tool, choose the matching workspace folder when you
save or export.

The Launcher only reads the workspace. It writes there only when you ask: when it creates the folders above,
when you add a project to COYPU Karto, and when you
work with a [project](08-projects.md) that lies there (by default in `Projects\`). Your files stay there when a tool is updated or uninstalled, and
even when you remove the Launcher's data.

- **Create workspace folders** creates any of the folders above that are missing.
- **Change workspace…** chooses another folder. Files are not moved; move them yourself if you want them in
  the new place, then click **Create workspace folders**.

## Installed tools

| Folder | Contents |
|---|---|
| **Tools folder** | All tools installed by the Launcher, `Tools\<tool>\<version>`. Default `%LOCALAPPDATA%\COYPU Launcher\Tools`. |
| **Downloaded packages** | Packages the Launcher is downloading. The bin icon (**Delete downloaded packages**) deletes them. |
| one line per tool | The folder of the active version of each installed tool. |

These are program files, and the Launcher can install them again. Use **Uninstall** on the **Tools** screen
rather than deleting them by hand, so that the Launcher's list stays correct. COYPU Speed and COYPU Karto also keep
files of their own here, see [Tool data](#tool-data).

**Change tools folder…** moves future installations to another folder, for example to another drive. It is
available only when no tool is installed; uninstall all tools first. Choose an empty folder. The Launcher
refuses a folder that holds the workspace, because it deletes files there when it uninstalls a tool.

## Tool data

Settings and temporary data the tools write themselves, outside the workspace:

| Folder | Contents |
|---|---|
| **Feeder: Czech line list and settings** | `%APPDATA%\COYPU Feeder` |
| **COYPU Speed: presets, shortcuts, recovery** | the `config` folder inside COYPU Speed's installation |
| **COYPU Speed: vehicle catalogue** | the `vehicles` folder inside COYPU Speed's installation |
| **Karto: app window profile** | `%LOCALAPPDATA%\COYPU Karto`, the browser profile of COYPU Karto's app window |

COYPU Speed keeps its configuration and vehicles inside its installation folder; the Launcher copies both folders to
every new version when it updates COYPU Speed, so your presets and vehicles survive an update. The same happens
with COYPU Karto's local configuration and data inside its installation.

**Uninstalling COYPU Speed deletes its `config` and `vehicles` folders**, because they lie in its installation. The
same holds for what COYPU Karto keeps in its installation. If you want to keep these files, copy them first:
**Installation folder** under the tool on the **Tools** screen opens the place. The Launcher never deletes tool data that lies
elsewhere. To reset a tool completely, close it and delete its data folder yourself.
