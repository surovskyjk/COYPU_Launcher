# The interface: design rules

The Launcher should look like a member of the COYPU family. The light theme takes the colours of COYPU Builder's
Engineering theme, the dark one those of COYPU's dark theme. The values are the custom properties at the top of
[`src/styles/main.css`](../../src/styles/main.css); elsewhere there are only the white on filled buttons,
title bars and the station label, and the speed colours of the network map in [`src/network.ts`](../../src/network.ts).

## Frame

- The screens are text tabs at the top; **Settings** and **About** stand at the right.
- Each screen has one command bar: the title and one sentence at the left, flat commands (icon over label) at the
  right. No command there is filled.
- Below it are docked panels, edge to edge, each with a header bar. Lists are rows with thin lines, not cards.
- The status bar shows the workspace, the last check for updates, running tools, the language and the version.
- Dialogs have a dark title bar, and their buttons stand at the bottom right.
- The first window is 1400 × 880, or smaller where the screen without the taskbar is smaller (`preventOverflow` in
  [`tauri.conf.json`](../../src-tauri/tauri.conf.json)). Every screen and dialog must work at 900 × 440, the smallest
  size: Full HD at 200 % leaves about 960 × 460.

## Rules

| Subject | Rule |
|---|---|
| Accent | One blue. It marks what is selected, a link, or the one main action of a row, panel or dialog. |
| Green, amber, red | Only for states and messages. A state always has a word too. |
| Type | Segoe UI, as in COYPU; Consolas for paths, codes and checksums. 14 px text, 12 to 13 px notes, 18 px titles. |
| Corners | 4 px or less. A shadow only on dialogs and messages. |
| Contrast | Text at least 4.5 : 1 on its background, in both themes. |
| Motion | Only the trains and the effects on the network map, and a message that fades out; nothing if the settings say so. |
| Drawings | Straight blue, transition curve orange, circular curve purple, as on COYPU's map. |
| Texts | Say what a thing is or does. No slogans, no invented figures. |

Not used: gradients, glow, blur, large rounded cards, coloured bars beside a heading, small capitals above a
heading, movement on hover, a fade when a screen opens, pictures that only decorate.

## Theme

**Settings**, **Theme**: automatic (the default, follows Windows), always light, always dark, in COYPU's words. The
frame of the window follows it. The canvases read the same custom properties, so they are drawn again when the theme
changes ([`src/theme.ts`](../../src/theme.ts)).

## Pictures of the manual

The window is 1400 × 880, the theme light, the motion off, and the data are the test line 092 Kralupy nad Vltavou to
Neratovice. Only `01-home-dark.png` shows the dark theme.
