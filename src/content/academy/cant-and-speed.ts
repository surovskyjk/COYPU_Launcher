import type { Article } from '../types';
import { era, tsiInfrastructure } from './sources';

export const cantAndSpeed: Article = {
  id: 'cant-and-speed',
  minutes: 4,
  title: {
    cs: 'Převýšení a rychlost v obloucích',
    en: 'Cant and speed in curves',
    de: 'Überhöhung und Geschwindigkeit im Bogen',
  },
  summary: {
    cs: 'Co je převýšení, jak rovnovážné převýšení vyplývá z rychlosti a poloměru, co znamená nedostatek a přebytek převýšení a proč pro ně platí mezní hodnoty.',
    en: 'What cant is, how equilibrium cant follows from speed and radius, what cant deficiency and cant excess mean, and why they are limited.',
    de: 'Was Überhöhung ist, wie die ausgleichende Überhöhung aus Geschwindigkeit und Radius folgt, was Überhöhungsfehlbetrag und -überschuss bedeuten und warum sie begrenzt sind.',
  },
  body: {
    cs: `## Co je převýšení

V oblouku je vnější kolejnice uložena výše než vnitřní. Výškový rozdíl temen obou kolejnic je **převýšení** \`D\`, udávané v milimetrech. U koleje normálního rozchodu (1 435 mm, měřeno mezi vnitřními hranami hlav kolejnic) je vzdálenost os temen obou kolejnic přibližně 1 500 mm a tato hodnota slouží jako základna pro výpočet převýšení.

Převýšení nakloní rovinu koleje tak, že část odstředivého účinku vyrovná tíže. Cestující pociťují menší boční tlak a síly mezi kolem a kolejnicí se rovnoměrněji rozdělí na obě kolejnice.

## Rovnovážné převýšení

Vozidlo jedoucí rychlostí \`v\` (m/s) obloukem o poloměru \`R\` (m) potřebuje dostředivé zrychlení \`a = v² / R\`. Rovina koleje je dokonale vyvážená, když pro úhel naklonění \`φ\` platí \`tan φ = a / g\`. Protože \`D = 1500 · sin φ\` a úhly jsou malé (\`sin φ ≈ tan φ\`), platí:

\`D = 1500 · v² / (g · R)\`

Pro \`V\` v km/h (\`v = V / 3,6\`) a \`g = 9,81 m/s²\` vychází konstanta \`1500 / (3,6² · 9,81) ≈ 11,8\`:

\`D_eq = 11,8 · V² / R\` (\`D\` v mm, \`V\` v km/h, \`R\` v m)

## Nedostatek a přebytek převýšení

Po skutečné koleji jezdí vlaky různými rychlostmi, kolej však může mít jen jedno převýšení.

- **Nedostatek převýšení** \`I = D_eq − D\`: vlak jede rychleji, než odpovídá zřízenému převýšení. Nevyrovnané příčné zrychlení je přibližně \`g · I / 1500\`; každých 100 mm nedostatku odpovídá zhruba 0,65 m/s².
- **Přebytek převýšení** \`E = D − D_eq\`: vlak jede pomaleji – typicky nákladní – a více zatěžuje vnitřní kolejnici.

Úpravou vztahu pro rovnovážné převýšení dostaneme rychlost, kterou lze v oblouku dovolit při daném převýšení a přípustném nedostatku převýšení:

\`V = √(R · (D + I) / 11,8)\`

## Příklad

Pro \`R = 1 000 m\` a \`V = 120 km/h\` vychází \`D_eq = 11,8 · 120² / 1000 = 11,8 · 14,4 ≈ 170 mm\`.

Předpokládejme, že kolej má zřízeno \`D = 120 mm\`. Osobní vlak jedoucí 120 km/h pak jede s nedostatkem převýšení \`I ≈ 50 mm\`. Nákladní vlak v témž oblouku rychlostí 80 km/h má \`D_eq = 11,8 · 6400 / 1000 ≈ 76 mm\`, jede tedy s přebytkem \`E ≈ 44 mm\`. Kontrola: \`√(1000 · (120 + 50) / 11,8) ≈ 120 km/h\`. Čísla jsou ilustrativní, nejde o mezní hodnoty.

## Proč existují mezní hodnoty

- **Pohodlí cestujících**: nevyrovnané příčné zrychlení cestující přímo pociťují.
- **Bezpečnost při nízké rychlosti**: na silně převýšené koleji pomalý nebo stojící vlak tlačí na vnitřní kolejnici a odlehčuje vnější kola; ve spojení se zborcením koleje roste riziko vyšplhání okolku na kolejnici.
- **Nákladní vlaky**: těžké pomalé vlaky při velkém přebytku přetěžují vnitřní kolejnici, která se pak rychleji opotřebovává a deformuje.
- **Síly na kolej**: velký nedostatek převýšení zvyšuje příčné síly na vnější kolejnici, které ji opotřebovávají a zhoršují geometrickou polohu koleje. Naklápěcí vlaky snižují to, co pociťují cestující, nikoli však síly působící na kolej.

Omezena je i rychlost změny převýšení a nedostatku převýšení podél přechodnic.

## Odkud se berou mezní hodnoty

Přípustné hodnoty převýšení, nedostatku a přebytku převýšení i sklonu vzestupnic stanoví platné normy a předpisy – v Česku ČSN 73 6360-1, v Evropě EN 13803, pro interoperabilní tratě TSI Infrastruktura – spolu s vnitřními předpisy provozovatele dráhy. Závisejí na kategorii trati, druhu vlaku a konkrétní situaci. Tento článek záměrně žádnou z nich neuvádí; vždy použijte znění platné pro váš projekt.`,
    en: `## What cant is

In a curve the outer rail is laid higher than the inner one. The height difference between the two rail heads is the **cant** \`D\`, given in millimetres. On standard-gauge track (1,435 mm, measured between the inner faces of the rail heads) the rail-head centres are about 1,500 mm apart; that value is the base for cant calculations.

Cant tilts the track plane so that gravity balances part of the centrifugal effect. Passengers feel less lateral push, and the wheel–rail forces are shared more evenly between the two rails.

## Equilibrium cant

A vehicle running at speed \`v\` (m/s) on a radius \`R\` (m) needs a centripetal acceleration \`a = v² / R\`. The track plane is perfectly balanced when the tilt angle \`φ\` satisfies \`tan φ = a / g\`. Since \`D = 1500 · sin φ\` and the angles are small (\`sin φ ≈ tan φ\`):

\`D = 1500 · v² / (g · R)\`

With \`V\` in km/h (\`v = V / 3.6\`) and \`g = 9.81 m/s²\` the constant becomes \`1500 / (3.6² · 9.81) ≈ 11.8\`:

\`D_eq = 11.8 · V² / R\` (\`D\` in mm, \`V\` in km/h, \`R\` in m)

## Deficiency and excess

A real track carries trains at different speeds, but it can have only one cant.

- **Cant deficiency** \`I = D_eq − D\`: the train runs faster than the installed cant corresponds to. The uncompensated lateral acceleration is roughly \`g · I / 1500\`; every 100 mm of deficiency corresponds to about 0.65 m/s².
- **Cant excess** \`E = D − D_eq\`: the train runs slower – typically a freight train – and loads the inner rail more.

Rearranged, the formula gives the speed permitted for a given cant and admissible deficiency:

\`V = √(R · (D + I) / 11.8)\`

## Worked example

For \`R = 1,000 m\` and \`V = 120 km/h\`: \`D_eq = 11.8 · 120² / 1000 = 11.8 · 14.4 ≈ 170 mm\`.

Suppose the track actually has \`D = 120 mm\`. A passenger train at 120 km/h then runs with a deficiency \`I ≈ 50 mm\`. A freight train on the same curve at 80 km/h has \`D_eq = 11.8 · 6400 / 1000 ≈ 76 mm\`, so it runs with an excess \`E ≈ 44 mm\`. Check: \`√(1000 · (120 + 50) / 11.8) ≈ 120 km/h\`. The numbers are illustrative, not limit values.

## Why limits exist

- **Comfort**: passengers feel uncompensated lateral acceleration directly.
- **Safety at low speed**: on a strongly canted track a slow or stopped train presses on the inner rail and unloads the outer wheels; combined with track twist, this raises the risk of a wheel flange climbing onto the rail.
- **Freight trains**: heavy, slow trains with high excess overload the inner rail, which then wears and deforms faster.
- **Track forces**: high deficiency increases the lateral forces on the outer rail, which wear it and degrade the track geometry. Tilting trains reduce what passengers feel, but not the forces acting on the track.

The rate at which cant and cant deficiency change along transitions is limited as well.

## Where limit values come from

Admissible values for cant, cant deficiency, cant excess and cant ramps are set by the applicable standards and regulations – in Czechia ČSN 73 6360-1, in Europe EN 13803, for interoperable lines the TSI Infrastructure – together with the infrastructure manager's internal rules. They depend on the line category, the type of train and the situation. This article deliberately quotes none of them; always use the edition that applies to your project.`,
    de: `## Was ist Überhöhung?

Im Bogen liegt die äußere Schiene höher als die innere. Der Höhenunterschied der beiden Schienenköpfe ist die **Überhöhung** \`D\` (in deutschen Regelwerken meist \`u\`), angegeben in Millimetern. Bei Normalspur (Spurweite 1 435 mm, gemessen zwischen den Innenkanten der Schienenköpfe) beträgt der Abstand der Schienenkopfmitten rund 1 500 mm; dieser Wert dient als Basis für die Überhöhungsberechnung.

Die Überhöhung neigt die Gleisebene so, dass die Schwerkraft einen Teil der Fliehwirkung ausgleicht. Reisende spüren weniger Seitendruck, und die Rad-Schiene-Kräfte verteilen sich gleichmäßiger auf beide Schienen.

## Ausgleichende Überhöhung

Ein Fahrzeug, das mit der Geschwindigkeit \`v\` (m/s) einen Bogen mit dem Radius \`R\` (m) durchfährt, benötigt die Zentripetalbeschleunigung \`a = v² / R\`. Die Gleisebene ist vollständig ausgeglichen, wenn für den Neigungswinkel \`φ\` gilt: \`tan φ = a / g\`. Da \`D = 1500 · sin φ\` und die Winkel klein sind (\`sin φ ≈ tan φ\`), folgt:

\`D = 1500 · v² / (g · R)\`

Mit \`V\` in km/h (\`v = V / 3,6\`) und \`g = 9,81 m/s²\` ergibt sich die Konstante \`1500 / (3,6² · 9,81) ≈ 11,8\`:

\`D_eq = 11,8 · V² / R\` (\`D\` in mm, \`V\` in km/h, \`R\` in m)

## Fehlbetrag und Überschuss

Auf einem realen Gleis fahren Züge mit unterschiedlichen Geschwindigkeiten, das Gleis hat aber nur eine Überhöhung.

- **Überhöhungsfehlbetrag** \`I = D_eq − D\`: Der Zug fährt schneller, als es der vorhandenen Überhöhung entspricht. Die unausgeglichene Seitenbeschleunigung beträgt etwa \`g · I / 1500\`; 100 mm Fehlbetrag entsprechen rund 0,65 m/s².
- **Überhöhungsüberschuss** \`E = D − D_eq\`: Der Zug fährt langsamer – typischerweise ein Güterzug – und belastet die innere Schiene stärker.

Durch Umstellen der Gleichung erhält man die Geschwindigkeit, die bei gegebener Überhöhung und zulässigem Fehlbetrag gefahren werden kann:

\`V = √(R · (D + I) / 11,8)\`

## Rechenbeispiel

Für \`R = 1 000 m\` und \`V = 120 km/h\` ergibt sich \`D_eq = 11,8 · 120² / 1000 = 11,8 · 14,4 ≈ 170 mm\`.

Angenommen, das Gleis ist tatsächlich mit \`D = 120 mm\` überhöht. Ein Reisezug mit 120 km/h fährt dann mit einem Fehlbetrag von \`I ≈ 50 mm\`. Ein Güterzug im selben Bogen mit 80 km/h hat \`D_eq = 11,8 · 6400 / 1000 ≈ 76 mm\` und fährt somit mit einem Überschuss von \`E ≈ 44 mm\`. Probe: \`√(1000 · (120 + 50) / 11,8) ≈ 120 km/h\`. Die Zahlen dienen der Veranschaulichung und sind keine Grenzwerte.

## Warum es Grenzwerte gibt

- **Fahrkomfort**: Die unausgeglichene Seitenbeschleunigung spüren die Reisenden unmittelbar.
- **Sicherheit bei niedriger Geschwindigkeit**: Auf stark überhöhtem Gleis drückt ein langsamer oder stehender Zug auf die innere Schiene und entlastet die äußeren Räder; zusammen mit Gleisverwindung steigt die Gefahr, dass ein Spurkranz auf die Schiene aufklettert.
- **Güterzüge**: Schwere, langsame Züge überlasten bei großem Überschuss die innere Schiene, die dann schneller verschleißt und sich verformt.
- **Gleiskräfte**: Ein großer Fehlbetrag erhöht die Querkräfte auf die äußere Schiene, die Verschleiß verursachen und die Gleislage verschlechtern. Neigetechnik verringert, was die Reisenden spüren, nicht aber die Kräfte auf das Gleis.

Begrenzt ist auch, wie schnell sich Überhöhung und Fehlbetrag entlang der Übergangsbögen ändern dürfen.

## Woher die Grenzwerte kommen

Zulässige Werte für Überhöhung, Fehlbetrag, Überschuss und Überhöhungsrampen legen die geltenden Normen und Regelwerke fest – in Tschechien die ČSN 73 6360-1, in Europa die EN 13803, für interoperable Strecken die TSI Infrastruktur – zusammen mit den internen Regelwerken des Infrastrukturbetreibers. Sie hängen von Streckenkategorie, Zugart und Situation ab. Dieser Artikel nennt bewusst keinen davon; maßgebend ist stets die für Ihr Projekt gültige Fassung.`,
  },
  sources: [tsiInfrastructure, era],
};
