# German terms

Czech is the source text. This page says which German word the program uses for a term that has several, and why. The
interface is in `src/i18n/de.ts`, the guides and the academy in `src/content`. A test checks that every word in the
column "Used now" is still used, so the page cannot go out of date.

On 2027-01-01 the terms were compared with the *Handbuch Eisenbahninfrastruktur* (4th edition, 2025), "HEI" below, with
the page where the word is used. The book is protected by copyright: **nothing from it belongs in this repository**, not
even a short passage, a picture or a table.

"Manual" means the table of terms in the COYPU design manual (`docs/language.md` there).

## Found in the handbook

| Czech | English | Used now | Not used | Source and reason |
|---|---|---|---|---|
| staničení | chainage | Stationierung | Kilometrierung | HEI 1076. Stationierung is the distance along an alignment, Kilometrierung the official kilometres of the line, which may jump. The manual has Kilometrierung for both; this is on the list for it. |
| směrové poměry | horizontal alignment | Trassierung im Grundriss | Linienführung | HEI 347. The drawing itself is the Lageplan. |
| výškové řešení | vertical alignment | Trassierung im Aufriss | Trassierung im Höhenplan | HEI 43, 345. The line itself is the Gradiente. |
| podélný profil | vertical profile | Höhenplan | Längsschnitt | HEI 168, together with Lageplan. |
| osa koleje | track alignment | Gleisachse | Trasse | HEI 342. Short "Achse" is used where the track is clear. |
| vrchol tečnového polygonu | point of intersection (PI) | Tangentenschnittpunkt | Polygonpunkt | HEI 100, 108, there for turnouts. |
| úhel odklonu tečen | deflection angle | Richtungsänderung | Ablenkungswinkel | HEI 361. |
| odsazení oblouku | shift of the arc | Abrückmaß | Abrückung | HEI 357. Abrückung alone is a track moved sideways. |
| lomový bod nivelety | point of vertical intersection | Neigungswechsel | Gradientenknickpunkt | HEI 346. The word also covers the place with its vertical curve. |
| nevyrovnané příčné zrychlení | uncompensated lateral acceleration | unausgeglichene Seitenbeschleunigung | freie Seitenbeschleunigung, Querbeschleunigung | HEI 355. |
| profese | discipline | Fachdisziplin | Fachbereich | HEI 1082. Fachbereich is a department, Gewerk a trade on the building site. |

## The Czech code TUDU

TUDU identifies a part of the Czech network: four characters for the traťový úsek and two for the definiční úsek. There
is no such code in other countries, so the Launcher names what it is for and adds TUDU in brackets.

| Czech | English | Used now | Not used | Source and reason |
|---|---|---|---|---|
| traťový úsek | line section | Streckenabschnitt | Gleisabschnitt | Word of the infrastructure register of DB InfraGO, there between two Betriebsstellen. In English, a "track section" is a part of the signalling. |
| definiční úsek | line subsection | Unterabschnitt | Definitionsabschnitt | Our own word; the literal translation says nothing outside Czechia. |
| kód TUDU | section code | Abschnittskennung | Streckenschlüssel | After "nationale Streckenkennung", the word for the national line identification in the same register. |

What stands in its place elsewhere: in Germany the number of the line (HEI 411) with the Kilometrierung, in the European
register of infrastructure (RINF) the national line identification and the section of line between two operational points.

## Still to be confirmed

The handbook does not cover these. Somebody who works with the term should confirm it or choose the other one. Then
change it everywhere at once and correct its row here.

| Czech | English | Used now | Other possibility | Why it is not certain |
|---|---|---|---|---|
| kilometrická poloha | kilometre position | Streckenkilometer | Bahnkilometer, km-Lage | Depends on the infrastructure manager. |
| pás trati | alignment strip | Streckenband | Bandplan, Streifenplan | Our own name for the narrow drawing on the home screen. |
| pozemek, parcela | parcel | Flurstück | Parzelle, Grundstück | Flurstück in Germany, Grundstück in Austria, Parzelle in Switzerland. |
| katastrální území | cadastral area | Katastralgemeinde | Gemarkung | The Austrian word is nearer to the Czech one; in Germany it is Gemarkung. |
| zábor | land take | Grundinanspruchnahme | Flächeninanspruchnahme, Grunderwerb | Grunderwerb is only the purchase, not the temporary use. |
| věcné břemeno | easement | Dienstbarkeit | Grunddienstbarkeit | Dienstbarkeit is the wider word. |
| list vlastnictví | title deed | Eigentumsblatt | Grundbuchblatt | Czech document; the Czech name stays in brackets. |
| předání | transmittal | Übergabe | Planlieferung, Planversand | Offices often keep the English Transmittal. |
| vhodnost | suitability | Eignung | Eignungsstatus, Verwendungszweck | To be compared with the German edition of ISO 19650. |
| původce | originator | Ersteller | Urheber, Verfasser | The same. |
| část | volume | Abschnitt | Teilsystem, Bereich | A volume of the standard is a part of the project, not always a section of the line. |
| rozpracováno, sdíleno, publikováno | work in progress, shared, published | In Bearbeitung, Geteilt, Veröffentlicht | Freigegeben for shared | Freigegeben would also mean approved, so the Launcher does not use it for a state. |
| zaznamenat verzi | record a version | Version erfassen | Version festhalten, Version ablegen | Our own word; it must not sound like saving the file. |
