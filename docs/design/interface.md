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

## What the manual does not have yet

These values and drawings are the Launcher's own until the manual has them:

- a font with letters of equal width for paths, codes and checksums: Consolas,
- the colour that covers the screen under an open window,
- the icons `code`, `info`, `lock`, `map`, `refresh` and `verify`.

## Theme

**Settings**, **Theme**: automatic (the default, follows Windows), always light, always dark. The frame of the window
follows it. The canvases are drawn again when the theme changes. The manual also has a paper theme, a high-contrast theme,
four accents and three sets of chart colours. The styles are ready for them; the settings do not offer them yet.

## Not converted yet

The layout is still the older one: tabs at the top, a bar of commands on every screen, several filled buttons on **Tools**.
It changes screen by screen. The schematic network on the home screen goes away with the new main screen.

## Pictures of the manual

The window is 1400 × 880, the theme light, the motion off, and the data are the test line 092 Kralupy nad Vltavou to
Neratovice. Only `01-home-dark.png` shows the dark theme.
