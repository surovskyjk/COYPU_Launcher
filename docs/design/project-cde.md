# Projects in the Launcher: design

Status: the first two slices are built (see [What is built](#what-is-built)); the rest is a plan.

The Launcher becomes the place where a COYPU project is kept, handed over and tracked. It **supports work by
ISO 19650**: files are kept as information containers with a state, a revision and a history. The Launcher does not
judge whether an organisation meets the standard, and this document quotes nothing from it.

Constraints, all taken from [README](../../README.md), [SECURITY.md](../../SECURITY.md) and
[PRIVACY.md](../../PRIVACY.md): no server, no account, no telemetry, nothing sent anywhere, the strict content policy,
checked paths. Two more are set here: **the user's original files are never changed or deleted**, and **recorded
history is never rewritten**.

## Words

| Word | Meaning here |
|---|---|
| Project | A folder with the file `coypu-project.json`. It can lie on this computer or on a shared drive. |
| Container | One named piece of information, for example one alignment or one Builder model. |
| Version | One recorded content of a container, with its revision, state, SHA-256 and sources. |
| Working file | The one copy of a container that the tools open and edit. |
| Event | One entry of the history: a small file, written once. |

## The project folder

```text
My project/
  coypu-project.json             what this folder is; written once
  README.txt                     the same for people, in three languages
  history/
    project/<sha256>.json        events of the project: name, code, naming pattern
    <container id>/<sha256>.json events of one container
    transmittals/<id>/<sha256>.json events of one transmittal
  wip/<container>_3f9a2c/
    <container>.<ext>            the working file
    earlier/2026-12-26_81be02/<container>.<ext>   a working file that was replaced
    versions/P01.01_c07d15/<container>.<ext>      a recorded version
  shared/<container>/P01_5a40e9/<container>.<ext>
  published/<container>/C01_e2b711/<container>.<ext>
  transmittals/T-0001_44b0a8/
    KRN-T-0001/                  the folder to hand over: the files and two lists
    KRN-T-0001.zip               the same as a ZIP, if wanted
```

- A person without the Launcher can open `shared` or `published` and find the files by name and revision.
- The six random characters keep two people apart who work in copies of the folder that are not connected at the
  moment. Without them both would write `P02/<container>.<ext>`, and a synchronising program would rename one of the two.
- Every file under `versions`, `shared` and `published` is a copy that the Launcher made. It is marked read-only and is
  never written again.
- There is no database and no index file. Everything shown is computed from the events, so nothing can disagree with
  them and nobody has to lock a common file.

## Containers and their four states

A container can be in several states at once: `P02.01` in work while `C01` is the published one. So the state belongs
to the **version**, and the container shows its newest version of each state.

| State | Revision | Who may rely on it | How a version gets there |
|---|---|---|---|
| Work in progress | `P01.01`, `P01.02`, … | its author | registering a file, recording the working file |
| Shared | `P01`, `P02`, … | the project team | sharing the newest work-in-progress version |
| Published | `C01`, `C02`, … | everyone the project serves | publishing the newest shared version |
| Archived | keeps its own | nobody; kept as a record | a newer shared or published revision takes its place |

After `P01` is shared, the next work-in-progress version is `P02.01`. A number that was used is not given again. Only a
conflict can bring two versions of one number; the one that is set aside is then marked. Archiving moves no file: the file stays where it is and the state says that it was replaced. Archiving a
whole container by hand is a later slice.

### What is kept for a container

| Field | Belongs to | Notes |
|---|---|---|
| Name | container | built from the naming pattern; can change until the container is shared |
| Title, description, author | container | can be edited; every edit is an event. The author is the person responsible for the content |
| Type | container | from the file, as on the **Files** screen |
| Original file name | container | the name only, never the path, because a path often holds a user name |
| Revision, state, suitability | version | suitability is a short code; the Launcher offers usual ones and takes any |
| Date, recorded by | version | from the event |
| SHA-256, size | version | computed from the bytes that were copied |
| Made from | version | container, revision and SHA-256 of each source |
| Note | version | free text |

### The naming pattern

The user sets a pattern such as `{project}-{discipline}-{type}-{number:4}`.

- `{field}` takes letters and digits. `{field:4}` takes exactly four. `{number}` takes digits and is filled up with zeros.
- `{project}` is always the project's code.
- Between the fields stand `-`, `_` or `.`. ASCII only, at most 64 characters, so that a name is a safe file name on
  every system.
- Two containers cannot have the same name, whatever the case of the letters.
- A changed pattern applies to new containers. An older name gets a warning when its container moves on.

## Changing the state

One move is one step in the Launcher: the automatic check, then a named person.

1. **The check.** Errors stop the move. Warnings must be ticked, and the ticked ones are kept in the history.

   | Finding | Kind |
   |---|---|
   | The container is in conflict, or another one has the same name | error |
   | The recorded file is missing, or its SHA-256 is another one | error |
   | The working file has changes that are not recorded, so they would not go along | warning |
   | Builder has the working file open, so its newest work may not be saved yet | warning |
   | A source has a newer revision (out of date), or was never shared | warning |
   | A Builder project links files that lie outside it | warning |
   | The same content already has this state | warning |
   | The name does not fit the current pattern | warning |
   | The person who approves is the author | warning |

2. **The person.** Sharing asks who **checked** the content, publishing who **approved** it. The names are typed. The
   Launcher has no accounts, so a name is a statement and no proof of identity; the manual says so.
3. **The copy.** The recorded file is copied to its new folder, hashed again and compared, and only then the event is
   written.

Later, a move can be split in two events, a request by one person and an approval by another. The event format has room
for it: an approval names the event it approves.

## The history

An event is one JSON file:

```json
{
  "format": 1,
  "subject": "<container id, or project>",
  "parents": ["<sha256 of the event before>"],
  "time": "2026-12-26T20:00:00Z",
  "author": "Name as typed in the Launcher",
  "app": "0.1.0",
  "nonce": "<random>",
  "body": { "kind": "move", "...": "..." }
}
```

Kinds: `create` and `configure` for the project; `register`, `record`, `describe`, `rename`, `move` and `resolve` for a container;
`issue` and `receipt` for a transmittal.

- **The name of the file is the SHA-256 of its bytes**, and each event names the events before it. A changed event no
  longer fits its name, and a removed one is missed by the next. The Launcher then shows the project with a problem and
  refuses changes to that container. This finds damage and careless edits. It does not stop a person who rewrites the
  whole chain on purpose; for that, keep a copy of the transmittals.
- **Only added to.** The Launcher has no command that changes or deletes an event.
- **Written safely.** An event goes to a temporary name, is flushed to the disk and then renamed, so nobody reads half of
  one. If the Launcher stops between the copy of a file and its event, a copy without an event remains. It is not part of
  the project, and the next attempt takes another folder name.
- **Newer Launchers.** `format` rises when an older Launcher could misread an event. An older one then shows what it
  understands and refuses changes.

## Two people, one folder

There is no server, and locks are not reliable on every network drive and do not exist in a synchronised folder. So the
design does not depend on a lock.

1. **Nothing is overwritten.** Each event is a new file, and each recorded file gets a folder of its own with a random
   ending. Two people can never write over each other, on a shared drive or in a synchronised folder.
2. **Every change says what it was based on.** The Launcher sends the last events it showed. If another one has arrived
   since, the change is refused with "somebody changed this container" and the screen is loaded again. It looks twice:
   before the copy and just before the event.
3. **What slips through is shown.** Two events with the same parent can still arrive, in the same moment or from two
   computers that were not connected. The container then has two ends. It is **in conflict**, and both ends are shown with
   the person, the time and the revision. No change is taken but the solution: a person chooses the end that counts. The
   files and events of the other stay, marked as set aside.
4. **Two containers with one name.** Two people who add files without seeing each other are offered the same next
   number. Both containers are kept and marked, and neither can move on until one is renamed. For this case only, a shared
   container can be renamed too.
5. **The working file** is an ordinary file and can be edited by two people outside the Launcher. Builder locks its project
   (`<file>.lock`), and the Launcher shows who holds it. For the other tools a later slice adds a reservation, an
   event "I am working on it", which warns and does not block.

A folder synchronised by a cloud client works the same way but later: a conflict shows when the files arrive. If one
event has arrived and the one before it has not, the Launcher says that the history is incomplete and waits.

The clocks of two computers differ, so the order comes from the parents and never from the time.

## The chain: what came from what

| Tool | Takes | Gives | What the Launcher can find by itself |
|---|---|---|---|
| COYPU Feeder | OpenStreetMap | LandXML, `.coypuf`, stations CSV | – |
| COYPU | LandXML, stations CSV | `.coypu` | – |
| COYPU Builder | LandXML, `.coypu` | `.coypub`, IFC, drawings | the SHA-256 of each file that was imported as a source |
| COYPU Designer | LandXML, `.coypub` | results (see below) | the SHA-256 of each source file |
| COYPU Karto | `.coypu` | PDF, PNG, HTML | – |

Each version names its sources by container, revision and SHA-256. When a file is registered or recorded, the person ticks
its sources. For a `.coypub` the Launcher reads the table `source_file` and ticks those whose SHA-256 it knows. Files that
Builder reads into the model without keeping a source record, such as an imported alignment, are not in that table and
are ticked by hand.

**Out of date.** A version is out of date when a source has a later version that counts at least as much as the one that was
used, and its content differs. Work in progress counts less than shared, and shared less than published. So a colleague's
draft `P02.01` does not make a model out of date that was made from the shared `P01`, while a shared `P02` does. If the source
itself is out of date, the version is marked "a source is out of date", so a change in Feeder's alignment is visible as
far as the map. The Launcher only shows this. It starts no tool and makes no file again by itself.

## Builder

From [project-file.md](https://github.com/surovskyjk/COYPU_Builder/blob/master/docs/data-contracts/project-file.md) and
[attach.md](https://github.com/surovskyjk/COYPU_Builder/blob/master/docs/protocol/attach.md):

- **Start with a project.** `--project <file>`, from the **Files** screen as well. From a project the Launcher passes the
  **working file**. A recorded version is opened [for reading only](#reading-version-and-recent-projects), because saving into it
  must not be possible.
- **Version and state.** A `.coypub` is a SQLite database. The Launcher reads the row of `project` (name, version of Builder,
  time of saving, revision, coordinate system) and the table `source_file`, read-only, with a small reader of its own
  (`sqlite.rs`). It never writes to the file. The lock beside the file says who has it open.
- **Unsaved changes** are not in the file. When the lock is there, the Launcher says so before it records, and sharing
  asks for a tick.
- **A lock that was left behind does not count.** Builder's process can be stopped before it removes its lock, on Windows
  even when Builder is closed as usual. The Launcher uses Builder's own rule: a lock of this computer counts only while its process
  runs (`pid` and `started`), and one of another computer always counts, because nobody can look from here. The Launcher
  never removes a lock; Builder takes it over at the next start.
- **The working file is never replaced while the lock is there.** A Builder from before 28 December 2026 does not look whether the
  file changed and would save over the new one; a newer one refuses the save and asks. Recording another file and renaming are refused until Builder has closed the project.
- **While the lock is there the Launcher does not read the whole file** to compare its SHA-256, because on Windows Builder
  cannot save while another program reads the file.
- **The SHA-256 changes with every save**, even without an edit. So the Launcher compares it with recorded versions only and
  takes the number `revision` of the file as information, never as a revision of the container.
- **Linked files.** A `.coypub` can link files relative to its own folder (`references.md`). A copy in another folder loses
  them. The Launcher warns and points to **Embed** and **Pack project…** in Builder. It does not follow the links.
- **A running Builder** (later slice). Attaching over the local port gives the open project and whether it is saved. It needs
  Builder's session token, so it must be asked for in the settings, use the `read` scope and connect to `127.0.0.1` only.
- **Details of a linked file.** Builder's references have the fields code, revision, status, suitability, discipline, author
  and note. They are the container's name, revision, state, suitability, the pattern's discipline, author and note. Builder's
  status words `wip`, `shared`, `published` and `archived` are the ones used here, so a later slice can hand them over.

### Reading, version and recent projects

Agreed with Builder in its page
[launcher.md](https://github.com/surovskyjk/COYPU_Builder/blob/master/docs/data-contracts/launcher.md). The code is in
[`builder.rs`](../../src-tauri/src/builder.rs).

- **Look at a recorded version.** The Launcher compares the file with its SHA-256, sets its read-only attribute again if it is
  missing, and starts Builder with `--project <file> --read-only`. Both together matter: the switch holds for this one open, and the
  attribute also when the user opens the file again from Builder's menu. The **Files** screen opens any `.coypub` this way, there
  with the switch alone, since the file belongs to the user.
- **An older Builder** ignores the switch and would open the file for editing. So the Launcher first looks for the text `"--read-only"`
  in `client/addons/coypu_core/core/cli_args.gd` of the source checkout, which Builder keeps stable for this. If it is not there, the
  Launcher does not start Builder and says that Builder needs an update.
- **The version** comes from Builder's own program in `backend/.venv` of the checkout, called with `--version`. That needs no network. It
  still runs a program, so the Launcher asks only when the user clicks, waits 20 seconds at most, and keeps the answer until it is
  closed or another checkout is chosen. Without that program the backend is not set up yet, and the Launcher says so.
- **Recent projects.** `recent-projects.json` (format `coypu-recent-projects`, version 1) is only read, with a limit on its size. A
  file that is missing means no list. Projects opened for reading are not in it. Paths are shown on this computer only and never
  written into a project; `PRIVACY.md` says so. A path inside a project of the Launcher leads to its container. Whether a file is
  still there is looked up in the background, 3 seconds at most, because a drive that is not connected answers slowly.
- **The id of a Builder project** is the same in every copy, so it can show that two files belong together, never which is newer. It
  is not used yet.

## Designer

The repository [COYPU_Designer](https://github.com/surovskyjk/COYPU_Designer) holds the calculation core and a
[page with its formats](https://github.com/surovskyjk/COYPU_Designer/blob/main/docs/data-contracts/exchange.md). It has no release yet. So:

- The catalogue names the repository and keeps the tool as **planned**: a link to the source, no installation, no check for
  releases.
- Designer defines two JSON documents, version 1: `coypu-designer-input` and `coypu-designer-result`. They are recognised by
  the fields `format` and `version`, not by the file name. The Launcher will **read** them only: show a preview, register them,
  show the program and its version. It will never write one.
- A result names its input by `input_fingerprint`, a SHA-256 of a canonical text and not of the file. The Launcher must not
  compare it with the SHA-256 of a version.
- Both documents may carry `sources`: the name (without a folder) and the SHA-256 of each file they were made from. The Launcher
  finds those files in the project by itself, as it does for a `.coypub`. Where the list is missing, the person ticks them
  under **Made from**.
- Members that the Launcher does not know are ignored, because version 1 can still gain some before Designer's first release.
- Today such a file is registered as JSON. The two types come with the preview, in a later slice.
- Designer is preparing a file of its own, `.coypud`, which a result can name by its SHA-256 (`calculation.file_sha256`). When that
  is part of Designer's main branch, the Launcher takes up the type and finds the calculation of a result as one more source.

## Transmittals

A transmittal is a record of what was handed over, to whom and why.

- The person chooses from the newest shared and published revisions, and types the receiver, the purpose and a note. Files in
  conflict or with a doubled name are not offered. Numbers run `T-0001`, `T-0002`.
- The Launcher makes a new folder with copies named `<name>_<revision>.<ext>`, a list for people (`transmittal.html`) and one
  for programs ([`transmittal.json`](transmittal-format.md)), and on request a ZIP with the same. Every copy is compared with
  the SHA-256 in the history on the way.
- Each transmittal has a history of its own in `history/transmittals/<id>/`. The first event, `issue`, holds the versions, the
  names of the copies and the SHA-256 of the list. Each confirmation of the other side is another event, `receipt`. Receipts
  do not depend on each other, so two at the same time are no conflict.
- **Check files** compares the folders of transmittals too.
- The Launcher sends nothing. The person hands over the folder or the ZIP by their own means.
- On the other side, **Check received files…** compares a received folder with its list and adds single files to a project. It
  only reads the folder. The names in the list are untrusted: one that leads elsewhere, hides characters or comes twice is
  refused, and a program can be listed but not added. The list shows that files arrived whole, and proves nothing about who sent them.
- Two people without a connection can both make `T-0005`. Both stay, and the project shows it. The number is not changed,
  because the other side may already have it.
- When a newer revision is shared later, the transmittal shows it, so it is clear whom to inform.

## Security and privacy

- **The project folder is untrusted input.** Others can write to it. Every name and path from an event is checked: only
  relative, no `..`, no drive, stream or device name, inside `wip`, `shared` or `published`, and no symbolic link or junction
  on the way. An event that fails is not used and is shown as damaged. Sizes and counts are limited.
- **The web view names no folder freely.** Each command takes a project that was opened before (`coypu-project.json` was
  found and checked) and a container by its id. It gets no general access to files. The content policy and the permissions
  of the window stay as they are.
- **Programs are never opened from a project.** Only known file types can be registered, and only Builder is started with one.
- **The mark of files from outside.** Windows marks files from the internet and from mails, and Office opens them with care.
  Every copy the Launcher makes keeps the mark, also the ZIP of a transmittal. Only the zone is written: the full mark can
  hold the address of the download, and that does not belong into a shared folder. Where a drive cannot hold a mark, it is
  lost, as with Explorer.
- **Names that deceive.** Characters that nobody sees or that turn the direction of the text are refused in file names from
  a received list, removed from typed text, and made visible wherever the interface shows text.
- **Names of people.** The Launcher asks for the name that the history should show and keeps it in the settings. It is
  written into the project, and everyone who can read the folder can read it. The name of the Windows user, the computer and
  the path of the original file are not written. `PRIVACY.md` says this. A history that is only added to cannot forget a name,
  so the manual suggests initials or a role where that matters.
- **Limits against hostile files.** Sources, forks of a history and the tables of a `.coypub` are read with limits and in loops,
  so a file made to exhaust the memory gives a message and not a crash. An event that names a type the Launcher does not know,
  a file ending that does not fit the type, or a very long text is not used, whoever wrote it.
- **A project has room for 5000 files, and a file for 20 000 events.** The Launcher refuses a new one shortly before, so that a
  project it filled can always be opened.
- **No new code from others.** Seeing whether a process runs needs three calls to Windows. They come from `windows-sys`, which
  was in the build already through Tauri. The random ids come from the standard library, SHA-256 is already used, and the reader for
  `.coypub` is about 250 lines. A SQLite library would bring a large C code base for one row and one table.

## What is built

The first slice: create and open a project, register a file, edit its details, record a new version, share and publish it
with a check and a named person, see the history, conflicts and what is out of date, check all files against their SHA-256, and
open a Builder project from it. In the catalogue: Designer's repository, and IFC as a known type.

The second slice: transmittals, their confirmations, and the check of a received folder. The sources that a document of Designer
names are found.

The third slice: a recorded version opened in Builder for reading only, the recent projects of Builder, and its version.

Next, in this order: archiving by hand and the reservation of a working file, request and approval as two steps,
Designer's exchange files, and the state of a running Builder.

## Decisions

| Question | Decision | Reason |
|---|---|---|
| Where is the truth? | One small file per event; no database | Works on a network drive and in a synchronised folder without a lock |
| Whole copies or links to the original? | Whole copies | The original may move or change; a record must not |
| One copy per state? | Yes; more disk space | Folders that people can read without the Launcher |
| Revisions | `P01.01` in work, `P01` shared, `C01` published | Widely known and sorted by name. Another scheme can be added as a project setting |
| Suitability | Free short code with suggestions | Projects agree on their own codes |
| Check and approval | One step with a typed name | Useful for one person and for a team; two steps come later |
| The same person writes and approves | Allowed with a warning that stays in the history | A one-person office must be able to work |
| Conflict | Shown, solved by a person, nothing discarded | A program cannot know whose work counts |
| Rename a container | Until it is shared, or when two have the same name | After that the name is what others refer to |
| Use an existing open-source CDE? | No, see below | None under the MIT licence works without a server |
| Delete a container | Not possible | The history is only added to |
| What can be handed over? | The newest shared and published revisions | Work in progress is for its author; an older revision would be a mistake most of the time |
| A transmittal with an open conflict | Not possible for the files in conflict | It is not yet decided which content counts |
| Language of the list for people | The language of the interface at that moment | The person knows the receiver; the list for programs is the same in every language |
| Send by e-mail or upload? | No | The Launcher sends nothing |

### Existing open-source software

Looked at on 26 December 2026, for something under the MIT licence that could be built in or used beside the Launcher:

| Software | Licence | Why it is not used |
|---|---|---|
| [Dangl.OpenCDE](https://github.com/Dangl-IT/Dangl.OpenCDE) | MIT | A sample server for buildingSMART's Documents API in C#, with accounts and cloud storage |
| [Massing](https://github.com/ibuilder/massing) | MIT | A whole construction platform with a Python server; far more than project files, and not made to be built in |
| [IIB.ICDD](https://github.com/philhag/IIB.ICDD) | MIT | A C# library for ISO 21597 containers, not a CDE; would need the .NET runtime |
| [SiteKeep](https://github.com/sitekeephq/sitekeep), [EchoCDE](https://github.com/sncnick/EchoCDE), [Dataregium](https://github.com/marwiss/Dataregium) | AGPL-3.0 | Servers with accounts, and the licence does not fit the Launcher's MIT |

A server, accounts and a second runtime are what the Launcher promises not to need. What is worth taking over are open formats:
the list of a transmittal can later also be written as an ISO 21597 container, and a connection to a CDE that an organisation
already has could use buildingSMART's Documents API. That connection would send data out, so it needs a decision first.
