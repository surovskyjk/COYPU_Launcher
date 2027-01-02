# The interface: design rules

The Launcher follows the [COYPU design manual](https://github.com/surovskyjk/COYPU_UI), version 1.0.0, like every COYPU
app. The rules are there; this page says only how the Launcher takes them over and where it still differs.

## Where the look comes from

| What | Where |
|---|---|
| Colours, sizes, spacing | [`src/coypu/coypu.css`](../../src/coypu/coypu.css), a copy from the manual |
| Font | IBM Plex Sans in `src/coypu/fonts/`, part of the app, with its licence |
| Icons, signs of a state, badges of the tools | [`src/icons.ts`](../../src/icons.ts), from `src/coypu/` |
| Layout and parts | [`src/styles/main.css`](../../src/styles/main.css) |
| Colours in drawings | [`src/theme.ts`](../../src/theme.ts) reads the same values |

Nobody edits the copies. [`src/coypu/README.md`](../../src/coypu/README.md) says how to bring in a newer version. A test
(`src/look.test.ts`) refuses a colour or a font size written anywhere else.

The program icon in `src-tauri/icons/` is made from the logo of the Launcher: 16 px from `logo/icon-16`, 24 and 32 px from
`logo/icon-small`, bigger ones from `logo/icon`.

## The frame

A menu of 208 px on the left with the drawing and the name of every screen, the content, and the status bar. Below 1000 px
of width the menu shows only the drawings, 56 px wide. The commands of a screen stand in the bar with its name; on the home
screen they stand above the map.

**Every screen has to work from 1280 × 720 pixels at 100 % down to 900 × 440**, in Czech, English and German: nothing is cut
off, nothing scrolls sideways except a table in its own frame.
The first window is 1400 × 880, or smaller where the screen without the taskbar is smaller (`preventOverflow` in
[`tauri.conf.json`](../../src-tauri/tauri.conf.json)). 900 × 440 is its smallest size, because Full HD at 200 % leaves about
960 × 460.

## The home screen

The railway map, approved from three pictures on 2026-12-31.

| Part | Where | Rules |
|---|---|---|
| Map | [`src/map.ts`](../../src/map.ts) | SVG, so the stylesheet colours it in every theme. An own line is blue and 4 px, the chosen line ink and 3.5 px, all others 1 px. No name covers an own line or the chosen line. A click on an own line opens its project |
| Lines and stations | [`src/data/`](../../src/data/README.md) | From OpenStreetMap, part of the app, no request. **No invented lines.** The credit stays on the map |
| Lines of the projects | [`src/own-lines.ts`](../../src/own-lines.ts), [`src/geo.ts`](../../src/geo.ts) | Read from the files of the project, never written. An unknown coordinate system means no line and a sentence that says so, never a guess |
| Alignment strip | [`src/strip.ts`](../../src/strip.ts) | Right curves above the line, left ones below, stations as rings |
| The way of a project | [`src/workflow.ts`](../../src/workflow.ts) | Alignment, speed, model; beside the model the checks: affected land (Cadastre), substructure and superstructure (Designer). The states come from the record of the project |
| Tools | [`src/views/home.ts`](../../src/views/home.ts) | One tool, one column: badge, version, what it does, one button |

One filled button: **Open the project**, or **New project…** when there is none.

COYPU Designer covers substructure and superstructure. Later it is meant to cover all dimensioning and calculation tasks
about railway structures. The Launcher shows what it does, not what is planned.

## Tools

The list with actions of the manual. One tool is one row: badge, name and what it does, its state, one plain button for the
next step, and an arrow that unfolds the details and the less frequent commands. No filled button, because no tool is more
important than the others. An update is a link under the version, so a tool with an update can still be started.

COYPU Builder runs from source code, so its version is not known until somebody asks: **Show version** is among its less frequent
commands. The answer stands where the other tools have their version, here and on the home screen, and the details add the commit.

## In development

Everything here is unfinished, and the Launcher says so without a window at the start:

- **About** has the whole note at the top, the README too. The words are `unfinished` in `src/i18n/`; a test compares the
  README with them.
- A short label stands beside the version of the Launcher, in the status bar and in **About**.
- Every tool has the label beside its name on the **Tools** screen and under its version on the home screen. It says nothing
  about an installation: whether there is a release is the state of the tool.

## Commands that are not available

They keep their place and the focus, and their tooltip says why: `unless(why, act)` in [`src/dom.ts`](../../src/dom.ts)
instead of `disabled`. A list that is drawn again while something is running goes through `redraw`, which gives the focus
back.

## Windows for a decision

`modal` and `formDialog` put the buttons in the order of the manual: the main one, the other ways, and last the one that
changes nothing. The focus goes to the first field, or to the last button. A window that deletes something has no filled
button, its last button says **Keep** and has the focus. One window at a time: when a file is added from the list of received
files, that window closes and comes back.

## Keyboard and tooltips

- A list is one stop of Tab; arrows, Home, End and the first letters move in it (`listKeys` and `listEntry`).
- The focus is drawn also when the program moves it, as soon as somebody uses the keyboard (`data-keys` on `<html>`).
- Tooltips come from [`src/tip.ts`](../../src/tip.ts): write a `title`, and it appears after 500 ms under the pointer and at
  once with the keyboard focus. A click on a command that is not available shows its reason.

## Colours of states

Only the sign or the edge has the colour, the words stay in ink. Orange means "check this", red "this did not work", and
neither is used for a command, so deleting has no red button. Revisions of a file have no colours of their own, their codes
tell them apart.

## Formulas

The articles of the Academy write formulas as code. [`src/formula.ts`](../../src/formula.ts) sets the symbols in italics and
numbers, units and functions upright. Names from files, such as `railway=halt`, stay as code.

## States

| State | How it looks | Where it comes from |
|---|---|---|
| Empty | What is missing, what to do first, and a button for it | `nothing` in `src/dom.ts` |
| Working | A sentence at the start of the status bar, never a window; an installation has its bar in the row of the tool | `during` in [`src/messages.ts`](../../src/messages.ts) |
| Done | A sentence at the start of the status bar for a few seconds | `say` |
| Out of date | A dashed edge, a circular arrow, grey words that say what changed and what to do. The old file stays | `late` in `src/dom.ts`, `lateBox` in `src/views/projects.ts` |
| Refused | The command keeps its place, is grey, and its tooltip says why | `unless` in `src/dom.ts` |
| Failed | A red message above the content. It stays until somebody closes it or leaves the screen; in an open window it stands above the buttons | `fail`, `failure` |

## Texts, numbers and units

[`docs/language.md`](https://github.com/surovskyjk/COYPU_UI/blob/main/docs/language.md) of the manual holds the rules and
the words of the trade. In the Launcher:

- All texts are in `src/i18n/` (Czech first, then English and German) and `src/content/`. A label that a guide or the user
  manual quotes changes there too.
- Numbers go through `src/i18n/index.ts`: `fmtNumber`, `fmtUnit`, `fmtLength` ("18,185 km"), `fmtPlace` ("km 6,450") and
  `fmtBytes`. Nothing else puts a number on the screen.
- COYPU alone is the name of the family. The tools are COYPU Speed and COYPU Cadastre, but their ids (`coypu`, `tdu`), their
  programs (`COYPU.exe`, `TrackDesignUtility.exe`) and their folders in the workspace keep the earlier names, because saved
  work depends on them.
- The short name of this program is **the Launcher**, Launcher in Czech and German, with a capital letter like Feeder or
  Speed.
- German terms with several possibilities are in [`german-terms.md`](german-terms.md), with the reason and what is still open. A
  new uncertain word gets a row there.

## What the manual does not have yet

These values and drawings are the Launcher's own until the manual has them:

- a font with letters of equal width for paths, codes and checksums: Consolas,
- the colour that covers the screen under an open window,
- the icons `code`, `info`, `lock`, `map`, `refresh` and `verify`,
- the styles of a railway map: an ordinary line, a line under the pointer, the chosen line, a line of a project,
- what the menu does in a narrow window.

## Theme, accent and chart colours

**Settings**, **Appearance** holds all three together with the language, as the manual asks. They are saved as `theme`, `accent`
and `series` and set on the document as `data-theme`, `data-accent` and `data-series`; their colours are in
`src/coypu/coypu.css`. The frame of the window is dark only with the dark theme. The canvases are drawn again after every
change.

- A new installation follows the operating system, as before. The manual starts with the light theme; this difference is on the
  list for it.
- An older Launcher does not know paper and contrast and follows the system instead. It ignores the accent and the chart
  colours.
- Every screen has to work in all four themes, four accents and three sets of chart colours, with a warning visible in each.

## Pictures of the manual

The window is 1400 × 880, the theme light, the motion off, and the data are the test line 092 Kralupy nad Vltavou to
Neratovice. Only `01-home-dark.png` shows the dark theme.
