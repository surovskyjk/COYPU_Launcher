import type { Article } from '../types';
import { era, spravaZeleznic } from './sources';

export const runningTime: Article = {
  id: 'running-time',
  minutes: 4,
  accent: '#f5c400',
  title: {
    cs: 'Jak funguje výpočet jízdní doby',
    en: 'How a running-time calculation works',
    de: 'Wie eine Fahrzeitrechnung funktioniert',
  },
  summary: {
    cs: 'Tažná síla, jízdní odpory, brzdění a dovolené rychlosti dávají dohromady průběh rychlosti – a z něj vznikají minuty v jízdním řádu.',
    en: 'Tractive effort, resistances, braking and permitted speeds combine into a speed profile – and the speed profile turns into minutes in the timetable.',
    de: 'Zugkraft, Widerstände, Bremsen und zulässige Geschwindigkeiten ergeben den Geschwindigkeitsverlauf – und daraus die Minuten im Fahrplan.',
  },
  body: {
    cs: `## Pohybová rovnice

Výpočet jízdní doby (trakční výpočet) simuluje jízdu vlaku po trati krok za krokem. V každém kroku rozhoduje druhý Newtonův zákon, zda vlak zrychluje, udržuje rychlost, nebo brzdí:

\`m_ef · dv/dt = F_t(v) − W_vlak(v) − W_sklon − W_oblouk\`

\`m_ef\` je hmotnost vlaku zvětšená o přirážku na rotující hmoty (dvojkolí, motory, převody). Integrací této rovnice podél trati dostaneme rychlost jako funkci polohy – **průběh rychlosti** – a integrací \`dt = ds / v\` čas.

## Tažná síla

**Trakční charakteristika** hnacího vozidla \`F_t(v)\` udává, jakou tažnou sílu může vozidlo vyvinout při dané rychlosti. Při nízkých rychlostech ji omezuje adheze mezi kolem a kolejnicí a trakční výzbroj; od určité rychlosti je omezením výkon, takže síla klesá přibližně jako \`P / v\`. Shora charakteristiku omezuje konstrukční rychlost vozidla.

## Odpory

- **Vozidlový odpor** roste s rychlostí a obvykle se zapisuje v Davisově tvaru \`W = a + b·v + c·v²\`: valivé a ložiskové ztráty (\`a\`), ztráty úměrné rychlosti (\`b\`) a aerodynamický odpor (\`c\`), který při vysokých rychlostech převládá.
- **Odpor ze sklonu** je složka tíhy ve směru sklonu. Pro výpočet je výhodné, že v N na kN tíhy vlaku se číselně rovná sklonu v ‰: stoupání 10 ‰ stojí 10 N na každý kN tíhy.
- **Odpor z oblouku** vzniká třením mezi kolem a kolejnicí v obloucích. Podle empirických vztahů je zhruba nepřímo úměrný poloměru; s odporem ze sklonu se často sčítá do takzvaného traťového odporu.

## Brzdění

Brzdění se modeluje jako zpomalení – konstantní, nebo u skutečných brzdových systémů závislé na rychlosti. Protože vlak musí v daném místě dosáhnout nižší dovolené rychlosti nebo zastavit, musí výpočet „vidět dopředu“: brzdné křivky se počítají zpětně od každého snížení rychlosti a od každého zastavení. Skutečný průběh rychlosti je dolní obálkou rozjezdových křivek počítaných dopředu a brzdných křivek počítaných zpět.

## Dovolená rychlost

Cílem je **průběh dovolené rychlosti**: minimum z traťové rychlosti, rychlostí dovolených v obloucích (podle převýšení a nedostatku převýšení), omezení rychlosti ve výhybkách a stanicích a nejvyšší rychlosti vlaku. Vlak smí zrychlit teprve tehdy, když jeho konec opustí úsek s omezením, takže záleží i na délce vlaku.

## Zastavení a jízdní řád

Každé zastavení přidá brzdění, pobyt a rozjezd. Výsledkem simulace je **čistá jízdní doba**. Jízdní řád k ní přidává **přirážky k jízdní době**: rezervu na vyrovnání menších zpoždění a přirážky na výluky a z provozních důvodů. Jejich výši určují pravidla provozovatele dráhy a dopravců.

## Proč dobrá osa šetří minuty

Čas se ztrácí hlavně tam, kde vlak jede pomaleji, než by mohl. Jeden kilometr trvá při 160 km/h 22,5 s, při 100 km/h však 36 s – omezení ze 160 na 100 km/h v délce 2 km tedy stojí nejméně 27 s, k čemuž se přidá ztráta brzděním a opětovným rozjezdem. Větší poloměry, delší přechodnice a vhodně zvolené převýšení zvyšují rychlost v obloucích; plynulý průběh rychlosti omezuje opakované brzdění a rozjezdy; mírné sklony udrží těžké vlaky v rychlosti. Právě tyto veličiny COYPU čte z osy koleje, když počítá dovolené rychlosti a jízdní doby.`,
    en: `## The equation of motion

A running-time calculation simulates a train step by step along the line. At each step, Newton's second law decides whether the train accelerates, holds its speed or brakes:

\`m_eff · dv/dt = F_t(v) − W_train(v) − W_gradient − W_curve\`

\`m_eff\` is the train mass increased by an allowance for rotating masses (wheelsets, motors, gears). Integrating this equation along the line gives speed as a function of position – the **speed profile** – and integrating \`dt = ds / v\` gives the time.

## Tractive effort

The **tractive effort curve** \`F_t(v)\` of the traction unit states how much force it can deliver at each speed. At low speed the force is limited by adhesion between wheel and rail and by the traction equipment; above a certain speed the power becomes the limit, so the force falls roughly as \`P / v\`. The vehicle's maximum speed caps the curve.

## Resistances

- **Train resistance** grows with speed and is usually written in the Davis form \`W = a + b·v + c·v²\`: rolling and bearing losses (\`a\`), speed-proportional losses (\`b\`) and aerodynamic drag (\`c\`), which dominates at high speed.
- **Gradient resistance** is the component of the train's weight along the slope. Conveniently, expressed in N per kN of train weight it equals the gradient in ‰: a 10 ‰ climb costs 10 N for every kN of weight.
- **Curve resistance** comes from friction between wheel and rail in curves. Empirical formulas make it roughly inversely proportional to the radius; it is often added to the gradient resistance to give a combined line resistance.

## Braking

Braking is modelled as a deceleration – constant, or speed-dependent for real brake systems. Because the train must reach a lower permitted speed or stop at a given point, the calculation has to look ahead: braking curves are computed backwards from every speed reduction and every stop. The actual speed profile is the lower envelope of the acceleration curves computed forwards and the braking curves computed backwards.

## Permitted speed

The target is the **permitted speed profile**: the minimum of the line speed, the speeds allowed in curves (from cant and cant deficiency), the restrictions in turnouts and stations, and the train's own maximum speed. A train may only accelerate once its rear end has left a restricted section, so train length matters too.

## Stops and the timetable

Each stop adds braking, a dwell time and an acceleration phase. The result of the simulation is the **pure running time**. The timetable then adds **running-time supplements**: a recovery margin so that small delays can be absorbed, plus allowances for engineering works and operational reasons. Their size follows the rules of the infrastructure manager and the operators.

## Why a good alignment saves minutes

Time is lost mainly where a train runs slower than it could. One kilometre takes 22.5 s at 160 km/h but 36 s at 100 km/h – a 2 km restriction from 160 to 100 km/h therefore costs at least 27 s, plus the time lost braking and accelerating again. Larger radii, longer transitions and well-chosen cant raise curve speeds; a smooth speed profile avoids repeated braking and acceleration; moderate gradients keep heavy trains at speed. These are exactly the quantities COYPU reads from the alignment when it computes permissible speeds and running times.`,
    de: `## Die Bewegungsgleichung

Eine Fahrzeitrechnung simuliert die Fahrt eines Zuges Schritt für Schritt entlang der Strecke. In jedem Schritt entscheidet das zweite Newtonsche Gesetz, ob der Zug beschleunigt, die Geschwindigkeit hält oder bremst:

\`m_eff · dv/dt = F_t(v) − W_Zug(v) − W_Neigung − W_Bogen\`

\`m_eff\` ist die Zugmasse, erhöht um einen Zuschlag für die drehenden Massen (Radsätze, Motoren, Getriebe). Die Integration dieser Gleichung über den Weg liefert die Geschwindigkeit als Funktion des Ortes – den **Geschwindigkeitsverlauf** –, die Integration von \`dt = ds / v\` die Zeit.

## Zugkraft

Das **Zugkraft-Geschwindigkeits-Diagramm** \`F_t(v)\` des Triebfahrzeugs gibt an, welche Kraft es bei welcher Geschwindigkeit aufbringen kann. Bei niedriger Geschwindigkeit begrenzen der Kraftschluss zwischen Rad und Schiene und die Antriebsausrüstung die Kraft; ab einer bestimmten Geschwindigkeit wird die Leistung zur Grenze, und die Kraft fällt etwa mit \`P / v\`. Die Höchstgeschwindigkeit des Fahrzeugs begrenzt das Diagramm.

## Widerstände

- **Fahrzeugwiderstand** wächst mit der Geschwindigkeit und wird meist in der Davis-Form \`W = a + b·v + c·v²\` geschrieben: Roll- und Lagerverluste (\`a\`), geschwindigkeitsproportionale Verluste (\`b\`) und Luftwiderstand (\`c\`), der bei hoher Geschwindigkeit überwiegt.
- **Neigungswiderstand** ist die Komponente der Gewichtskraft entlang der Steigung. Praktisch: In N je kN Zuggewicht entspricht er zahlenmäßig der Neigung in ‰ – eine Steigung von 10 ‰ kostet 10 N je kN Gewicht.
- **Bogenwiderstand** entsteht durch Reibung zwischen Rad und Schiene im Bogen. Empirische Formeln machen ihn etwa umgekehrt proportional zum Radius; oft wird er mit dem Neigungswiderstand zum Streckenwiderstand zusammengefasst.

## Bremsen

Bremsen wird als Verzögerung modelliert – konstant oder, bei realen Bremssystemen, geschwindigkeitsabhängig. Weil der Zug an einem bestimmten Punkt eine niedrigere zulässige Geschwindigkeit erreichen oder halten muss, muss die Rechnung „vorausschauen“: Bremskurven werden von jeder Geschwindigkeitsreduktion und jedem Halt aus rückwärts berechnet. Der tatsächliche Geschwindigkeitsverlauf ist die untere Einhüllende der vorwärts gerechneten Beschleunigungskurven und der rückwärts gerechneten Bremskurven.

## Zulässige Geschwindigkeit

Zielgröße ist das **Profil der zulässigen Geschwindigkeit**: das Minimum aus Streckengeschwindigkeit, den in Bögen zulässigen Geschwindigkeiten (aus Überhöhung und Überhöhungsfehlbetrag), den Beschränkungen in Weichen und Bahnhöfen sowie der Höchstgeschwindigkeit des Zuges. Ein Zug darf erst beschleunigen, wenn sein Zugschluss den beschränkten Abschnitt verlassen hat; auch die Zuglänge spielt also eine Rolle.

## Halte und Fahrplan

Jeder Halt bringt Bremsen, Haltezeit und Anfahren mit sich. Ergebnis der Simulation ist die **reine Fahrzeit**. Der Fahrplan ergänzt **Fahrzeitzuschläge**: einen Regelzuschlag, damit kleine Verspätungen abgebaut werden können, sowie Zuschläge für Bauarbeiten und aus betrieblichen Gründen. Ihre Höhe richtet sich nach den Regeln des Infrastrukturbetreibers und der Eisenbahnverkehrsunternehmen.

## Warum eine gute Trassierung Minuten spart

Zeit geht vor allem dort verloren, wo der Zug langsamer fährt, als er könnte. Ein Kilometer dauert bei 160 km/h 22,5 s, bei 100 km/h aber 36 s – eine 2 km lange Beschränkung von 160 auf 100 km/h kostet also mindestens 27 s, dazu kommen die Verluste durch Bremsen und erneutes Beschleunigen. Größere Radien, längere Übergangsbögen und gut gewählte Überhöhungen heben die Bogengeschwindigkeiten; ein gleichmäßiger Geschwindigkeitsverlauf vermeidet wiederholtes Bremsen und Beschleunigen; mäßige Neigungen halten schwere Züge auf Geschwindigkeit. Genau diese Größen liest COYPU aus der Achse, wenn es zulässige Geschwindigkeiten und Fahrzeiten berechnet.`,
  },
  sources: [spravaZeleznic, era],
};
