# The railway map

`railway.json` holds the railway lines and stations of Czechia for the home screen.

**Licence:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The file is a database derived from
OpenStreetMap, so it is not under the MIT licence of the program. Whoever passes on a changed copy keeps the licence and
the credit. The credit on the map must stay.

| Key | Contents |
|---|---|
| `lines` | Number of the line in the timetable (may be empty) and its name |
| `pieces` | The lines that use a piece of track (indexes into `lines`; empty when no named line does) and its course, longitude and latitude |
| `stations`, `stops` | Stations, and halts: name, longitude, latitude |

## How it was made

1. The tracks: [Overture Maps](https://overturemaps.org), release 2026-12-16, theme transportation, subtype rail, classes
   `standard_gauge` and `narrow_gauge`, without the ones marked as abandoned, disused or under construction. The class
   `unknown` is left out: it holds planned high-speed lines and removed tracks.
2. Parallel tracks were joined into one line, cut at junctions and simplified to 160 m. So the map shows where a line
   runs, not its geometry; the largest scale of the map (40 pixels a kilometre) follows from that.
3. The names: the relations of the type `route=railway` and `route=tracks` in the OpenStreetMap planet of 2026-12-28 that
   carry a number of the public timetable. Overture says which way of OpenStreetMap each track comes from, and so which
   relation it belongs to. Notes of the mappers in the names were taken out. No line and no name was made up: a piece
   without a named relation stays without a name.
4. The stations: Overture, theme base, type infrastructure, classes `railway_station` and `railway_halt`, with a name, at
   most 600 m from a line, without the underground and tourist railways.

Known differences: OpenStreetMap still has some earlier numbers and names of the timetable (for example 191 and 192), and
stations closed not long ago. Correct them in OpenStreetMap, not here, and make the file again.

`cz.ts` holds the border (Natural Earth 1:10m, public domain, simplified) and the towns named at a small scale.
