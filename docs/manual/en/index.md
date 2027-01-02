# COYPU Launcher — user manual

[Česky](../cs/index.md) · [Language chooser](../README.md)

## What COYPU Launcher is

COYPU Launcher is one desktop app for the whole COYPU toolchain. It:

- **installs and updates** the COYPU tools from their GitHub releases, checks every package against the
  SHA-256 checksum GitHub publishes for it, and keeps the previous version for a rollback;
- **starts** the tools and shows which of them are running;
- **previews** the files the tools exchange (LandXML alignments, COYPU Speed projects, COYPU Feeder projects,
  tables, images) and **passes them on**: a COYPU Speed project to COYPU Karto, an alignment to COYPU Builder;
- keeps one **workspace** folder where the inputs and outputs of all tools meet;
- keeps the files of a **project** in one folder with states, revisions and a history; it supports work by
  ISO 19650, without a server or an account;
- walks you through the chain with **step-by-step guides**;
- teaches the railway engineering behind the tools in the **Academy**: articles, a Czech–English–German
  glossary, the manuals of every tool and a list of sources.

The interface is in **Czech, English and German**.

## The COYPU tools

All tools are in development, and so is the Launcher: functions, files and results may change.

| Tool | What it does | Status in the Launcher |
|---|---|---|
| **COYPU Feeder** | Takes a railway line from OpenStreetMap and fits a continuous alignment; exports LandXML 1.2. | install, update, start |
| **COYPU Speed** | Cant, permitted speeds and running-time simulation; saves `.coypu` projects. | install, update, start |
| **COYPU Karto** | Draws running-time maps of the Czech network from `.coypu` projects. | install, update, start |
| **COYPU Builder** | 3D model and open BIM (IFC 4.3). | start from a source checkout |
| **COYPU Designer** | Railway substructure and superstructure. | announced, no program to download yet |
| **COYPU Cadastre** | Check beside the model: land parcels of the Czech cadastre affected by a construction. | install, update, start |

A tool that is not public yet is marked **Not public yet**. If you received its package, you
can still install it with **Install from a downloaded file…** (see [Home and tools](02-home-and-tools.md)).

Folders and files keep their earlier names, so that nothing you saved stops working: COYPU Speed is the program
`COYPU.exe` and the folder `COYPU`, COYPU Cadastre is the program `TrackDesignUtility.exe` and the folder
`TrackDesignUtility`.

## About this manual

The text quotes the **English** labels exactly as the English interface shows them; the Czech manual quotes
the Czech labels. The screenshots were taken with demonstration data (a test project of line 092 Kralupy nad
Vltavou – Neratovice). They show the folder paths of the test computer; on Windows your paths look like
`C:\Users\<your name>\Documents\COYPU`.

## Contents

1. [Installation](01-installation.md) — requirements, download and checksum, the first start, where the
   Launcher keeps its data, updating and removing the Launcher
2. [Home and tools](02-home-and-tools.md) — the home screen, installing, updating, starting and removing
   tools, installing from a file, rollback, COYPU Builder from a source checkout
3. [Files](03-files.md) — previews of alignments, projects and tables, passing files on to COYPU Karto and
   COYPU Builder
4. [Guides and Academy](04-guides-and-academy.md) — the step-by-step guides, articles, glossary, manuals and
   sources
5. [Data and folders](05-data-and-folders.md) — the workspace and its folders, installed tools, tool data,
   the downloaded packages
6. [Settings and privacy](06-settings-and-privacy.md) — language, updates, theme, animations, removing the
   Launcher's data, privacy and compliance
7. [Troubleshooting](07-troubleshooting.md) — messages and what to do about them, reporting a problem
8. [Projects](08-projects.md) — a project as a folder: states, revisions, check and approval, history, working
   together, what is out of date

## Important

The Launcher installs and starts the tools; it does not check their engineering results. Results of the
COYPU tools must be checked by a qualified person against the applicable standards and regulations.
