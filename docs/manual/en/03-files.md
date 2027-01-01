# 3 Files

[Contents](index.md) · Previous: [Home and tools](02-home-and-tools.md) · Next: [Guides and Academy](04-guides-and-academy.md)

The **Files** screen shows what is inside the files the COYPU tools exchange, without starting the tools, and
passes a file on to the next tool.

![A LandXML alignment in the Files screen](../img/en/05-files-landxml.png)

## Choose a file

There are three ways to open a file:

- drag it from Windows Explorer and drop it anywhere on the **Files** screen (**Drop a file to preview
  it**);
- click **Open a file…** and choose it;
- pick it from **Workspace files**, the list of files in your workspace.

**Workspace files** lists the files in the workspace and its subfolders, newest first. The buttons
above the list filter it by type (**All**, **COYPU Speed project**, **CSV table**, **LandXML alignment** and so
on); each shows how many files of that type there are. The arrows in the header of the panel (**Load again**)
read the workspace again, for example after a tool has saved a new file.

Folders of projects are not listed here; see [Projects](08-projects.md).

**Recent in Builder** stands among these buttons when COYPU Builder has a list of recent projects. It shows the projects you
last opened or saved there, newest first, also those outside the workspace. A project whose file is gone, or on a drive that
does not answer, is left out. If the file belongs to one of your [Projects](08-projects.md), a click leads there.
What was opened read-only is not in the list. The Launcher only reads the list; to change it, use Builder.

The Launcher only reads the files. It never changes them.

## What the preview shows

| File | Preview |
|---|---|
| LandXML alignment (`.xml`) | Program that wrote it, coordinate system; for every alignment its length, start chainage, number of straights, transition curves and circular curves, the smallest radius, the **plan view** and the **vertical profile** |
| COYPU Speed project (`.coypu`) | COYPU Speed version, format version, when it was saved, the project properties (title, date, standard, coordinate system…), whether it contains the COYPU Karto dataset, and the line with its length, stops and a schematic map |
| COYPU Feeder project (`.coypuf`) | Project name, Feeder version, format version, working coordinate system, the step it was saved at, the OSM reference line with the tangent polygon |
| CSV table (for example COYPU Feeder's stations) | The first rows as a table and the number of rows |
| JSON, text | A summary and the beginning of the text |
| Image (PNG, JPEG, WebP) | The image; SVG files are shown as text |
| Other types (IFC, PDF, DXF, Excel, Word…) | Name, size, date; open them in their own program |

At the bottom of every preview, the file's name unfolds to its size, date and full path.

### LandXML alignment

![Plan view and vertical profile of an alignment](../img/en/06-files-landxml-profile.png)

The **plan view** draws straights as a thin dark line, transition curves dashed and circular curves as a thick blue
line; the full dot marks the start of the alignment, the open one its end. Transition curves are drawn schematically through their
PI — the plan view is for orientation, not for measurement. The **vertical profile** shows the PVI polygon of
the alignment's profile, with the elevation and the chainage on the axes.

### COYPU Speed project

![A COYPU Speed project](../img/en/07-files-coypu.png)

A COYPU Speed project saved in format 2 carries a dataset for COYPU Karto. The preview says
**Contains the COYPU Karto dataset**, or tells you to open the project in COYPU Speed and save it again after a
calculation.

![The line of a COYPU Speed project](../img/en/08-files-coypu-map.png)

The map of the line is schematic (WGS 84, no basemap) and shows the stops; **Stops** unfolds their list with
their kilometres.

## Pass a file on

The buttons above the preview depend on the type of the file.

| Button | What it does |
|---|---|
| **Add to COYPU Karto** (`.coypu`) | Copies the project into COYPU Karto's data folder (by default `Karto\Data\CZ` in the workspace). A file of the same name there is replaced. Start COYPU Karto, or reload its data, to see the line on the map. |
| **Open in COYPU Builder** (LandXML, `.coypu`, `.coypub`) | Starts COYPU Builder from its source checkout with this file. Available once the checkout is set (see [Home and tools](02-home-and-tools.md#coypu-builder-from-a-source-checkout)). |
| **Open read-only** (`.coypub`) | Starts COYPU Builder with this project for reading. Builder takes no lock, so somebody else can edit the project meanwhile, and it refuses changes. **Save As…** makes a copy you can edit. This holds until you open another file in that window. A Builder that is too old for this is not started. |
| **Show in folder** | Opens the folder in Windows Explorer with the file selected. |
| **Open with the default app** | Opens the file in the program Windows uses for its type. |

For your safety, **Open with the default app** is offered only for documents and data — PDF, images, CSV,
text, Markdown, HTML, JSON, GeoJSON, XML, LandXML, Excel, Word and DXF. The Launcher never opens programs,
scripts or shortcuts this way.

## Limits

Large files are read only as far as a preview needs: LandXML up to 512 MB, images up to 20 MB, the first
256 kB of a text file. Plots are thinned to 20,000 points; the shape stays the same.
