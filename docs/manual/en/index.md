# COYPU Launcher — user manual

[Česky](../cs/index.md) · [Language chooser](../README.md)

## What COYPU Launcher is

COYPU Launcher is one desktop app for the whole COYPU toolchain. It:

- **installs and updates** the COYPU tools from their GitHub releases, checks every package against the
  SHA-256 checksum GitHub publishes for it, and keeps the previous version for a rollback;
- **starts** the tools and shows which of them are running;
- **previews** the files the tools exchange (LandXML alignments, COYPU projects, COYPU Feeder projects,
  tables, images) and **passes them on**: a COYPU project to COYPU Karto, an alignment to COYPU Builder;
- keeps one **workspace** folder where the inputs and outputs of all tools meet;
- walks you through the chain with **step-by-step guides**;
- teaches the railway engineering behind the tools in the **Academy**: articles, a Czech–English–German
  glossary, the manuals of every tool and a list of sources;
- links the most important Czech and EU legislation, technical standards and Správa železnic regulations
  under **References**;
- keeps **projects** in a small local common data environment (CDE): agreed folders and container names, a
  delivery plan with the ISO 19650 information states and issues exchanged as BCF.

The interface is in **Czech, English and German**.

## The COYPU tools

| Tool | What it does | Status in the launcher |
|---|---|---|
| **COYPU Feeder** | Takes a railway line from OpenStreetMap and fits a continuous alignment; exports LandXML 1.2. | install, update, start |
| **COYPU** | Cant, permissible speeds and running-time simulation; saves `.coypu` projects. | install, update, start |
| **COYPU Karto** | Draws travel-time maps of the Czech network from `.coypu` projects. | install, update, start |
| **COYPU Builder** | 3D model on terrain, alignment design (PI/VPI) and LandXML export; IFC 4.3 is planned. In development. | start from a source checkout |
| **COYPU Designer** | Substructure design and analysis. | announced, not available yet |
| **TrackDesignUtility** | Companion tool: land parcels of the Czech cadastre affected by a construction. | install, update, start |

A tool whose repository is not public yet is marked **Not public yet**. If you received its package, you
can still install it with **Install from a downloaded file…** (see [Home and tools](02-home-and-tools.md)).

## About this manual

The text quotes the **English** labels exactly as the English interface shows them; the Czech manual quotes
the Czech labels. The screenshots were taken with demonstration data (a test project of line 092 Kralupy nad
Vltavou – Neratovice). They show the folder paths of the test computer; on Windows your paths look like
`C:\Users\<your name>\Documents\COYPU`.

## Contents

1. [Installation](01-installation.md) — requirements, download and checksum, the first start, where the
   launcher keeps its data, updating and removing the launcher
2. [Home and tools](02-home-and-tools.md) — the home screen, installing, updating, starting and removing
   tools, installing from a file, rollback, COYPU Builder from a source checkout
3. [Files](03-files.md) — previews of alignments, projects and tables, passing files on to COYPU Karto and
   COYPU Builder
4. [Guides and Academy](04-guides-and-academy.md) — the step-by-step guides, articles, glossary, manuals,
   sources and References
5. [Data and folders](05-data-and-folders.md) — the workspace and its folders, installed tools, tool data,
   the download cache
6. [Settings and privacy](06-settings-and-privacy.md) — language, updates, animations, removing the
   launcher's data, privacy and compliance
7. [Projects (CDE)](07-projects.md) — a local common data environment: project folders and conventions,
   the delivery plan and the ISO 19650 states, issues in BCF, the change log and integrity check, presets
8. [Troubleshooting](08-troubleshooting.md) — messages and what to do about them, reporting a problem

## Important

The launcher installs and starts the tools; it does not check their engineering results. Results of the
COYPU tools must be checked by a qualified person against the applicable standards and regulations.
