# 7 Projects (CDE)

[Contents](index.md) · Previous: [Settings and privacy](06-settings-and-privacy.md) · Next: [Troubleshooting](08-troubleshooting.md)

**Projects** is a small common data environment (CDE) on your own computer. It keeps a project's
information the way ISO 19650 describes it: every deliverable is an *information container* with an agreed
name, it moves through the states **Work in progress → Shared → Published → Archived**, and every move is
recorded. Issues are kept and exchanged as **BCF** (BIM Collaboration Format), which model checkers and BIM
viewers read and write.

Everything stays in the project folder you choose: the launcher adds a hidden `.coypu-cde` folder for its
records and never moves your files. Nothing is sent over the internet.

> Projects are *aligned with* ISO 19650; they are not a certified CDE. For a contract, the client's BIM
> protocol, information requirements (EIR) and BIM execution plan (BEP) take precedence over the presets.
> One person should administer a project's records; others exchange BCF and CSV files (see
> [Working with others](#working-with-others)).

## The project list

![The project list](../img/en/20-projects.png)

**Your name in the records** — before you create a project, enter the name you sign changes with. It is
written into the records of every change, issue and comment, and into the BCF and CSV files you export.
Initials, a staff number or a role code work too, if your organisation prefers them. **Change…** edits it
later.

**New project…** asks for:

- **Project folder** — an empty folder, or the existing folder of a project. Choose it with **Choose
  folder…**.
- **Project code** — 2–16 letters or digits, the first field of container IDs (for example `TR092`).
- **Name** and **Description**.
- **Conventions (preset)** — the naming rules, status and revision codes, folders, a sample delivery plan and
  the values for issues. The preset's basis (which standard it follows) is shown under the list.
- **Create the folder structure of the preset** and **Start the delivery plan from the preset’s template** — both on
  by default.

**Open project folder…** opens a folder that already holds a project, for example one a colleague shared
with you. A project whose folder is missing (on a disconnected drive) is shown greyed; **×** removes it from
the list without touching the folder.

## Presets

![Presets](../img/en/21-projects-presets.png)

Presets are the conventions a team agrees on before work starts. Three are built in:

| Preset | Container ID | Basis |
|---|---|---|
| **ISO 19650 (container ID after the UK National Annex)** | Project–Originator–Volume–Level–Type–Role–Number | ČSN EN ISO 19650-1 and -2; field order and status codes S0–S4, A1, CR by the UK National Annex to BS EN ISO 19650-2 (2021); revisions P01.01 / P01 / C01 |
| **Czech railway project (example)** | Project_Originator_Object_Part_Type_Number | ISO 19650 states; parts A–E of decree 131/2024 Sb.; object (SO/PS) in the ID; Czech values for issues |
| **Simple (project–type–number)** | Project-Type-Number | ISO 19650 states without the national annex; for small studies and student projects |

For each preset you can **Export…** it as a JSON file, **Save as preset…** a copy under a new ID, and, for
your own presets, **Edit as JSON…** and **Delete**. **Import preset…** reads a JSON file a colleague sent
you. **Preset from a folder structure…** copies a preset and takes the folder structure (up to four levels;
files are not read) from an existing folder — handy when your office already has a standard folder tree.

The launcher checks every preset before it saves it: unknown fields, reserved field names, code lists
without codes and unusable patterns are refused, and a preset file may be at most 1 MB.

A project keeps its own copy of the conventions it was created with; later changes of the preset do not
change it.

## The delivery plan

![The delivery plan](../img/en/22-projects-plan.png)

The delivery plan lists the deliverables the project owes — the task information delivery plan (TIDP) of
ISO 19650-2. Each row shows the **container ID**, title, milestone, due date, the responsible person, the
**state** and the **status code and revision**. The summary above the table counts the deliverables in each
state, those done and those **overdue** (past their due date and not done; marked with a red bar).

- Tick the box at the start of a row to mark a deliverable **done**.
- Search by ID, title, milestone or person, or show one state only.
- **Import table…** and **Export table…** exchange the plan as CSV (semicolon-separated, UTF-8 with BOM, opens
  directly in Excel). Rows are matched by `id`; a row whose `id` is empty or unknown becomes a new deliverable. Rejected rows
  are listed with the reason. On export, cells that start with `=`, `+`, `-` or `@` are prefixed with `'`, so
  that a spreadsheet does not run them as formulas.

The four states are told apart by a mark as well as a colour: an empty square for **WIP**, blue for
**Shared**, green for **Published** and hatched for **Archived**.

### Editing a deliverable

![Editing a deliverable](../img/en/23-projects-deliverable.png)

**New deliverable** or a click on a title opens the form. The **container ID** is composed from the fields
as you type, and any problem is listed under it (a code that is not in the list, a number in the wrong
form, a forbidden character). For a new deliverable, the launcher fills in the defaults of the preset, the
next free number and the originator code most deliverables use.

**Working file** links the file in the project folder that becomes this container when it is shared. Only
files inside the project folder can be linked.

Once a deliverable has been shared, its **container ID is fixed**: the fields are locked, because other
people already refer to it. A shared deliverable cannot be deleted either; archive it instead. **History**
lists every move with its date, author, codes and the copy it made.

### Changing the state

![Changing the state](../img/en/24-projects-move.png)

The arrow button of a row opens **Change state**. Only the moves ISO 19650 describes are offered:

| From | To |
|---|---|
| Work in progress | Shared, Archived, or a new WIP revision |
| Shared | Published, back to work in progress (for example after review comments), Archived |
| Published | A new work-in-progress revision, Archived |
| Archived | Work in progress |

Each move needs a **status code** that belongs to the target state (for example S1–S4 for shared, A1 or CR
for published) and a **revision** of the agreed form; the launcher suggests the next one (P01 → P02,
C01 → C02, P02.01 for new work). The box at the bottom says exactly what will happen:

- **Shared** — the working file is copied into the shared folder as `<container ID>-<revision>.<ext>`. The
  copy is created new and never overwritten, and its SHA-256 checksum is recorded.
- **Published** — the launcher first checks the shared copy against its checksum (if someone changed it after
  sharing, publishing stops), then copies it into the published folder and makes it read-only. The published
  copy it replaces moves to the archive folder.
- **Archived** — the current published copy, if any, moves to the archive folder; the deliverable stays in
  the plan as archived.

## Issues (BCF)

![Issues](../img/en/25-projects-issues.png)

Issues are review comments, clashes, questions or requests — *topics* in BCF. Each has a type, a status, a
priority, labels, an assignee, a due date and a stage; the values come from the preset, but any value from an
imported file is kept. The list shows the newest first; the status mark is amber for open, blue for in
progress and a green square for closed or resolved.

- **Add picture…** attaches a PNG or JPEG of at most 1500 × 1500 px, as BCF requires — a screenshot of the
  model, a plan or a profile. Click a picture to see it full size.
- **Comments** are signed with your name; you can edit only your own. A comment can point to one of the
  pictures.
- **Export BCF…** writes the issues shown (all of them, or those the search and filter leave) as **BCF 3.0**.
  The file was checked against the official buildingSMART schemas.
- **Import BCF…** reads BCF 2.0, 2.1 and 3.0. Issues are matched by their GUID: a newer version of an issue
  replaces the older one, and comments are merged. The report says how many issues were added and updated
  and which parts were left out.

The launcher treats every imported file as untrusted: archives with unsafe paths, links, too many or too
large entries, or extreme compression are refused, and XML with entity declarations is not read.

> BCF 2.1 viewpoint files (the 3D camera of an issue) are kept unchanged when you export to BCF 3.0; a BCF 3.0
> viewer may not show them. The pictures are always kept.

## Folders

![Folders](../img/en/28-projects-folders.png)

The folders the conventions ask for, with the number of files in each. The four state folders (for example
`01_WIP`, `02_SHARED`, `03_PUBLISHED`, `04_ARCHIVED`) are where the delivery plan puts its copies.
**Create missing folders** creates the ones that are missing; **Open folder** opens the project folder in
Explorer.

## Change log and integrity

![Change log and integrity check](../img/en/26-projects-log.png)

The change log lists every change, newest first: who, when, what and on which deliverable or issue. Each line
carries the checksum of the line before it, so a line changed or deleted outside the launcher is found.

**Check integrity** checks the whole log and every shared, published and archived copy against its recorded
checksum, and lists anything missing or changed.

The log *shows* that something was changed; it cannot *prevent* someone with write access to the folder
from rewriting it. For evidence, keep the project in a versioned store (Git or a document-management system)
or add qualified time stamps to published copies.

## Conventions

![Conventions of the project](../img/en/27-projects-conventions.png)

The conventions of the open project: the container ID fields with their allowed codes or patterns, the status
codes of each state, the revision patterns, the state folders and the values for issues. **Edit as JSON…**
changes them for this project (containers already shared keep their IDs), **Save as preset…** reuses them for
new projects, **Export…** saves them as a file.

## Working with others

- **One administrator per project.** The records are files in the project folder. Two people writing to the
  same project at the same time over a network share can overwrite each other's changes: the launcher locks
  writes within one computer only.
- **Exchange issues as BCF** and the delivery plan as CSV. A colleague imports your file into their own copy of
  the project, or into a BIM viewer, and sends theirs back.
- **Use folder permissions** (or an encrypted drive) for confidential information; the launcher has no user
  accounts or access rights of its own.
- **For a multi-party contract**, use the CDE the client prescribes; Projects can still keep your own team's
  work in progress in order and exchange issues with it as BCF.

## Privacy

The names in a project (yours, responsible persons, assignees, comment authors) are stored in the project
folder and in the files you export, and nowhere else. When you use Projects for work, your organisation
decides how long project records are kept. **Settings → Remove launcher data** removes the list of projects
and your presets, not the project folders. See [PRIVACY.md](../../../PRIVACY.md).
