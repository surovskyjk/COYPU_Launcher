import type { Article } from '../types';
import { spravaZeleznic, tentPortal, tentRegulation } from './sources';

export const czechNetwork: Article = {
  id: 'czech-network',
  minutes: 3,
  accent: '#3cc8e6',
  title: {
    cs: 'Železniční síť Česka',
    en: 'The Czech railway network',
    de: 'Das tschechische Eisenbahnnetz',
  },
  summary: {
    cs: 'Kdo síť spravuje, které jsou čtyři tranzitní koridory, jak tratě člení transevropská síť TEN-T a o čem je program Rychlá spojení.',
    en: 'Who manages the network, which are the four transit corridors, how TEN-T classifies lines, and what the Rychlá spojení programme is about.',
    de: 'Wer das Netz betreibt, welche die vier Transitkorridore sind, wie das TEN-T die Strecken einteilt und worum es im Programm Rychlá spojení geht.',
  },
  body: {
    cs: `## Provozovatel infrastruktury

Většinu železniční sítě v Česku vlastní stát a spravuje ji **Správa železnic** (SŽ), státní organizace, která do roku 2020 působila pod názvem SŽDC. SŽ odpovídá za výstavbu, údržbu a provozování infrastruktury a přiděluje kapacitu dráhy; osobní a nákladní vlaky provozují samostatní dopravci. Dopravní politiku a priority financování určuje Ministerstvo dopravy.

Síť spravovaná SŽ měří zhruba **9 400 km** a vzhledem k rozloze státu patří k nejhustším v Evropě. Zahrnuje dvoukolejné elektrizované hlavní tratě i jednokolejné regionální tratě se slabým provozem. Používají se dvě hlavní napájecí soustavy – stejnosměrná 3 kV převážně na severu a střídavá 25 kV 50 Hz na jihu – a plánuje se postupný přechod na střídavou soustavu 25 kV.

## Tranzitní železniční koridory

Páteř sítě se od 90. let modernizuje v podobě čtyř **tranzitních železničních koridorů**:

| Koridor | Trasa |
|---|---|
| I | Děčín – Praha – Česká Třebová – Brno – Břeclav |
| II | Břeclav – Přerov – Ostrava – Petrovice u Karviné, s větví do Bohumína |
| III | Cheb – Plzeň – Praha – Česká Třebová – Olomouc – Ostrava – Mosty u Jablunkova |
| IV | Děčín – Praha – České Budějovice – Horní Dvořiště |

Některé úseky jsou společné více koridorům, například Děčín – Praha (I a IV) nebo Praha – Česká Třebová (I a III). Modernizace obvykle přináší traťovou rychlost až 160 km/h tam, kde to geometrie trati dovolí, spolu s novým železničním svrškem, přestavěnými stanicemi a nástupišti, novým zabezpečovacím zařízením a zaváděním ETCS. Kde je historická trasa příliš klikatá, budují se přeložky – a právě tam se geometrie osy koleje přímo promítá do jízdní doby.

## Evropský rámec: TEN-T

**Transevropskou dopravní síť** vymezuje nařízení (EU) 2024/1679. Tratě řadí do tří vrstev s odstupňovanými termíny dokončení: **hlavní síť** (2030), **rozšířená hlavní síť** (2040) a **globální síť** (2050). Ke každé vrstvě patří požadavky na infrastrukturu – například elektrizace, ERTMS, délka vlaku, nápravové zatížení a traťová rychlost –, které ovlivňují priority modernizace v Česku stejně jako jinde. Nařízení také vymezuje evropské dopravní koridory, tedy nejvýznamnější mezinárodní osy, z nichž několik prochází Českem.

## Rychlá spojení

**Rychlá spojení** (RS) je český program sítě rychlých železničních spojení. Kombinuje nové vysokorychlostní tratě s modernizovanými konvenčními tratěmi a jeho cílem je zkrátit jízdní doby mezi největšími městy a do sousedních států – mimo jiné na osách z Prahy do Brna a Ostravy a z Prahy směrem na Drážďany. Jednotlivé úseky jsou v různých fázích přípravy; podrobnosti, harmonogramy a návrhové rychlosti se s postupem projektů mění, proto vždy vycházejte z aktuálních informací Správy železnic a Ministerstva dopravy.

## Proč je to důležité pro COYPU Karto

Mapy dostupnosti ukazují, jak dlouho trvá cesta vlakem do jednotlivých míst. Mění se, když se zmodernizuje úsek koridoru, zvětší poloměr oblouku nebo otevře nová trať. COYPU Karto takové cestovní doby na české síti zobrazuje. Jejich věrohodnost závisí na realistických jízdních dobách – a ty na traťových rychlostech a v konečném důsledku na geometrii osy koleje.`,
    en: `## The infrastructure manager

Most of the Czech railway network is owned by the state and managed by **Správa železnic** (SŽ), a state organisation that operated under the name SŽDC until 2020. SŽ is responsible for building, maintaining and operating the infrastructure and allocates its capacity; passenger and freight trains are run by separate railway undertakings. Transport policy and funding priorities are set by the Ministry of Transport.

The network managed by SŽ is about **9,400 km** long and, relative to the country's area, one of the densest in Europe. It ranges from double-track electrified main lines to single-track regional lines with light traffic. Two main electrification systems are in use – 3 kV DC, mainly in the north, and 25 kV 50 Hz AC in the south – and a gradual conversion to 25 kV AC is planned.

## Transit railway corridors

Since the 1990s, the backbone of the network has been modernised as four **transit railway corridors**:

| Corridor | Route |
|---|---|
| I | Děčín – Praha – Česká Třebová – Brno – Břeclav |
| II | Břeclav – Přerov – Ostrava – Petrovice u Karviné, with a branch to Bohumín |
| III | Cheb – Plzeň – Praha – Česká Třebová – Olomouc – Ostrava – Mosty u Jablunkova |
| IV | Děčín – Praha – České Budějovice – Horní Dvořiště |

Some sections belong to more than one corridor, for example Děčín – Praha (I and IV) and Praha – Česká Třebová (I and III). Modernisation typically brings line speeds of up to 160 km/h where the alignment allows, together with new track, rebuilt stations and platforms, new signalling and the deployment of ETCS. Where the historic route is too winding, sections are realigned – and that is exactly where alignment geometry turns directly into travel time.

## The European framework: TEN-T

The **Trans-European Transport Network** is defined by Regulation (EU) 2024/1679. It sorts lines into three layers with staged completion deadlines: the **core network** (2030), the **extended core network** (2040) and the **comprehensive network** (2050). Each layer comes with infrastructure requirements – for example electrification, ERTMS, train length, axle load and line speed – which shape modernisation priorities in Czechia as elsewhere. The regulation also defines European Transport Corridors, the most important international axes, several of which cross Czechia.

## Rychlá spojení

**Rychlá spojení** (RS, literally "rapid connections") is the Czech programme for a network of fast rail links. It combines new high-speed lines with upgraded conventional lines and aims to cut travel times between the largest cities and to neighbouring countries – among others on the axes from Prague to Brno and Ostrava and from Prague towards Dresden. Individual sections are at different stages of preparation; details, schedules and design speeds change as the projects progress, so always rely on current information from Správa železnic and the Ministry of Transport.

## Why this matters for COYPU Karto

Travel-time maps show how long it takes to reach places by train. They change when a corridor section is upgraded, a curve is eased or a new line opens. COYPU Karto displays such travel times on the Czech network. Their credibility depends on realistic running times – and those depend on line speeds and, ultimately, on the alignment geometry.`,
    de: `## Der Infrastrukturbetreiber

Der größte Teil des tschechischen Eisenbahnnetzes gehört dem Staat und wird von der **Správa železnic** (SŽ) verwaltet, einer staatlichen Organisation, die bis 2020 unter dem Namen SŽDC firmierte. Die SŽ ist für Bau, Instandhaltung und Betrieb der Infrastruktur zuständig und vergibt deren Kapazität; Personen- und Güterzüge fahren eigenständige Eisenbahnverkehrsunternehmen. Verkehrspolitik und Finanzierungsprioritäten legt das Verkehrsministerium fest.

Das von der SŽ verwaltete Netz ist rund **9.400 km** lang und gehört, gemessen an der Landesfläche, zu den dichtesten Europas. Es reicht von zweigleisigen elektrifizierten Hauptstrecken bis zu eingleisigen Regionalstrecken mit schwachem Verkehr. Es gibt zwei Hauptstromsysteme – 3 kV Gleichstrom überwiegend im Norden und 25 kV 50 Hz Wechselstrom im Süden –, und eine schrittweise Umstellung auf 25 kV Wechselstrom ist geplant.

## Transitkorridore

Seit den 1990er-Jahren wird das Rückgrat des Netzes in Form von vier **Eisenbahn-Transitkorridoren** modernisiert:

| Korridor | Verlauf |
|---|---|
| I | Děčín – Praha – Česká Třebová – Brno – Břeclav |
| II | Břeclav – Přerov – Ostrava – Petrovice u Karviné, mit Abzweig nach Bohumín |
| III | Cheb – Plzeň – Praha – Česká Třebová – Olomouc – Ostrava – Mosty u Jablunkova |
| IV | Děčín – Praha – České Budějovice – Horní Dvořiště |

Einige Abschnitte gehören zu mehreren Korridoren, etwa Děčín – Praha (I und IV) oder Praha – Česká Třebová (I und III). Die Modernisierung bringt in der Regel Streckengeschwindigkeiten bis 160 km/h, wo die Trassierung es zulässt, dazu neuen Oberbau, umgebaute Bahnhöfe und Bahnsteige, neue Sicherungstechnik und die Einführung von ETCS. Wo die historische Trasse zu kurvenreich ist, entstehen Neutrassierungen – und genau dort schlägt die Achsgeometrie unmittelbar auf die Fahrzeit durch.

## Der europäische Rahmen: TEN-T

Das **Transeuropäische Verkehrsnetz** ist in der Verordnung (EU) 2024/1679 festgelegt. Sie ordnet die Strecken drei Ebenen mit gestaffelten Fertigstellungsfristen zu: dem **Kernnetz** (2030), dem **erweiterten Kernnetz** (2040) und dem **Gesamtnetz** (2050). Zu jeder Ebene gehören Anforderungen an die Infrastruktur – etwa Elektrifizierung, ERTMS, Zuglänge, Achslast und Streckengeschwindigkeit –, die die Modernisierungsprioritäten in Tschechien wie anderswo prägen. Die Verordnung legt außerdem europäische Verkehrskorridore fest, die wichtigsten internationalen Achsen, von denen mehrere durch Tschechien führen.

## Rychlá spojení

**Rychlá spojení** (RS, wörtlich „schnelle Verbindungen“) ist das tschechische Programm für ein Netz schneller Bahnverbindungen. Es verbindet neue Hochgeschwindigkeitsstrecken mit ausgebauten Bestandsstrecken und soll die Reisezeiten zwischen den größten Städten und in die Nachbarländer verkürzen – unter anderem auf den Achsen von Prag nach Brno und Ostrava sowie von Prag in Richtung Dresden. Die einzelnen Abschnitte befinden sich in unterschiedlichen Planungsstadien; Einzelheiten, Zeitpläne und Entwurfsgeschwindigkeiten ändern sich mit dem Projektfortschritt, maßgebend sind daher stets die aktuellen Angaben der Správa železnic und des Verkehrsministeriums.

## Bedeutung für COYPU Karto

Reisezeitkarten zeigen, wie lange man mit dem Zug zu einzelnen Orten braucht. Sie ändern sich, wenn ein Korridorabschnitt modernisiert, ein Bogen aufgeweitet oder eine neue Strecke eröffnet wird. COYPU Karto stellt solche Reisezeiten für das tschechische Netz dar. Ihre Aussagekraft hängt von realistischen Fahrzeiten ab – und diese von den Streckengeschwindigkeiten und letztlich von der Achsgeometrie.`,
  },
  sources: [spravaZeleznic, tentRegulation, tentPortal],
};
