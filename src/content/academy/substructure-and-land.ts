import type { Article } from '../types';
import { cuzk, gdpr, uoou } from './sources';

export const substructureAndLand: Article = {
  id: 'substructure-and-land',
  minutes: 3,
  title: {
    cs: 'Železniční spodek a pozemky',
    en: 'Substructure and land',
    de: 'Unterbau und Grundstücke',
  },
  summary: {
    cs: 'Co leží pod kolejí a proč na tom záleží, jak český katastr nemovitostí popisuje pozemky, které železnice potřebuje, a proč jsou údaje o vlastnících osobními údaji.',
    en: 'What lies beneath the track and why it matters, how the Czech cadastre describes the land a railway needs, and why owner data are personal data.',
    de: 'Was unter dem Gleis liegt und warum es zählt, wie das tschechische Kataster die Grundstücke beschreibt, die eine Bahn braucht, und warum Eigentümerdaten personenbezogene Daten sind.',
  },
  body: {
    cs: `## Železniční svršek a spodek

Železniční trať se tradičně dělí na dvě části.

**Železniční svršek** nese a vede kola: kolejnice, upevnění kolejnic, pražce a štěrkové lože, k tomu výhybky. Na některých tratích, zejména vysokorychlostních a v tunelech, nahrazuje štěrkové lože pevná jízdní dráha z betonu.

**Železniční spodek** je vše, co svršek nese: zemní těleso (náspy a zářezy) s podložím, konstrukční vrstvy na zemní pláni, **pláň tělesa železničního spodku**, na které leží štěrkové lože, dále odvodnění (příkopy a trativody) a stavby – mosty, propustky, tunely a opěrné zdi.

## Proč na spodku záleží

Zatížení od každé nápravy roznášejí kolejnice, pražce a štěrkové lože tak, aby napětí kleslo na hodnotu, kterou podloží snese. Pokud ji podloží nesnese, kolej sedá nerovnoměrně, její geometrická poloha se zhoršuje, vyžaduje časté podbíjení a následují pomalé jízdy. Rozhodují tři vlivy:

- **Únosnost**: zeminy se velmi liší tuhostí i pevností. Únosnost se ověřuje zkouškami, například statickou zatěžovací zkouškou deskou, z níž vychází modul přetvárnosti.
- **Voda**: nasycené jemnozrnné zeminy ztrácejí pevnost a pod provozem mohou být vytlačovány do štěrkového lože. Příčný sklon pláně a funkční odvodnění drží vodu stranou.
- **Mráz**: namrzavé zeminy při zamrzání zvětšují objem a při tání měknou. Konstrukční vrstvy dostatečné tloušťky takové zeminy před promrzáním chrání.

Zemní těleso musí být také stabilní: svahy náspů a zářezů se navrhují proti sesuvu a náspy časem sedají. K návrhu a posouzení železničního spodku a svršku má sloužit plánovaný nástroj COYPU Designer, který zatím není k dispozici.

## Pozemky a katastr nemovitostí

Každá nová nebo přeložená trať potřebuje pozemky. V Česku se evidují v **katastru nemovitostí**, který vedou katastrální úřady pod řízením ČÚZK. Na rozdíl od zemí, kde se katastr a pozemková kniha vedou odděleně, spojuje katastrální mapu s údaji o vlastnících a právech.

- Území státu je rozděleno na **katastrální území**, každé s názvem a číselným kódem; obec tvoří jedno nebo více katastrálních území.
- V rámci katastrálního území se pozemky člení na **parcely** s čísly jako 1234/5. Rozlišují se stavební parcely a pozemkové parcely.
- Vlastnictví se zapisuje na **list vlastnictví** (LV): uvádí vlastníky a jejich podíly, nemovitosti a omezení, například věcná břemena.

Pro zjištění dotčených parcel se koridor kolem osy – například půdorys zemního tělesa – protne s katastrální mapou. Rozlišuje se trvalý zábor (pozemky potřebné natrvalo) a dočasný zábor (pozemky využívané jen během stavby). S tímto krokem pomáhá COYPU Cadastre.

## Údaje o vlastnících jsou osobní údaje

Katastr je veřejný, avšak údaje o vlastnících, kteří jsou fyzickými osobami – jména, adresy a další identifikátory –, jsou **osobními údaji** podle obecného nařízení o ochraně osobních údajů (GDPR). Veřejná dostupnost tuto ochranu neruší. Zpracovávejte údaje o vlastnících jen pro určený a zákonný účel, získávejte jen to, co účel vyžaduje, neuchovávejte je déle, než je nutné, ukládejte je bezpečně a sdílejte je jen s těmi, kdo je potřebují. Seznamy čísel parcel lze často sdílet bez jmen vlastníků. Dozorovým úřadem v Česku je Úřad pro ochranu osobních údajů (ÚOOÚ). Tento článek není právní poradenství.`,
    en: `## Superstructure and substructure

A railway track is traditionally divided into two parts.

The **superstructure** carries and guides the wheels: rails, rail fastenings, sleepers and the ballast bed, together with turnouts. On some lines, especially high-speed lines and in tunnels, the ballast is replaced by a concrete slab track.

The **substructure** is everything that carries the superstructure: the earthworks (embankments and cuttings) with the ground beneath, protective layers on the subgrade surface, the **formation** on which the ballast rests, the drainage (ditches and subsurface drains) and the structures – bridges, culverts, tunnels and retaining walls.

## Why the substructure matters

The load of each axle is spread by the rails, the sleepers and the ballast until the stress is low enough for the subgrade to carry. If it cannot, the track settles unevenly, its geometry deteriorates and needs frequent tamping, and speed restrictions follow. Three factors dominate:

- **Bearing capacity**: soils differ widely in stiffness and strength. Bearing capacity is verified by tests such as the static plate load test, which yields a deformation modulus.
- **Water**: saturated fine-grained soils lose strength and can be pumped up into the ballast under traffic. A cross-fall of the formation and working drainage keep the water away.
- **Frost**: frost-susceptible soils heave when they freeze and soften when they thaw. Protective layers of sufficient thickness keep the frost out of such soils.

The earthworks must also stay stable: slopes of embankments and cuttings are designed against sliding, and embankments settle over time. The planned COYPU Designer, which is not available yet, is intended for the design and assessment of the railway substructure and superstructure.

## Land and the Czech cadastre

Every new or realigned railway needs land. In Czechia, land is recorded in the **cadastre of real estate** (katastr nemovitostí), kept by the regional cadastral offices under the direction of ČÚZK. Unlike in countries where the cadastre and the land register are kept separately, it combines the cadastral map with data on owners and rights.

- The country is divided into **cadastral areas** (katastrální území), each with a name and a numeric code; a municipality consists of one or more of them.
- Within a cadastral area, land is divided into **parcels** with numbers such as 1234/5. Building parcels (stavební parcely) are distinguished from land parcels (pozemkové parcely).
- Ownership is recorded on the **title deed** (list vlastnictví, LV): it lists the owners and their shares, the properties and encumbrances such as easements (věcná břemena).

To find the affected parcels, a corridor around the alignment – for example the footprint of the earthworks – is intersected with the cadastral map. Land needed permanently (permanent land take) is distinguished from land used only during construction (temporary land take). COYPU Cadastre helps with this step.

## Owner data are personal data

The cadastre is public, but data about owners who are natural persons – names, addresses and other identifiers – are **personal data** under the General Data Protection Regulation (GDPR). Being publicly accessible does not remove that protection. Process owner data only for a defined, lawful purpose, collect only what that purpose needs, keep them no longer than necessary, store them securely and share them only with those who need them. Lists of parcel numbers can often be shared without owner names. In Czechia, the supervisory authority is the Office for Personal Data Protection (ÚOOÚ). This article is not legal advice.`,
    de: `## Oberbau und Unterbau

Der Fahrweg der Eisenbahn wird traditionell in zwei Teile gegliedert.

Der **Oberbau** trägt und führt die Räder: Schienen, Schienenbefestigung, Schwellen und Schotterbett, dazu die Weichen. Auf manchen Strecken, vor allem Hochgeschwindigkeitsstrecken und in Tunneln, ersetzt eine Feste Fahrbahn aus Beton das Schotterbett.

Der **Unterbau** ist alles, was den Oberbau trägt: der Erdkörper (Dämme und Einschnitte) mit dem Untergrund, Schutzschichten auf dem Erdplanum, das **Planum**, auf dem der Schotter liegt, die Entwässerung (Gräben und Sickerleitungen) und die Ingenieurbauwerke – Brücken, Durchlässe, Tunnel und Stützmauern.

## Warum der Unterbau zählt

Die Last jeder Achse wird über Schienen, Schwellen und Schotter verteilt, bis die Spannung so gering ist, dass der Untergrund sie aufnehmen kann. Kann er das nicht, setzt sich das Gleis ungleichmäßig, die Gleislage verschlechtert sich, häufiges Stopfen wird nötig, und Langsamfahrstellen folgen. Drei Einflüsse dominieren:

- **Tragfähigkeit**: Böden unterscheiden sich stark in Steifigkeit und Festigkeit. Die Tragfähigkeit wird durch Versuche geprüft, etwa den statischen Plattendruckversuch, der einen Verformungsmodul liefert.
- **Wasser**: Wassergesättigte feinkörnige Böden verlieren an Festigkeit und können unter Verkehr in das Schotterbett hochgepumpt werden. Ein Quergefälle des Planums und eine funktionierende Entwässerung halten das Wasser fern.
- **Frost**: Frostempfindliche Böden heben sich beim Gefrieren und erweichen beim Tauen. Ausreichend dicke Schutzschichten halten den Frost von solchen Böden fern.

Der Erdkörper muss außerdem standsicher sein: Böschungen von Dämmen und Einschnitten werden gegen Rutschungen bemessen, und Dämme setzen sich mit der Zeit. Entwurf und Nachweis von Unterbau und Oberbau soll das geplante, noch nicht verfügbare Werkzeug COYPU Designer übernehmen.

## Grundstücke und das tschechische Kataster

Jede neue oder neu trassierte Bahn braucht Grund. In Tschechien werden Grundstücke im **Liegenschaftskataster** (katastr nemovitostí) geführt, das die regionalen Katasterämter unter Leitung des ČÚZK führen. Anders als in Ländern, in denen Kataster und Grundbuch getrennt geführt werden, verbindet es die Katasterkarte mit Angaben zu Eigentümern und Rechten.

- Das Staatsgebiet ist in **Katastralgemeinden** (katastrální území) gegliedert, jede mit Namen und Zahlencode; eine Gemeinde besteht aus einer oder mehreren davon.
- Innerhalb einer Katastralgemeinde ist der Boden in **Flurstücke** (Parzellen) mit Nummern wie 1234/5 aufgeteilt. Bauparzellen (stavební parcely) werden von Grundparzellen (pozemkové parcely) unterschieden.
- Das Eigentum wird auf dem **Eigentumsblatt** (list vlastnictví, LV) eingetragen: Es nennt die Eigentümer und ihre Anteile, die Liegenschaften und Belastungen wie Dienstbarkeiten (věcná břemena).

Um die betroffenen Flurstücke zu ermitteln, wird ein Korridor um die Achse – etwa die Grundfläche des Erdkörpers – mit der Katasterkarte verschnitten. Dauerhaft benötigte Flächen (dauerhafte Inanspruchnahme) werden von nur während des Baus genutzten Flächen (vorübergehende Inanspruchnahme) unterschieden. COYPU Cadastre unterstützt diesen Schritt.

## Eigentümerdaten sind personenbezogene Daten

Das Kataster ist öffentlich, doch Angaben zu Eigentümern, die natürliche Personen sind – Namen, Anschriften und weitere Kennungen –, sind **personenbezogene Daten** im Sinne der Datenschutz-Grundverordnung (DSGVO). Die öffentliche Zugänglichkeit hebt diesen Schutz nicht auf. Verarbeiten Sie Eigentümerdaten nur für einen festgelegten, rechtmäßigen Zweck, erheben Sie nur, was dieser Zweck erfordert, speichern Sie sie nicht länger als nötig, schützen Sie sie angemessen und geben Sie sie nur an diejenigen weiter, die sie brauchen. Listen von Flurstücksnummern lassen sich oft ohne Eigentümernamen weitergeben. Zuständige Aufsichtsbehörde in Tschechien ist das Amt für den Schutz personenbezogener Daten (ÚOOÚ). Dieser Artikel ist keine Rechtsberatung.`,
  },
  sources: [cuzk, gdpr, uoou],
};
