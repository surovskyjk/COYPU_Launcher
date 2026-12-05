import type { Article } from '../types';
import { odbl, osmCopyright, osmWikiRailways } from './sources';

export const openStreetMap: Article = {
  id: 'openstreetmap',
  minutes: 3,
  accent: '#3fd28b',
  title: {
    cs: 'Železniční data z OpenStreetMap',
    en: 'Railway data from OpenStreetMap',
    de: 'Bahndaten aus OpenStreetMap',
  },
  summary: {
    cs: 'Jak jsou železnice zmapovány v OpenStreetMap, co data mohou a nemohou říct a co vyžaduje licence Open Database License.',
    en: 'How railways are mapped in OpenStreetMap, what the data can and cannot tell you, and what the Open Database License requires.',
    de: 'Wie Eisenbahnen in OpenStreetMap erfasst werden, was die Daten aussagen können und was nicht, und was die Open Database License verlangt.',
  },
  body: {
    cs: `## Co je OpenStreetMap

OpenStreetMap (OSM) je svobodná, volně upravitelná mapa světa, kterou vytvářejí dobrovolníci. Její datový model je jednoduchý: **uzly** (body se souřadnicemi), **cesty** (uspořádané seznamy uzlů tvořící linie a plochy) a **relace** (skupiny jiných objektů). Význam se přidává **tagy** (značkami), tedy dvojicemi klíč=hodnota, například \`railway=rail\`. Kdokoli si může stáhnout celou databázi nebo se dotazovat na její části, například přes Overpass API, které používá COYPU Feeder.

## Jak jsou zmapovány železnice

- \`railway=rail\` označuje běžnou železniční kolej; další hodnoty pokrývají \`light_rail\`, \`tram\`, \`subway\`, \`narrow_gauge\` a tratě nepoužívané (\`disused\`), zrušené (\`abandoned\`) nebo ve výstavbě (\`construction\`).
- \`usage=main\`, \`branch\`, \`industrial\` a další popisují význam trati; \`service=siding\`, \`yard\`, \`spur\` nebo \`crossover\` označují koleje, které nejsou traťovými kolejemi (vedlejší a seřaďovací koleje, vlečky, kolejové spojky).
- \`maxspeed\`, \`electrified\` (např. \`contact_line\`), \`voltage\`, \`frequency\` a \`gauge\` (1435 pro normální rozchod) doplňují provozní údaje.
- Stanice a zastávky nesou tagy \`railway=station\` a \`railway=halt\`; výhybky, návěstidla a přejezdy mají vlastní tagy uzlů.
- **Relace** sdružují cesty: \`route=railway\` popisuje trať jako infrastrukturu, obvykle s jejím číslem, \`route=train\` vlakovou linku.

Hlavní tratě se obvykle mapují po jednotlivých kolejích, takže dvoukolejnou trať tvoří dvě souběžné cesty.

## Na co si dát pozor

Geometrie v OSM není výsledkem geodetického zaměření. Většina tratí byla obkreslena z leteckých snímků nebo záznamů GPS, takže jejich přesnost závisí na snímcích, jejich georeferencování a pečlivosti mapujících; chyby o metr i více nejsou vyloučeny. Oblouky jsou nahrazeny tětivami s libovolně zvolenou hustotou uzlů. Tagy mohou chybět, být zastaralé nebo nejednotné – hodnota \`maxspeed\` může odpovídat starému stavu a probíhající stavby nemusí být ještě zakresleny.

Pro COYPU Feeder to znamená: čára z OSM je **reference**, ne projekt. Proložená osa se jí má držet, odchylky jsou však očekávané a výsledek je nutné ověřit podle oficiálních podkladů, než se použije k čemukoli závaznému.

## Licence

Data OSM jsou poskytována pod licencí **Open Database License (ODbL) 1.0**. V praxi to znamená:

- **Uvedení zdroje**: všude, kde data použijete nebo zobrazíte, uveďte „© OpenStreetMap contributors“ (přispěvatelé OpenStreetMap) a dejte najevo, že data jsou dostupná pod ODbL.
- **Sdílení za stejných podmínek**: pokud veřejně používáte upravenou databázi – data OSM, která jste změnili nebo zkombinovali s jinými daty –, musíte ji rovněž nabídnout pod ODbL.
- **Vytvořená díla**: mapy, obrázky, zprávy a jiná díla vytvořená z dat můžete licencovat podle svého, uvedení zdroje však vyžadují. Vychází-li takové dílo z upravené databáze, musí být zpřístupněna i tato databáze (nebo popis, jak ji znovu vytvořit).

Zda se proložená osa považuje za součást databáze, nebo za vytvořené dílo, závisí na způsobu použití; OpenStreetMap Foundation k takovým případům vydává doporučení. Tento článek není právní poradenství.

## OpenRailwayMap

OpenRailwayMap je mapa postavená na datech OSM a zaměřená na železnici. Zobrazuje infrastrukturu, nejvyšší rychlosti, zabezpečovací zařízení, elektrizaci a rozchody kolejí a je nejrychlejším způsobem, jak si ověřit otagování trati, než ji načtete do Feederu.`,
    en: `## What OpenStreetMap is

OpenStreetMap (OSM) is a free, editable map of the world built by volunteers. Its data model is simple: **nodes** (points with coordinates), **ways** (ordered lists of nodes that form lines and areas) and **relations** (groups of other objects). Meaning is added through **tags**, key=value pairs such as \`railway=rail\`. Anyone can download the whole database or query parts of it, for example through the Overpass API that COYPU Feeder uses.

## How railways are mapped

- \`railway=rail\` marks an ordinary railway track; other values cover \`light_rail\`, \`tram\`, \`subway\`, \`narrow_gauge\` and lines that are \`disused\`, \`abandoned\` or under \`construction\`.
- \`usage=main\`, \`branch\`, \`industrial\` and others describe the role of a line; \`service=siding\`, \`yard\`, \`spur\` or \`crossover\` mark tracks that are not running lines (sidings, yard tracks, industrial spurs, crossovers).
- \`maxspeed\`, \`electrified\` (e.g. \`contact_line\`), \`voltage\`, \`frequency\` and \`gauge\` (1435 for standard gauge) add operational attributes.
- Stations and halts are tagged \`railway=station\` and \`railway=halt\`; switches, signals and level crossings have their own node tags.
- **Relations** group ways: \`route=railway\` describes a line as infrastructure, usually with its line number, while \`route=train\` describes a train service.

Main lines are usually mapped track by track, so a double-track line consists of two parallel ways.

## Quality caveats

OSM geometry is not survey data. Most railways were traced from aerial imagery or GPS tracks, so their accuracy depends on the imagery, its georeferencing and the care of the mapper; errors of a metre or more are possible. Curves are approximated by chords, with freely chosen node spacing. Tags can be missing, outdated or inconsistent – a \`maxspeed\` value may reflect an old state, and works in progress may not be mapped yet.

For COYPU Feeder this means that the OSM line is a **reference**, not a design. The fitted alignment should stay close to it, but deviations are expected, and the result must be checked against official sources before it is used for anything binding.

## The licence

OSM data are licensed under the **Open Database License (ODbL) 1.0**. In practice:

- **Attribution**: wherever you use or show the data, credit "© OpenStreetMap contributors" and make clear that the data are available under the ODbL.
- **Share-alike**: if you publicly use an adapted database – OSM data that you have changed or combined with other data – you must offer that database under the ODbL as well.
- **Produced works**: maps, images, reports and other works made from the data may be licensed as you choose, but they still need attribution. If such a work is based on an adapted database, that database (or a description of how to recreate it) must also be made available.

Whether a fitted alignment counts as part of a database or as a produced work depends on how it is used; the OpenStreetMap Foundation publishes guidance on such cases. This article is not legal advice.

## OpenRailwayMap

OpenRailwayMap is a map built on OSM data with a focus on railways. It shows infrastructure, maximum speeds, signalling, electrification and track gauges, and it is the quickest way to check how a line is tagged before you load it into Feeder.`,
    de: `## Was OpenStreetMap ist

OpenStreetMap (OSM) ist eine freie, bearbeitbare Weltkarte, die von Freiwilligen erstellt wird. Ihr Datenmodell ist einfach: **Knoten** (Punkte mit Koordinaten), **Wege** (geordnete Listen von Knoten, die Linien und Flächen bilden) und **Relationen** (Gruppen anderer Objekte). Die Bedeutung entsteht durch **Tags**, Schlüssel-Wert-Paare wie \`railway=rail\`. Jeder kann die gesamte Datenbank herunterladen oder Teile davon abfragen, etwa über die Overpass API, die COYPU Feeder nutzt.

## Wie Eisenbahnen erfasst werden

- \`railway=rail\` kennzeichnet ein gewöhnliches Eisenbahngleis; weitere Werte decken \`light_rail\`, \`tram\`, \`subway\`, \`narrow_gauge\` sowie stillgelegte (\`disused\`), abgebaute (\`abandoned\`) oder im Bau befindliche (\`construction\`) Strecken ab.
- \`usage=main\`, \`branch\`, \`industrial\` und weitere beschreiben die Funktion einer Strecke; \`service=siding\`, \`yard\`, \`spur\` oder \`crossover\` kennzeichnen Gleise, die keine Streckengleise sind (Neben- und Rangiergleise, Anschlussgleise, Gleisverbindungen).
- \`maxspeed\`, \`electrified\` (z. B. \`contact_line\`), \`voltage\`, \`frequency\` und \`gauge\` (1435 bei Normalspur) ergänzen betriebliche Angaben.
- Bahnhöfe und Haltepunkte tragen \`railway=station\` bzw. \`railway=halt\`; Weichen, Signale und Bahnübergänge haben eigene Knoten-Tags.
- **Relationen** fassen Wege zusammen: \`route=railway\` beschreibt eine Strecke als Infrastruktur, meist mit ihrer Streckennummer, \`route=train\` eine Zuglinie.

Hauptstrecken werden in der Regel gleisweise erfasst; eine zweigleisige Strecke besteht also aus zwei parallelen Wegen.

## Grenzen der Datenqualität

OSM-Geometrie ist keine Vermessung. Die meisten Strecken wurden von Luftbildern oder GPS-Spuren abgezeichnet; ihre Genauigkeit hängt vom Luftbild, dessen Georeferenzierung und der Sorgfalt der Mappenden ab – Fehler von einem Meter und mehr sind möglich. Bögen werden durch Sehnen angenähert, der Knotenabstand ist frei gewählt. Tags können fehlen, veraltet oder uneinheitlich sein: Ein \`maxspeed\`-Wert kann einen alten Stand wiedergeben, laufende Bauarbeiten sind womöglich noch nicht erfasst.

Für COYPU Feeder heißt das: Die OSM-Linie ist eine **Referenz**, kein Entwurf. Die angepasste Achse soll nahe an ihr bleiben, Abweichungen sind aber zu erwarten, und das Ergebnis muss anhand amtlicher Unterlagen geprüft werden, bevor es für Verbindliches verwendet wird.

## Die Lizenz

OSM-Daten stehen unter der **Open Database License (ODbL) 1.0**. In der Praxis bedeutet das:

- **Namensnennung**: Wo immer Sie die Daten nutzen oder zeigen, nennen Sie „© OpenStreetMap contributors“ (OpenStreetMap-Mitwirkende) und machen deutlich, dass die Daten unter der ODbL verfügbar sind.
- **Weitergabe unter gleichen Bedingungen**: Wenn Sie eine bearbeitete Datenbank – OSM-Daten, die Sie verändert oder mit anderen Daten kombiniert haben – öffentlich nutzen, müssen Sie diese ebenfalls unter der ODbL anbieten.
- **Erzeugte Werke**: Karten, Bilder, Berichte und andere aus den Daten erzeugte Werke können Sie beliebig lizenzieren, die Namensnennung bleibt aber Pflicht. Beruht ein solches Werk auf einer bearbeiteten Datenbank, muss auch diese Datenbank (oder eine Beschreibung, wie sie sich nachbilden lässt) zugänglich gemacht werden.

Ob eine angepasste Achse als Teil einer Datenbank oder als erzeugtes Werk gilt, hängt von der Verwendung ab; die OpenStreetMap Foundation veröffentlicht dazu Leitlinien. Dieser Artikel ist keine Rechtsberatung.

## OpenRailwayMap

OpenRailwayMap ist eine auf OSM-Daten aufbauende Karte mit Schwerpunkt Eisenbahn. Sie zeigt Infrastruktur, Höchstgeschwindigkeiten, Signaltechnik, Elektrifizierung und Spurweiten und ist der schnellste Weg, die Erfassung einer Strecke zu prüfen, bevor man sie in Feeder lädt.`,
  },
  sources: [osmCopyright, odbl, osmWikiRailways],
};
