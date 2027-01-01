# Copied from the COYPU design manual

Version **1.0.0** of [COYPU_UI](https://github.com/surovskyjk/COYPU_UI), commit `287e103`.

| Here | In COYPU_UI |
|---|---|
| `coypu.css`: colours, sizes, spacing | `dist/coypu.css` |
| `fonts/`: IBM Plex Sans and its licence | `fonts/` |
| `icons/`, `signs/`: the ones the Launcher uses | `icons/`, `icons/signs/` |
| `logo/` | `logo/` |

Do not edit these files. A change belongs in COYPU_UI. For a newer version, or after adding a file here, run

```
node scripts/coypu-ui.mjs <folder with COYPU_UI>
```

It copies every file of this folder again and writes the version above.
