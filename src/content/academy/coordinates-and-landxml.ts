import type { Article } from '../types';
import { epsg4326, epsg5514, landXml } from './sources';

export const coordinatesAndLandXml: Article = {
  id: 'coordinates-and-landxml',
  minutes: 4,
  accent: '#ff8a3d',
  title: {
    cs: 'Souřadnice, staničení a LandXML',
    en: 'Coordinates, chainage and LandXML',
    de: 'Koordinaten, Stationierung und LandXML',
  },
  summary: {
    cs: 'Proč se geometrie počítá v metrech, jak se zapisují souřadnice S-JTSK/Křovák, co je staničení a jak je uspořádán soubor osy ve formátu LandXML 1.2.',
    en: 'Why geometry is computed in metres, how S-JTSK/Křovák coordinates are written, what chainage means, and how a LandXML 1.2 alignment file is organised.',
    de: 'Warum Geometrie in Metern gerechnet wird, wie S-JTSK/Křovák-Koordinaten geschrieben werden, was Stationierung bedeutet und wie eine LandXML-1.2-Achsdatei aufgebaut ist.',
  },
  body: {
    cs: `## Stupně nejsou metry

**WGS 84** (EPSG:4326) udává polohu zeměpisnou šířkou a délkou ve stupních na elipsoidu. Tak data ukládají přijímače GNSS, webové mapy i OpenStreetMap. Stupně jsou však úhly: jeden stupeň zeměpisné šířky odpovídá asi 111 km, jeden stupeň zeměpisné délky na 50. rovnoběžce jen asi 72 km a poměr se mění se zeměpisnou šířkou. Poloměry, délky přechodnic ani odchylky v takových jednotkách rozumně počítat nelze.

Nástroje COYPU proto počítají geometrii v **rovinném souřadnicovém systému** v metrech a WGS 84 používají jen na rozhraní s mapou a daty OSM. Kartografické zobrazení vždy mírně zkresluje délky; u národních systémů jde o centimetry až decimetry na kilometr, což pro práci s osou v této fázi stačí.

## S-JTSK a Křovákovo zobrazení

Český národní systém je **S-JTSK** s **Křovákovým zobrazením** – dvojitým konformním kuželovým zobrazením v obecné poloze, navrženým pro bývalé Československo. V původní podobě míří osa **Y na západ** a osa **X na jih** a počátek leží daleko na severovýchodě, takže všechny body na území státu mají kladné souřadnice: Y ve stovkách tisíc metrů, X kolem jednoho milionu. Souřadnice se tradičně zapisují v pořadí Y, X.

Programy GIS dávají přednost osám mířícím na východ a na sever. **EPSG:5514** („S-JTSK / Krovak East North“) obě hodnoty jednoduše obrací: \`E = −Y\`, \`N = −X\`. České souřadnice v EPSG:5514 jsou proto v obou osách záporné. Záměna obou konvencí je klasická chyba; bod se špatnými znaménky nebo prohozeným pořadím se ocitne daleko mimo republiku.

## ETRS89 / UTM

Druhou běžnou volbou je evropský systém **ETRS89** se zobrazením UTM. Česko leží převážně v pásu UTM 33N (EPSG:25833); jeho nejvýchodnější část, východně od 18° v. d., spadá do pásu 34N.

## Staničení

Poloha podél osy se udává **staničením**: vzdáleností od počátečního bodu měřenou po ose. Nástroje COYPU používají absolutní metry od začátku osy (\`staStart\` v LandXML). V železniční praxi se navíc používá **kilometrická poloha** na trati, zapisovaná v kilometrech na tři desetinná místa; ta může obsahovat skoky v místech, kde byla trať přestavěna a znovu zaměřena. Převod mezi oběma je samostatný krok a obě veličiny se nesmějí zaměňovat.

## LandXML 1.2

LandXML je otevřený formát XML pro data stavebního inženýrství. Soubor s osou obsahuje:

- \`Units\` a případně \`CoordinateSystem\`,
- \`Alignments\` → \`Alignment\` (název, délka, \`staStart\`),
  - \`CoordGeom\`: směrové řešení jako uspořádaný seznam prvků \`Line\`, \`Spiral\` a \`Curve\`; přechodnice nesou \`length\`, \`radiusStart\`, \`radiusEnd\`, smysl otáčení a \`spiType="clothoid"\`, oblouky poloměr, smysl otáčení a počáteční bod, střed a koncový bod,
  - \`Profile\` → \`ProfAlign\`: výškové řešení jako lomové body nivelety (\`PVI\`) se staničením a výškou, případně s výškovými oblouky (\`ParaCurve\`, \`CircCurve\`).

Body se zapisují jako čísla oddělená mezerou v pořadí **severní souřadnice, východní souřadnice** (a výška) – tedy opačně než obvyklé x, y. Spolu se znaménkovými konvencemi Křovákova zobrazení je to hlavní zdroj chyb při výměně dat; program, který soubor čte, proto musí vědět, jaké pořadí a znaménka soubor používá.

## Jak to využívají nástroje COYPU

COYPU Feeder exportuje proloženou osu a její niveletu do LandXML 1.2. COYPU tento soubor načítá pro návrh převýšení, výpočet dovolených rychlostí a simulaci jízdní doby a COYPU Builder (v rané fázi vývoje) jej používá jako osu svého 3D modelu. Protože jsou prvky uloženy s přesnými parametry, a ne jako hustá lomená čára, rekonstruuje každý nástroj stejnou geometrii.`,
    en: `## Degrees are not metres

**WGS 84** (EPSG:4326) gives positions as latitude and longitude in degrees on an ellipsoid. That is how GNSS receivers, web maps and OpenStreetMap store data. Degrees, however, are angles: one degree of latitude is about 111 km, one degree of longitude only about 72 km at 50° N, and the ratio changes with latitude. Radii, transition lengths and deviations cannot be computed sensibly in such units.

The COYPU tools therefore compute geometry in a **projected coordinate reference system** in metres and use WGS 84 only at the boundary to maps and OSM data. Every map projection distorts lengths slightly – by centimetres to decimetres per kilometre in national systems, which is acceptable at this stage.

## S-JTSK and the Křovák projection

The Czech national system is **S-JTSK** with the **Křovák projection**, an oblique conformal conic projection designed for the former Czechoslovakia. In its original form the **Y axis points west** and the **X axis points south**, with the origin far to the north-east, so every point in the country has positive coordinates: Y in the hundreds of thousands of metres, X around one million. Coordinates are traditionally written in the order Y, X.

GIS software prefers axes that point east and north. **EPSG:5514** ("S-JTSK / Krovak East North") simply negates both values: \`E = −Y\`, \`N = −X\`. Czech coordinates in EPSG:5514 are therefore negative on both axes. Mixing them up is a classic error: a point with wrong signs or a swapped order lands far outside the country.

## ETRS89 / UTM

The second common choice is the European system **ETRS89** with the UTM projection. Czechia lies mostly in UTM zone 33N (EPSG:25833); its easternmost part, east of 18° E, falls into zone 34N.

## Chainage

A position along the alignment is given by its **chainage** (stationing): the distance from a reference point measured along the centreline. The COYPU tools use absolute metres from the start of the alignment (\`staStart\` in LandXML). Railway practice also uses the **kilometre position** along a line, written in kilometres with three decimals; it can contain jumps where a line was rebuilt and re-measured. Converting between the two is a separate step; never confuse them.

## LandXML 1.2

LandXML is an open XML format for civil-engineering data. An alignment file contains:

- \`Units\` and optionally \`CoordinateSystem\`,
- \`Alignments\` → \`Alignment\` (name, length, \`staStart\`),
  - \`CoordGeom\`: the horizontal alignment as an ordered list of \`Line\`, \`Spiral\` and \`Curve\` elements; spirals carry \`length\`, \`radiusStart\`, \`radiusEnd\`, rotation and \`spiType="clothoid"\`; curves carry radius, rotation and their start, centre and end points,
  - \`Profile\` → \`ProfAlign\`: the vertical alignment as PVIs (\`PVI\`) with station and elevation, optionally with vertical curves (\`ParaCurve\`, \`CircCurve\`).

Points are written as space-separated numbers in the order **northing, easting** (and elevation) – the opposite of the usual x, y. Together with the Křovák sign conventions, this is the main source of exchange errors: a reader must know which order and signs a file uses.

## How the COYPU tools use it

COYPU Feeder exports the fitted alignment and its grade line as LandXML 1.2. COYPU reads that file for cant design, permissible speeds and running-time simulation, and COYPU Builder (in early development) uses it as the axis of its 3D model. Because the elements are stored with exact parameters rather than as a dense polyline, every tool reconstructs the same geometry.`,
    de: `## Grad sind keine Meter

**WGS 84** (EPSG:4326) gibt Positionen als geografische Breite und Länge in Grad auf einem Ellipsoid an. So speichern GNSS-Empfänger, Webkarten und OpenStreetMap ihre Daten. Grad sind jedoch Winkel: Ein Breitengrad entspricht etwa 111 km, ein Längengrad auf 50° N nur etwa 72 km, und das Verhältnis ändert sich mit der Breite. Radien, Übergangsbogenlängen und Abweichungen lassen sich in solchen Einheiten nicht sinnvoll berechnen.

Die COYPU-Werkzeuge rechnen die Geometrie deshalb in einem **projizierten Koordinatenreferenzsystem** in Metern und verwenden WGS 84 nur an der Schnittstelle zu Karten und OSM-Daten. Jede Kartenprojektion verzerrt Längen geringfügig; bei nationalen Systemen liegt der Maßstabsfehler bei Zentimetern bis Dezimetern je Kilometer – für die Arbeit an der Achse in dieser Phase ausreichend.

## S-JTSK und die Křovák-Projektion

Das tschechische Landessystem ist **S-JTSK** mit der **Křovák-Projektion**, einer schiefachsigen winkeltreuen Kegelprojektion, die für die frühere Tschechoslowakei entworfen wurde. In der ursprünglichen Form zeigt die **Y-Achse nach Westen** und die **X-Achse nach Süden**, der Ursprung liegt weit im Nordosten, sodass alle Punkte des Landes positive Koordinaten haben: Y im Bereich von Hunderttausenden Metern, X um eine Million. Traditionell werden die Koordinaten in der Reihenfolge Y, X geschrieben.

GIS-Software bevorzugt Achsen nach Osten und Norden. **EPSG:5514** („S-JTSK / Krovak East North“) kehrt einfach beide Vorzeichen um: \`E = −Y\`, \`N = −X\`. Tschechische Koordinaten in EPSG:5514 sind daher in beiden Achsen negativ. Die beiden Konventionen zu verwechseln, ist ein klassischer Fehler; ein Punkt mit falschen Vorzeichen oder vertauschter Reihenfolge landet weit außerhalb des Landes.

## ETRS89 / UTM

Die zweite gängige Wahl ist das europäische System **ETRS89** mit UTM-Projektion. Tschechien liegt überwiegend in der UTM-Zone 33N (EPSG:25833); der östlichste Teil, östlich von 18° O, fällt in die Zone 34N.

## Stationierung

Eine Position entlang der Achse wird durch ihre **Station** angegeben: den entlang der Achse gemessenen Abstand von einem Bezugspunkt. Die COYPU-Werkzeuge verwenden absolute Meter ab dem Achsanfang (\`staStart\` in LandXML). In der Bahnpraxis gibt es zusätzlich die **Kilometrierung** der Strecke, in Kilometern mit drei Nachkommastellen; sie kann Kilometersprünge enthalten, wo eine Strecke umgebaut und neu vermessen wurde. Die Umrechnung zwischen beiden ist ein eigener Schritt, und die beiden Größen dürfen nicht verwechselt werden.

## LandXML 1.2

LandXML ist ein offenes XML-Format für Daten des Bauingenieurwesens. Eine Achsdatei enthält:

- \`Units\` und optional \`CoordinateSystem\`,
- \`Alignments\` → \`Alignment\` (Name, Länge, \`staStart\`),
  - \`CoordGeom\`: den Lageplan als geordnete Liste von \`Line\`-, \`Spiral\`- und \`Curve\`-Elementen; Übergangsbögen tragen \`length\`, \`radiusStart\`, \`radiusEnd\`, den Drehsinn und \`spiType="clothoid"\`, Kreisbögen Radius, Drehsinn sowie Anfangs-, Mittel- und Endpunkt,
  - \`Profile\` → \`ProfAlign\`: den Höhenplan als Neigungswechsel (\`PVI\`) mit Station und Höhe, optional mit Ausrundungen (\`ParaCurve\`, \`CircCurve\`).

Punkte werden als durch Leerzeichen getrennte Zahlen in der Reihenfolge **Nordwert, Ostwert** (und Höhe) geschrieben – umgekehrt zum üblichen x, y. Zusammen mit den Vorzeichenkonventionen der Křovák-Projektion ist das die häufigste Fehlerquelle beim Datenaustausch; ein Programm, das eine Datei liest, muss daher wissen, welche Reihenfolge und welche Vorzeichen sie verwendet.

## Wie die COYPU-Werkzeuge es nutzen

COYPU Feeder exportiert die angepasste Achse und ihre Gradiente als LandXML 1.2. COYPU liest diese Datei für die Überhöhungsplanung, die zulässigen Geschwindigkeiten und die Fahrzeitsimulation, und COYPU Builder (in früher Entwicklung) verwendet sie als Achse seines 3D-Modells. Weil die Elemente mit exakten Parametern statt als dichte Polylinie gespeichert sind, rekonstruiert jedes Werkzeug dieselbe Geometrie.`,
  },
  sources: [epsg5514, epsg4326, landXml],
};
