import type { Article } from '../types';
import { cuzkGeoportal, landXml } from './sources';

export const verticalAlignment: Article = {
  id: 'vertical-alignment',
  minutes: 4,
  accent: '#3fd28b',
  title: {
    cs: 'Výškové řešení a terén',
    en: 'Vertical alignment and terrain',
    de: 'Höhenplan und Gelände',
  },
  summary: {
    cs: 'Sklony v promilích, výškové oblouky v lomových bodech nivelety a jak se z neklidného profilu terénu z digitálního modelu reliéfu stane navrhovatelná niveleta.',
    en: 'Gradients in per mille, vertical curves at PVIs, and how a noisy terrain profile from a digital terrain model becomes a designable grade line.',
    de: 'Längsneigungen in Promille, Ausrundungen an Neigungswechseln und wie aus einem verrauschten Geländeprofil eines digitalen Geländemodells eine entwurfsfähige Gradiente wird.',
  },
  body: {
    cs: `## Sklon

Výškové řešení – **niveleta** – popisuje výšku koleje v závislosti na staničení. Železniční sklony jsou malé, a proto se udávají v promilích (‰): kolik metrů výškového rozdílu připadá na 1000 m vodorovné délky. Sklon 12 ‰ znamená stoupání 12 m na kilometr. Oproti silnici snese železnice jen mírné sklony, protože ocelové kolo na ocelové kolejnici přenáší jen omezenou tažnou a brzdnou sílu; nejcitlivější jsou těžké nákladní vlaky.

## Polygon nivelety

Podobně jako tečnový polygon ve směrovém řešení se i niveleta navrhuje jako polygon: posloupnost **lomových bodů nivelety** (PVI), každý se staničením a výškou. Mezi dvěma lomovými body je sklon stálý. Tam, kde se dva sklony stýkají, se změna zaobluje **výškovým obloukem**.

## Výškové oblouky

Výškový oblouk je kružnicové (v praxi parabolické) zaoblení o poloměru \`R_v\`. Pro sklony \`s₁\` a \`s₂\` v ‰ je délka tečny

\`T = R_v · |s₁ − s₂| / 2000\`

a oblouk se od lomového bodu vzdálí o \`y = T² / (2 · R_v)\`. Příklad: \`R_v = 10 000 m\`, sklony +8 ‰ a −4 ‰ → \`T = 10 000 · 12 / 2000 = 60 m\`, \`y = 60² / 20 000 = 0,18 m\`.

Výškové oblouky omezují svislé zrychlení \`v² / R_v\`, které ovlivňuje pohodlí cestujících a na vrcholech i zatížení kol. Normy stanoví nejmenší poloměry a pravidla pro souběh výškových oblouků s přechodnicemi a výhybkami; tento článek je neuvádí.

## Terén z digitálního modelu

Pro první návrh je třeba znát terén. **Digitální model reliéfu** (DMR) popisuje holý terén bez vegetace a staveb. V Česku je referenčním produktem **DMR 5G** od ČÚZK: model reliéfu odvozený z leteckého laserového skenování (lidar), uložený jako nepravidelná síť výškových bodů, s výškami ve výškovém systému baltském – po vyrovnání (Bpv). Je výrazně podrobnější než globální modely.

Pozor: terén není kolej. Železnice vede po náspech, v zářezech, po mostech a v tunelech. Mosty ani tunely nejsou součástí modelu reliéfu, takže profil terénu klesne do každého údolí, které překonává viadukt, a vystoupá přes každý kopec, pod nímž vede tunel.

## Od neklidných vzorků k niveletě

COYPU Feeder vzorkuje terén podél **proložené osy**, nikoli podél surové lomené čáry z OSM, takže profil sdílí staničení se směrovým řešením. Surové vzorky jsou neklidné: zachycují příkopy, svahy náspů i vliv mostů. Feeder z nich vytváří navrhovatelnou niveletu v několika krocích:

1. volitelně klouzavý filtr, který odstraní krátkovlnný šum,
2. zjednodušení na malý počet lomových bodů (algoritmus Douglas–Peucker s výškovou tolerancí),
3. omezení sklonů na zvolené maximum.

Výsledkem je věrohodná první niveleta, nikoli projekt: je jen tak dobrá jako terén pod kolejí a zvolené tolerance. Kde služba výškových dat nevrátí hodnotu, mezera se interpoluje, místo aby se doplnila pevná výška.

## Sklon a jízdní doba

Odpor ze sklonu v N na kN tíhy vlaku se rovná sklonu v ‰, takže dlouhé stoupání přímo snižuje rychlost, kterou těžký vlak udrží. Nejnepříznivější stoupání, které musí vlak v úseku překonat – **rozhodující sklon** –, často určuje největší hmotnost vlaku, kterou lokomotiva utáhne. Niveleta tak přímo vstupuje do výpočtu jízdní doby.`,
    en: `## Gradient

The vertical alignment – the **grade line** – describes the height of the track along its chainage. Railway gradients are small, so they are given in per mille (‰): metres of rise per 1000 m of horizontal distance. A 12 ‰ gradient climbs 12 m per kilometre. Compared with roads, railways tolerate only gentle gradients, because a steel wheel on a steel rail transmits limited tractive and braking forces; heavy freight trains are the most sensitive.

## PVI polygon

Like the tangent polygon in plan, the grade line is designed as a polygon: a sequence of **PVIs** (points of vertical intersection), each with a station and an elevation. Between two PVIs the gradient is constant. Where two gradients meet, the change is rounded off by a **vertical curve**.

## Vertical curves

A vertical curve is a circular (in practice parabolic) rounding with radius \`R_v\`. For gradients \`s₁\` and \`s₂\` in ‰ the tangent length is

\`T = R_v · |s₁ − s₂| / 2000\`

and the curve departs from the PVI by \`y = T² / (2 · R_v)\`. Example: \`R_v = 10 000 m\`, gradients +8 ‰ and −4 ‰ → \`T = 10 000 · 12 / 2000 = 60 m\`, \`y = 60² / 20 000 = 0.18 m\`.

Vertical curves limit the vertical acceleration \`v² / R_v\`, which affects passenger comfort and, on crests, the wheel loads. Standards set minimum radii and rules for combining vertical curves with transition curves and turnouts; this article does not quote them.

## Terrain from a digital model

A first design needs the terrain. A **digital terrain model** (DTM) describes the bare ground without vegetation and buildings. In Czechia the reference product is **DMR 5G** from ČÚZK: a terrain model derived from airborne laser scanning (lidar), stored as an irregular network of height points, with heights in the Baltic Vertical Datum – After Adjustment (Bpv). It is far more detailed than global models.

Note that the terrain is not the track. Railways run on embankments, in cuttings, over bridges and through tunnels. Bridges and tunnels are not part of a terrain model, so a terrain profile dips into every valley a viaduct crosses and climbs over every hill a tunnel passes under.

## From noisy samples to a grade line

COYPU Feeder samples the terrain along the **fitted centreline**, not along the raw OSM polyline, so the profile shares the chainage of the horizontal alignment. The raw samples are noisy: they pick up ditches, embankment slopes and the effects of bridges. Feeder turns them into a designable grade line in stages:

1. optionally, a moving-window filter that removes short-wave noise,
2. simplification into a small number of PVIs (a Douglas–Peucker algorithm with a height tolerance),
3. clamping of the gradients to a chosen maximum.

The result is a plausible first grade line, not a design: it is only as good as the terrain under the track and the chosen tolerances. Where the elevation service returns no value, the gap is interpolated rather than filled with a fixed height.

## Gradient and running time

Gradient resistance in N per kN of train weight equals the gradient in ‰, so a long climb directly reduces the speed a heavy train can hold. The steepest climb a train must master on a section – the **ruling gradient** – often decides the heaviest train a locomotive can haul. The grade line therefore feeds straight into the running-time calculation.`,
    de: `## Längsneigung

Der Höhenplan – die **Gradiente** – beschreibt die Höhe des Gleises entlang der Stationierung. Längsneigungen von Bahnen sind klein und werden deshalb in Promille (‰) angegeben: Meter Höhenunterschied je 1000 m horizontaler Länge. 12 ‰ bedeuten 12 m Steigung je Kilometer. Im Vergleich zur Straße verträgt die Eisenbahn nur flache Neigungen, weil Stahlrad auf Stahlschiene nur begrenzte Zug- und Bremskräfte überträgt; am empfindlichsten sind schwere Güterzüge.

## Polygon der Neigungswechsel

Wie das Tangentenpolygon im Lageplan wird auch die Gradiente als Polygon entworfen: eine Folge von **Neigungswechseln** (PVI, englisch point of vertical intersection), jeweils mit Station und Höhe. Zwischen zwei Neigungswechseln ist die Neigung konstant. Wo zwei Neigungen zusammentreffen, wird der Knick durch eine **Ausrundung** geglättet.

## Ausrundungen

Eine Ausrundung ist ein kreisförmiger (in der Praxis parabolischer) Übergang mit dem Radius \`R_v\`. Für die Neigungen \`s₁\` und \`s₂\` in ‰ beträgt die Tangentenlänge

\`T = R_v · |s₁ − s₂| / 2000\`

und der Bogen entfernt sich vom Neigungswechsel um \`y = T² / (2 · R_v)\`. Beispiel: \`R_v = 10 000 m\`, Neigungen +8 ‰ und −4 ‰ → \`T = 10 000 · 12 / 2000 = 60 m\`, \`y = 60² / 20 000 = 0,18 m\`.

Ausrundungen begrenzen die Vertikalbeschleunigung \`v² / R_v\`, die den Fahrkomfort und auf Kuppen auch die Radlasten beeinflusst. Normen legen Mindestradien und Regeln für das Zusammentreffen von Ausrundungen mit Übergangsbögen und Weichen fest; dieser Artikel gibt sie nicht wieder.

## Gelände aus einem digitalen Modell

Für einen ersten Entwurf braucht man das Gelände. Ein **digitales Geländemodell** (DGM) beschreibt die Erdoberfläche ohne Vegetation und Bebauung. In Tschechien ist das maßgebliche Produkt das **DMR 5G** des ČÚZK: ein aus luftgestütztem Laserscanning (Lidar) abgeleitetes Geländemodell, gespeichert als unregelmäßiges Netz von Höhenpunkten, mit Höhen im System Baltisch nach Ausgleichung (Bpv). Es ist wesentlich detaillierter als globale Modelle.

Achtung: Gelände ist nicht Gleis. Bahnen verlaufen auf Dämmen, in Einschnitten, über Brücken und durch Tunnel. Brücken und Tunnel gehören nicht zum Geländemodell; deshalb taucht ein Geländeprofil in jedes Tal ab, das ein Viadukt überspannt, und steigt über jeden Berg, unter dem ein Tunnel hindurchführt.

## Von verrauschten Messwerten zur Gradiente

COYPU Feeder tastet das Gelände entlang der **angepassten Achse** ab, nicht entlang der rohen OSM-Polylinie; so teilt das Profil die Stationierung mit dem Lageplan. Die Rohwerte sind verrauscht: Sie erfassen Gräben, Dammböschungen und Brückeneffekte. Feeder macht daraus in mehreren Stufen eine entwurfsfähige Gradiente:

1. optional ein gleitender Fensterfilter gegen kurzwelliges Rauschen,
2. Vereinfachung auf wenige Neigungswechsel (Douglas-Peucker-Algorithmus mit Höhentoleranz),
3. Begrenzung der Neigungen auf ein gewähltes Maximum.

Das Ergebnis ist eine plausible erste Gradiente, kein fertiger Entwurf: Sie ist nur so gut wie das Gelände unter dem Gleis und die gewählten Toleranzen. Liefert der Höhendienst keinen Wert, wird die Lücke interpoliert statt mit einer festen Höhe gefüllt.

## Neigung und Fahrzeit

Der Neigungswiderstand in N je kN Zuggewicht entspricht der Neigung in ‰; eine lange Steigung senkt deshalb unmittelbar die Geschwindigkeit, die ein schwerer Zug halten kann. Die ungünstigste Steigung eines Abschnitts – die **maßgebende Neigung** – bestimmt oft die größte Zuglast, die eine Lokomotive befördern kann. Die Gradiente fließt damit direkt in die Fahrzeitrechnung ein.`,
  },
  sources: [cuzkGeoportal, landXml],
};
