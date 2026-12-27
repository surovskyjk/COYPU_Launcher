# The list of a transmittal: `transmittal.json`

COYPU Launcher writes this file into the folder of every transmittal (see [the design](project-cde.md#transmittals)). Other
programs may read it. The launcher reads it too, when it checks a folder that somebody else handed over.

The file is UTF-8 JSON. It lies in the same folder as the files it names, next to `transmittal.html`, which says the same for
people. `transmittal.html` has no scripts and loads nothing.

```json
{
  "format": "coypu-transmittal",
  "version": 1,
  "id": "6d5c…",
  "number": "T-0001",
  "project": { "name": "Line 092", "code": "KRN" },
  "issued": "2026-12-27T08:30:00Z",
  "by": "AB",
  "to": "Office B",
  "purpose": "to comment on",
  "note": "",
  "application": { "name": "COYPU Launcher", "version": "0.1.0" },
  "files": [
    {
      "file": "KRN-TRK-ALI-0001_P01.xml",
      "name": "KRN-TRK-ALI-0001",
      "title": "Track alignment",
      "author": "AB",
      "type": "landxml",
      "revision": "P01",
      "state": "shared",
      "suitability": "S2",
      "date": "2026-12-26T14:05:00Z",
      "sha256": "9f2c…",
      "bytes": 120345,
      "sources": [{ "name": "KRN-TRK-SUR-0001", "revision": "P02", "sha256": "77ab…" }]
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `format`, `version` | recognise the file by these two, not by its name. `version` rises when an older reader could misread it |
| `id` | 32 hexadecimal digits, unique for each transmittal |
| `number` | `T-` and at least four digits, counted in each project. Not unique across projects, and in rare cases not within one |
| `issued`, `date` | UTC. `date` is when the revision was recorded |
| `by`, `to`, `purpose`, `note` | as the person typed them. No proof of identity |
| `files[].file` | the name in this folder. Never a path |
| `files[].type` | `landxml`, `coypu`, `coypuf`, `coypub`, `ifc`, `csv`, `tdu-project`, `json`, `pdf`, `image`, `html`, `dxf`, `gpkg`, `xlsx` or `docx` |
| `files[].state` | `shared` or `published` |
| `files[].sha256` | of the file's bytes, 64 lowercase hexadecimal digits |
| `files[].bytes` | the size. A reader can tell a changed file from it without reading the file. May be missing |
| `files[].sources` | what the file was made from, as far as the project knows. These files need not be part of the transmittal |

At most 400 files.

**For a reader:** treat the file as untrusted. Refuse a `file` that holds a folder, a drive or a link, that has invisible
characters or turns the direction of the text, or that the list named before (in any letter case). Unknown fields are to be
ignored. The checksums show that the files arrived whole; whoever can change a file can also change the list, so they do
not prove who sent it.
