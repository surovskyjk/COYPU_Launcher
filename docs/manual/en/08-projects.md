# 8 Projects

[Contents](index.md) · Previous: [Troubleshooting](07-troubleshooting.md)

The **Projects** screen keeps the files of a project in one folder, with a state, a revision and a history. It
supports work by ISO 19650. The folder can lie on your computer or on a shared drive. There is no server and no
account, and the Launcher sends nothing anywhere.

The Launcher only keeps the record. It does not judge whether your organisation or your project meets the
standard.

![The list of projects](../img/en/19-projects.png)

## Your name in the history

Before the first change the Launcher asks for your name and writes it into the history of every project you change.
You can change it on the **Projects** screen, under **Your name in the history**; earlier entries keep the earlier
name.

- Everyone who can read the project folder can read the name, and **it cannot be removed later**. Initials or
  a role, for example `AB, design`, are enough.
- The Launcher has no accounts. A name is a statement, **not a proof of identity**. If you need proof of who
  approved something, use an electronic signature outside the Launcher.

## Create or open a project

**New project…** asks for:

- **Project name** — it also becomes the name of the folder;
- **Project code** — a short code, the first part of the names if the pattern uses it;
- **Description** — optional;
- **Naming pattern** — how the files are named, see below;
- **Create in** — the folder that will hold the project folder. The default is `Projects` in your workspace;
  choose a shared drive if you work with others.

**Open a project…** opens the folder of an existing project, for example one that a colleague created. The list
shows the projects you opened last. **Remove from the list** removes only the line; the folder stays.

### The naming pattern

The default is `{project}-{discipline}-{type}-{number:4}`, which gives names such as `KRN-TRK-ALI-0001`.

- A field in curly brackets takes letters and digits; `{field:4}` takes exactly four.
- `{project}` is the project code. `{number}` takes digits, and the Launcher offers the next free one.
- Between the fields stand `-`, `_` or `.`.

**Project details…** changes the pattern later. It then applies to new files; existing names stay.

## Add a file

1. Click **Add a file…** and choose the file: LandXML, `.coypu`, `.coypuf`, `.coypub`, IFC, CSV, JSON, PDF, DXF,
   images, Excel, Word and others the Launcher knows. Programs and scripts are refused.
2. Fill in the fields of the name, the **Title** and the **Author** (the person responsible for the content).
3. Under **Made from**, tick the files it was made from. For a COYPU Builder document the Launcher finds those whose
   content it knows and ticks them for you.
4. Click **Add to the project**.

**Your original file stays where it is and is never changed.** The project gets a copy, the **working file**, and
a second copy that records the version `P01.01`. If Windows marked the file as one from the internet, the copies have the
mark too, so Word or Excel may open them in Protected View.

![A file of the project](../img/en/20-project-file.png)

## States and revisions

| State | Revision | Meaning |
|---|---|---|
| **Work in progress** | `P01.01`, `P01.02`… | only for its author |
| **Shared** | `P01`, `P02`… | checked and shared with the project team |
| **Published** | `C01`, `C02`… | approved for use |
| **Archived** | keeps its own | replaced by a newer shared or published revision |

A file can be in several states at once: you work on `P02.01` while `C01` is the published one.

- **Open in COYPU Builder** (LandXML, `.coypu`, `.coypub`) starts COYPU Builder with the working file. It needs the
  source checkout (see [Home and tools](02-home-and-tools.md#coypu-builder-from-a-source-checkout)). Open the file
  from other tools with **Show in folder**. Always work on the working file, in the folder `wip`.
- **Record a version…** keeps the present content of the working file as the next work-in-progress version. With
  **Another file…** you take a new export instead; the earlier working file stays in the folder `earlier`.
- **Share…** makes a shared revision from the newest work-in-progress version.
- **Publish…** makes a published revision from the newest shared one.
- **Edit details…** changes the title, the author and the description.
- **Rename…** gives the file another name. It is there until the file is shared; after that others may refer to the name.

### The check and the approval

![Sharing a file](../img/en/21-project-share.png)

Before it shares or publishes, the Launcher checks the file. An error stops you, for example a recorded file whose
SHA-256 no longer matches. A warning must be ticked if you accept it, and it is then kept in the history: a source
has a newer revision or was never shared, the working file has unrecorded changes or is open in COYPU Builder, or a
COYPU Builder project links files outside itself. Put those files into the project in COYPU Builder first (**Embed** or
**Pack project…**), because only the `.coypub` itself is recorded.

**Suitability** is a short code that says what the revision may be used for. The Launcher suggests usual ones
(`S1` to `S4`, `A1`, `B1`) and takes any code your project agreed on. **Checked by** and **Approved by** take the
name of the person who did it.

## What is out of date

**Out of date** marks a file when something it was made from has a newer revision, for example a 3D model made from
the alignment `P01` after `P02` was shared. **A source is out of date** means that the change is further back in the
chain. A colleague's work in progress does not mark a file that was made from a shared revision. Above the
details of the file you see which source has changed. The Launcher only shows this; you decide what to make again.

## Versions, history and checksums

The table **Versions** lists every recorded version with its state, date, people, note and SHA-256; click the
checksum to copy it. The folder icon shows the file. For a COYPU Builder project, the icon of a model opens that version in
Builder, read-only: the Launcher first compares the file with its SHA-256 and makes sure it is marked read-only. **History**
lists every change. Nothing in it can be changed or deleted in the Launcher.

**Check files** compares every recorded file with its SHA-256 in the history. If a file is missing or changed, put it
back from a backup. If a file cannot be read, close the program that has it open and check again.

## Working together in one folder

Put the project on a shared drive; each person opens it with **Open a project…**. The Launcher uses no lock that
could stay behind, and nobody overwrites anybody's record:

- If somebody changed the file since you loaded it, your change is refused and the newest state is shown. Try
  again.
- If two changes arrive at the same moment, or from two computers that were not connected, the file is marked
  **Conflict**. Both changes are shown and both files are kept. Choose **Use this change**; the versions of the
  other are marked **set aside**.

![A conflict](../img/en/22-project-conflict.png)

If two people add files while they are not connected, both files can get the same name. The Launcher then shows a message,
and neither can be shared until you open one of them and click **Rename…**.

After you resolve a conflict, look at the **working file**: it can still hold the content of the other person.

The working file itself is an ordinary file. The Launcher shows when COYPU Builder has it open, and does not replace it
until Builder has closed it. For the other tools, agree who works on it. Builder marks an open file with a small file with
the ending `.lock` beside it. If that file stays behind from another computer and nobody has the project open there,
delete it.

The folder may also be synchronised by a cloud client. Changes then arrive later, so conflicts are more likely. Wait
until the synchronisation finishes if the Launcher says that the history is incomplete.

## Handing files over: transmittals

![A transmittal](../img/en/23-project-transmittal.png)

A transmittal records what you gave to whom and why. The Launcher prepares it and **sends nothing**.

1. Under **Transmittals** click **New transmittal…**.
2. Tick the files. The newest shared and published revisions are offered. Fill in **To** and **Purpose**.
3. The Launcher puts copies into a new folder, with a list to read or print (`transmittal.html`), a list for programs
   (`transmittal.json`) and, if you leave the tick, a ZIP. The list is in the language the Launcher has at that moment.
4. **Show in folder** leads you to the ZIP. Hand it over yourself, for example by e-mail.
5. When the other side confirms, click **Note a confirmation…**.

If a newer revision of a file is shared later, the transmittal shows it next to the file, so you know whom to inform.

### Files you received

1. Unpack a ZIP first.
2. Open your project, click **Check received files…** and choose the folder with `transmittal.json`.
3. The Launcher compares every file with the checksum in the list. Ask again for a file that is changed or missing. If a
   file cannot be read, close the program that has it open and check again. A refused name leads to another folder,
   hides characters or appears twice in the list; do not use such a file before you have asked the sender.
4. **Add…** copies a file into your project under your own naming pattern. Where it came from is written into the note.
   If your project already has an earlier revision of the same file, use **Record a version…** and **Another file…** there
   instead.

The checksums show that the files arrived whole. They do not prove who sent them.

## The project folder

| Folder or file | Contents |
|---|---|
| `coypu-project.json`, `README.txt` | what this folder is |
| `history\` | the history, one small file per change. **Do not change or delete anything here.** |
| `wip\` | working files and work-in-progress versions |
| `shared\`, `published\` | the revisions, for example `KRN-TRK-ALI-0001\P01_5a40e9\`; readable without the Launcher |
| `transmittals\` | what was handed over |

The six characters at the end of a folder's name keep the copies of two people apart. Recorded files are marked
read-only. Each version is a whole copy, so a project with large files needs space. Back up the folder like any other
work; the Launcher makes no backup.

## Not available yet

Archiving by hand, reserving a working file and a separate request and approval are planned. They are
described in the [design](../../design/project-cde.md).
