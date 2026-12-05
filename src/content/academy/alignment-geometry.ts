import type { Article } from '../types';
import { landXml, osmWikiRailways } from './sources';

export const alignmentGeometry: Article = {
  id: 'alignment-geometry',
  minutes: 4,
  accent: '#3fd28b',
  title: {
    cs: 'Geometrie osy koleje: přímé, oblouky a přechodnice',
    en: 'Alignment geometry: straights, curves and transitions',
    de: 'Trassierungsgeometrie: Geraden, Kreisbögen und Übergangsbögen',
  },
  summary: {
    cs: 'Tři základní prvky směrového řešení, proč jsou potřeba přechodnice ve tvaru klotoidy a čím se proložená osa liší od lomené čáry z OpenStreetMap.',
    en: 'The three building blocks of a horizontal alignment, why clothoid transitions are needed, and how a fitted alignment differs from an OpenStreetMap polyline.',
    de: 'Die drei Grundelemente der Trassierung im Lageplan, warum Übergangsbögen als Klothoiden ausgebildet werden und worin sich eine angepasste Achse von einer OpenStreetMap-Polylinie unterscheidet.',
  },
  body: {
    cs: `## Tři základní prvky

Směrové řešení železniční trati – osa koleje při pohledu shora – se skládá jen ze tří druhů prvků:

- **Přímá**: nulová křivost, stálý směr.
- **Kružnicový oblouk**: stálý poloměr \`R\`, tedy stálá křivost \`κ = 1/R\`.
- **Přechodnice**: křivost se plynule mění z jedné hodnoty na druhou, typicky z 0 v přímé na \`1/R\` na začátku oblouku.

Běžný oblouk má tedy sled přímá → přechodnice → oblouk → přechodnice → přímá. Oblouky mohou následovat i těsně po sobě, a to stejnosměrné i protisměrné.

## Proč přechodnice

Kdyby přímá navazovala přímo na oblouk, křivost by v jediném bodě skočila z 0 na \`1/R\`. Vlak by v tomto místě pocítil náhlou změnu příčného zrychlení (\`a = v² / R\`) a kolej by zatížila nárazová příčná síla. Ani převýšení (zvýšení vnější kolejnice, viz článek o převýšení a rychlosti) nemůže vzniknout skokem – musí se zřídit vzestupnicí na určité délce koleje. Tuto délku poskytuje přechodnice: křivost i převýšení rostou současně, nevyrovnané příčné zrychlení se zvyšuje postupně a jeho časová změna (ryv) zůstává omezená.

## Klotoida

Nejčastějším tvarem přechodnice je **klotoida** (Eulerova spirála). Její křivost roste lineárně s délkou \`s\`:

\`κ(s) = s / A²\`

kde \`A\` je parametr klotoidy v metrech. Na konci přechodnice délky \`L\` musí být křivost rovna \`1/R\`, z čehož plyne \`A² = R · L\`. Přechodnice délky \`L\` změní směr o \`L / (2R)\` radiánů a odsadí kružnicový oblouk dovnitř přibližně o \`L² / (24R)\`. V praxi se používají i jiné tvary, například kubická parabola nebo přechodnice s nelineárním průběhem křivosti (třeba Blossova křivka); COYPU Feeder používá skutečné klotoidy.

## Tečnový polygon a vrchol

Návrh obvykle vychází z **tečnového polygonu**: řetězce přímek, jejichž průsečíky jsou **vrcholy** (PI, z anglického point of intersection). V každém vrcholu se směr změní o **úhel odklonu tečen** \`α\`, který se rovná středovému úhlu celého oblouku. Oblouk vložený do vrcholu musí směr změnit přesně o \`α\`; při dvou stejných přechodnicích se samotný kružnicový oblouk stočí jen o \`α − L/R\`. Vyjde-li tato hodnota záporná, zvolený poloměr a délky přechodnic se do vrcholu nevejdou a je nutné změnit poloměr, přechodnice nebo polygon.

## Spojitost

- **C0** – spojitá poloha: mezi prvky nejsou mezery.
- **C1** – spojitý směr: osa nemá zlomy.
- **C2** – spojitá křivost: křivost se nemění skokem.

Sled přímá → klotoida → oblouk → klotoida → přímá je spojitý ve třídě C2. Kde oblouk navazuje na přímou bez přechodnice, je spojitost jen C1. COYPU Feeder vytváří osy, které jsou spojité alespoň ve třídě C1.

## Proložená osa a lomená čára z OSM

Železniční trať v OpenStreetMap je lomená čára: přímé úsečky mezi body (uzly). Každý uzel je malý zlom, čára je tedy spojitá jen ve třídě C0 a veškerá její křivost je soustředěna do vrcholů – lomená čára nemá poloměr, přechodnici ani definované staničení. Hustota uzlů závisí na tom, kdo čáru kreslil.

Proložená osa nahradí stovky uzlů několika prvky s výslovně danými parametry (poloměr, délka přechodnice, délka prvku, staničení). Proložení je kompromis: prvky mají zůstat blízko referenční lomené čáry (měřeno maximální a průměrnou odchylkou nebo RMSE), a přitom jich má být málo a mají tvořit hladkou geometrii, která dává smysl z hlediska návrhu železnice. Teprve z takové geometrie lze spočítat převýšení, dovolenou rychlost a jízdní dobu.`,
    en: `## Three building blocks

A horizontal alignment – the track centreline seen from above – consists of only three types of element:

- **Straight** (tangent): zero curvature, constant direction.
- **Circular curve**: constant radius \`R\`, and therefore constant curvature \`κ = 1/R\`.
- **Transition curve**: curvature changes gradually from one value to another, typically from 0 on the straight to \`1/R\` at the start of the arc.

A typical curve therefore reads straight → transition → arc → transition → straight. Curves can also follow one another directly, in the same or opposite direction (reverse curves).

## Why transitions exist

If a straight were joined directly to an arc, curvature would jump from 0 to \`1/R\` at a single point. A train passing that point would feel a sudden jump in lateral acceleration (\`a = v² / R\`), and the track would receive an impact-like lateral force. Cant – the raised outer rail, see the article on cant and speed – cannot jump either: it has to be built up along a cant ramp. The transition curve provides that length. Curvature and cant grow together, the uncompensated lateral acceleration increases gradually, and its rate of change (jerk) stays limited.

## The clothoid

The most common transition is the **clothoid** (Euler spiral). Its curvature grows linearly with length \`s\`:

\`κ(s) = s / A²\`

where \`A\` is the clothoid parameter in metres. At the end of a transition of length \`L\` the curvature must equal \`1/R\`, which gives \`A² = R · L\`. A transition of length \`L\` turns the direction by \`L / (2R)\` radians and shifts the circular arc inwards by approximately \`L² / (24R)\`. Other shapes exist too, such as the cubic parabola or curves with non-linear curvature (e.g. the Bloss curve); COYPU Feeder uses true clothoids.

## Tangent polygon and PI

Design usually starts from the **tangent polygon**: a chain of straight lines whose intersections are the **PIs** (points of intersection). At each PI the direction changes by the **deflection angle** \`α\`, which equals the central angle of the whole curve. The curve fitted into that corner must turn by exactly \`α\`; with two equal transitions, the circular arc itself turns by only \`α − L/R\`. If that value is negative, the radius and transitions do not fit into the corner, and the radius, the transitions or the polygon must change.

## Continuity

- **C0** – continuous position: no gaps between elements.
- **C1** – continuous direction: no kinks.
- **C2** – continuous curvature: no jumps in curvature.

The sequence straight → clothoid → arc → clothoid → straight is C2-continuous. Where an arc meets a straight without a transition, the chain is only C1. COYPU Feeder produces alignments that are at least C1-continuous.

## Fitted alignment versus OSM polyline

A railway in OpenStreetMap is a polyline: straight segments between points (nodes). Every node is a small kink, so the line is only C0 and all its curvature sits in the vertices – a polyline has no radius, no transition and no defined stationing. Node spacing depends on whoever drew the line.

A fitted alignment replaces hundreds of nodes with a few elements with explicit parameters (radius, transition length, length, station). Fitting is a compromise: the elements should stay close to the reference polyline (measured as maximum and mean deviation or RMSE), yet be few and form a smooth, plausible railway geometry. Only such a geometry can be used to compute cant, permissible speed and running time.`,
    de: `## Drei Grundelemente

Die Trassierung einer Eisenbahn im Lageplan – die Gleisachse von oben gesehen – setzt sich aus nur drei Elementtypen zusammen:

- **Gerade**: Krümmung null, konstante Richtung.
- **Kreisbogen**: konstanter Radius \`R\`, also konstante Krümmung \`κ = 1/R\`.
- **Übergangsbogen**: Die Krümmung ändert sich stetig von einem Wert zum anderen, typischerweise von 0 in der Geraden auf \`1/R\` am Beginn des Kreisbogens.

Ein typischer Bogen lautet also Gerade → Übergangsbogen → Kreisbogen → Übergangsbogen → Gerade. Bögen können auch unmittelbar aufeinander folgen, gleichsinnig oder als Gegenbogen.

## Warum Übergangsbögen?

Schließt ein Kreisbogen unmittelbar an eine Gerade an, springt die Krümmung in einem einzigen Punkt von 0 auf \`1/R\`. Ein Zug erfährt dort einen plötzlichen Sprung der Querbeschleunigung (\`a = v² / R\`), das Gleis eine stoßartige Querkraft. Auch die Überhöhung – die angehobene äußere Schiene, siehe den Artikel zu Überhöhung und Geschwindigkeit – kann nicht springen, sondern muss über eine Überhöhungsrampe aufgebaut werden. Diese Länge liefert der Übergangsbogen: Krümmung und Überhöhung wachsen gemeinsam, die freie Seitenbeschleunigung nimmt allmählich zu, und ihre zeitliche Änderung (der Ruck) bleibt begrenzt.

## Die Klothoide

Die häufigste Form des Übergangsbogens ist die **Klothoide** (Euler-Spirale). Ihre Krümmung wächst linear mit der Länge \`s\`:

\`κ(s) = s / A²\`

Dabei ist \`A\` der Klothoidenparameter in Metern. Am Ende eines Übergangsbogens der Länge \`L\` muss die Krümmung \`1/R\` betragen, daraus folgt \`A² = R · L\`. Ein Übergangsbogen der Länge \`L\` ändert die Richtung um \`L / (2R)\` im Bogenmaß und rückt den Kreisbogen um etwa \`L² / (24R)\` nach innen ab. In der Praxis gibt es auch andere Formen, etwa die kubische Parabel oder Übergangsbögen mit nichtlinearem Krümmungsverlauf (zum Beispiel die Bloss-Kurve); COYPU Feeder verwendet echte Klothoiden.

## Tangentenpolygon und Tangentenschnittpunkt

Der Entwurf beginnt meist mit dem **Tangentenpolygon**: einer Folge von Geraden, deren Schnittpunkte die **Tangentenschnittpunkte** sind (PI, englisch point of intersection). In jedem Schnittpunkt ändert sich die Richtung um den **Ablenkungswinkel** \`α\`, der dem Zentriwinkel des gesamten Bogens entspricht. Der eingepasste Bogen muss die Richtung genau um \`α\` ändern; bei zwei gleichen Übergangsbögen dreht sich der Kreisbogen selbst nur um \`α − L/R\`. Wird dieser Wert negativ, passen Radius und Übergangsbogenlängen nicht in die Ecke, und Radius, Übergangsbögen oder Polygon müssen geändert werden.

## Stetigkeit

- **C0** – stetige Lage: keine Lücken zwischen den Elementen.
- **C1** – stetige Richtung: keine Knicke.
- **C2** – stetige Krümmung: keine Krümmungssprünge.

Die Folge Gerade → Klothoide → Kreisbogen → Klothoide → Gerade ist C2-stetig. Wo ein Kreisbogen ohne Übergangsbogen an eine Gerade anschließt, ist die Kette nur C1-stetig. COYPU Feeder erzeugt Achsen, die mindestens C1-stetig sind.

## Angepasste Achse und OSM-Polylinie

Eine Bahnstrecke in OpenStreetMap ist eine Polylinie: gerade Segmente zwischen Punkten (Knoten). Jeder Knoten ist ein kleiner Knick; die Linie ist also nur C0-stetig, und ihre gesamte Krümmung steckt in den Knoten – eine Polylinie hat weder Radius noch Übergangsbogen noch eine definierte Stationierung. Wie dicht die Knoten liegen, hängt davon ab, wer die Linie gezeichnet hat.

Eine angepasste Achse ersetzt Hunderte von Knoten durch wenige Elemente mit ausdrücklichen Parametern (Radius, Übergangsbogenlänge, Elementlänge, Station). Die Anpassung ist ein Kompromiss: Die Elemente sollen nahe an der Referenz-Polylinie bleiben (gemessen als maximale und mittlere Abweichung oder RMSE), zugleich aber wenige sein und eine glatte, für den Eisenbahnentwurf plausible Geometrie bilden. Erst aus einer solchen Geometrie lassen sich Überhöhung, zulässige Geschwindigkeit und Fahrzeit berechnen.`,
  },
  sources: [landXml, osmWikiRailways],
};
