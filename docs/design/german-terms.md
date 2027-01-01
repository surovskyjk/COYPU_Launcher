# German terms to be checked

Czech is the source text. The German words below are the best choice we could make without a person who designs
railways in German, so each of them is **not certain**. Everything else in the German interface, the guides and the
academy was read and seems safe.

Somebody who works with the term should confirm it or choose the other one. Then change it everywhere at once (the
interface in `src/i18n/de.ts`, the guides and the academy in `src/content`) and delete its row here. A test checks that
every word in the column "Used now" is still used, so the list cannot go out of date.

"Manual" means the table of terms in the COYPU design manual (`docs/language.md` there). It says itself that its German
words still need a check.

## Railway and surveying

| Czech | English | Used now | Other possibility | Why it is not certain |
|---|---|---|---|---|
| staničení | chainage | Kilometrierung | Stationierung | The manual has Kilometrierung. In a design, the distance along an alignment is usually Stationierung; Kilometrierung is the official kilometres of the line, which may jump. The Launcher shows the first one. |
| kilometrická poloha | kilometre position | Streckenkilometer | Bahnkilometer, km-Lage | Depends on the infrastructure manager. |
| směrové poměry | horizontal alignment | Trassierung im Grundriss | Trassierung im Lageplan, Linienführung | The manual has Grundriss. The Launcher calls the drawing itself Lageplan. |
| osa koleje | track alignment | Gleisachse | Achse, Trasse | Short "Achse" is used where the track is clear. |
| pás trati | alignment strip | Streckenband | Bandplan, Streifenplan | Our own name for the narrow drawing on the home screen. |
| vrchol tečnového polygonu | point of intersection (PI) | Tangentenschnittpunkt | Polygonpunkt | Programs often keep the English PI. |
| úhel odklonu tečen | deflection angle | Ablenkungswinkel | Richtungsänderungswinkel, Tangentenwinkel | Different in textbooks and programs. |
| odsazení oblouku | shift of the arc | Abrückung | Einrückung, Tangentenabrückung | Different in textbooks. |
| lomový bod nivelety | point of vertical intersection | Neigungswechsel | Gradientenknickpunkt, TS-Punkt | Neigungswechsel may also mean the whole place with its vertical curve. |
| podélný profil | vertical profile | Längsschnitt | Höhenplan | Both are used; the academy speaks of the Höhenplan for the design and of the Längsschnitt for the drawing. |
| traťový úsek, definiční úsek | track section, definition section | Definitionsabschnitt | Czech word in brackets | Terms of the Czech network, there is no German one. |
| kód TUDU | track unit code | Streckenschlüssel (TUDU) | TUDU-Code | The same: a Czech code. |
| nevyrovnané příčné zrychlení | uncompensated lateral acceleration | freie Seitenbeschleunigung | unausgeglichene Querbeschleunigung | The first is older railway German, the second is nearer to the standards. |

## Land

| Czech | English | Used now | Other possibility | Why it is not certain |
|---|---|---|---|---|
| pozemek, parcela | parcel | Flurstück | Parzelle, Grundstück | Flurstück in Germany, Grundstück in Austria, Parzelle in Switzerland. |
| katastrální území | cadastral area | Katastralgemeinde | Gemarkung | The Austrian word is nearer to the Czech one; in Germany it is Gemarkung. |
| zábor | land take | Grundinanspruchnahme | Flächeninanspruchnahme, Grunderwerb | Grunderwerb is only the purchase, not the temporary use. |
| věcné břemeno | easement | Dienstbarkeit | Grunddienstbarkeit | Dienstbarkeit is the wider word. |
| list vlastnictví | title deed | Eigentumsblatt | Grundbuchblatt | Czech document; the Czech name stays in brackets. |

## Projects by ISO 19650

| Czech | English | Used now | Other possibility | Why it is not certain |
|---|---|---|---|---|
| předání | transmittal | Übergabe | Planlieferung, Planversand | Offices often keep the English Transmittal. |
| vhodnost | suitability | Eignung | Eignungsstatus, Verwendungszweck | To be compared with the German edition of the standard. |
| původce | originator | Ersteller | Urheber, Verfasser | The same. |
| profese | discipline | Fachbereich | Fachdisziplin, Gewerk | Gewerk is common on a building site, less so in railway design. |
| část | volume | Abschnitt | Teilsystem, Bereich | A volume of the standard is a part of the project, not always a section of the line. |
| rozpracováno, sdíleno, publikováno | work in progress, shared, published | In Bearbeitung, Geteilt, Veröffentlicht | Freigegeben for shared | Freigegeben would also mean approved, so the Launcher does not use it for a state. |
| zaznamenat verzi | record a version | Version erfassen | Version festhalten, Version ablegen | Our own word; it must not sound like saving the file. |
