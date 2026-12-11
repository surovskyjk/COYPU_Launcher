// The References section: the legislation, standards and regulations behind railway design and traffic in
// Czechia and the EU. Every link goes to the official publisher. Hosts must stay on the launcher's allowlist
// (src-tauri/src/launch.rs, ALLOWED_HOSTS); https only. `{LANG}` in a EUR-Lex link becomes CS, EN or DE.
import type { L10n, Lang } from './types';

export interface Reference {
  /** The identifier as it is cited: a number in the Collection of Laws, an EU act, a standard or a regulation. */
  code: string;
  title: L10n;
  note: L10n;
  url?: string;
}

export interface ReferenceGroup {
  id: string;
  title: L10n;
  intro: L10n;
  /** Where the items of a group are found when they have no page of their own (standards, internal rules). */
  links?: { label: L10n; url: string }[];
  items: Reference[];
}

const sb = (year: number, no: number) => `https://e-sbirka.gov.cz/sb/${year}/${no}`;
const celex = (id: string) => `https://eur-lex.europa.eu/legal-content/{LANG}/TXT/?uri=CELEX:${id}`;

export function referenceUrl(url: string, lang: Lang): string {
  return url.replace('{LANG}', lang.toUpperCase());
}

/** The same English title in every language: European standards are cited by their official English title. */
const en = (title: string): L10n => ({ cs: title, en: title, de: title });

export const referenceGroups: ReferenceGroup[] = [
  {
    id: 'czech-law',
    title: { cs: 'Právní předpisy ČR', en: 'Czech legislation', de: 'Tschechische Rechtsvorschriften' },
    intro: {
      cs: 'Aktuální znění v e-Sbírce, státní elektronické sbírce právních předpisů.',
      en: 'Current versions in e-Sbírka, the state’s electronic Collection of Laws (in Czech).',
      de: 'Aktuelle Fassungen in der e-Sbírka, der staatlichen elektronischen Gesetzessammlung (auf Tschechisch).',
    },
    items: [
      {
        code: '266/1994 Sb.',
        title: { cs: 'Zákon o dráhách', en: 'Railways Act', de: 'Eisenbahngesetz' },
        note: {
          cs: 'Kdo smí dráhu stavět a provozovat, ochranné pásmo dráhy, licence a státní dozor.',
          en: 'Who may build and operate a railway, the railway protection zone, licences and state supervision.',
          de: 'Wer eine Bahn bauen und betreiben darf, Bahnschutzzone, Lizenzen und staatliche Aufsicht.',
        },
        url: sb(1994, 266),
      },
      {
        code: '177/1995 Sb.',
        title: {
          cs: 'Vyhláška, kterou se vydává stavební a technický řád drah',
          en: 'Decree issuing the building and technical rules for railways',
          de: 'Verordnung über die Bau- und technische Ordnung der Bahnen',
        },
        note: {
          cs: 'Technické požadavky na stavbu drah: kolej, stavby a zařízení dráhy.',
          en: 'Technical requirements for building railways: track, structures and equipment.',
          de: 'Technische Anforderungen an den Bau von Bahnen: Gleis, Bauwerke und Anlagen.',
        },
        url: sb(1995, 177),
      },
      {
        code: '173/1995 Sb.',
        title: {
          cs: 'Vyhláška, kterou se vydává dopravní řád drah',
          en: 'Decree issuing the railway operating rules',
          de: 'Verordnung über die Verkehrsordnung der Bahnen',
        },
        note: {
          cs: 'Pravidla provozování dráhy a drážní dopravy.',
          en: 'Rules for operating railways and rail traffic.',
          de: 'Regeln für den Betrieb von Bahnen und den Eisenbahnverkehr.',
        },
        url: sb(1995, 173),
      },
      {
        code: '352/2004 Sb.',
        title: {
          cs: 'Vyhláška o provozní a technické propojenosti evropského železničního systému',
          en: 'Decree on the operational and technical interconnection of the European rail system',
          de: 'Verordnung über die betriebliche und technische Verknüpfung des europäischen Eisenbahnsystems',
        },
        note: {
          cs: 'Jak se v Česku uplatňují evropská pravidla interoperability.',
          en: 'How the European interoperability rules apply in Czechia.',
          de: 'Wie die europäischen Interoperabilitätsregeln in Tschechien gelten.',
        },
        url: sb(2004, 352),
      },
      {
        code: '283/2021 Sb.',
        title: { cs: 'Stavební zákon', en: 'Building Act', de: 'Baugesetz' },
        note: {
          cs: 'Povolování staveb včetně staveb drah; nahradil zákon č. 183/2006 Sb.',
          en: 'Permitting of construction, railway structures included; replaced Act No. 183/2006 Coll.',
          de: 'Genehmigung von Bauvorhaben, auch von Bahnanlagen; ersetzte das Gesetz Nr. 183/2006 Slg.',
        },
        url: sb(2021, 283),
      },
      {
        code: '416/2009 Sb.',
        title: {
          cs: 'Zákon o urychlení výstavby dopravní, vodní a energetické infrastruktury a infrastruktury elektronických komunikací (liniový zákon)',
          en: 'Act on accelerating the construction of transport, water, energy and electronic communications infrastructure (Linear Infrastructure Act)',
          de: 'Gesetz zur Beschleunigung des Baus von Verkehrs-, Wasser-, Energie- und elektronischer Kommunikationsinfrastruktur (Liniengesetz)',
        },
        note: {
          cs: 'Zrychlené povolování a výkup pozemků pro dopravní infrastrukturu.',
          en: 'Faster permitting and land acquisition for transport infrastructure.',
          de: 'Beschleunigte Genehmigung und Grunderwerb für Verkehrsinfrastruktur.',
        },
        url: sb(2009, 416),
      },
      {
        code: '184/2006 Sb.',
        title: {
          cs: 'Zákon o odnětí nebo omezení vlastnického práva k pozemku nebo ke stavbě (zákon o vyvlastnění)',
          en: 'Expropriation Act',
          de: 'Enteignungsgesetz',
        },
        note: {
          cs: 'Kdy a jak lze pozemek vyvlastnit pro stavbu ve veřejném zájmu.',
          en: 'When and how land can be expropriated for a project in the public interest.',
          de: 'Wann und wie Grundstücke für ein Vorhaben im öffentlichen Interesse enteignet werden können.',
        },
        url: sb(2006, 184),
      },
      {
        code: '256/2013 Sb.',
        title: { cs: 'Katastrální zákon', en: 'Cadastral Act', de: 'Katastergesetz' },
        note: {
          cs: 'Katastr nemovitostí: parcely, výměry a vlastnická práva.',
          en: 'The land register: parcels, areas and ownership.',
          de: 'Das Liegenschaftskataster: Flurstücke, Flächen und Eigentum.',
        },
        url: sb(2013, 256),
      },
    ],
  },
  {
    id: 'eu-law',
    title: { cs: 'Evropské předpisy a TSI', en: 'EU legislation and TSIs', de: 'EU-Recht und TSI' },
    intro: {
      cs: 'Texty v EUR-Lex se otevřou v jazyce aplikace. Stránka každého předpisu odkazuje i na jeho konsolidovaná znění.',
      en: 'EUR-Lex opens in the language of the app. Each act’s page also links to its consolidated versions.',
      de: 'EUR-Lex öffnet sich in der Sprache der App. Die Seite jedes Rechtsakts verweist auch auf seine konsolidierten Fassungen.',
    },
    items: [
      {
        code: '(EU) 2016/797',
        title: {
          cs: 'Směrnice o interoperabilitě železničního systému v Evropské unii',
          en: 'Directive on the interoperability of the rail system within the European Union',
          de: 'Richtlinie über die Interoperabilität des Eisenbahnsystems in der Europäischen Union',
        },
        note: {
          cs: 'Základ TSI a uvádění subsystémů do provozu.',
          en: 'The basis of the TSIs and of placing subsystems in service.',
          de: 'Grundlage der TSI und der Inbetriebnahme von Teilsystemen.',
        },
        url: celex('32016L0797'),
      },
      {
        code: '(EU) 2016/798',
        title: { cs: 'Směrnice o bezpečnosti železnic', en: 'Directive on railway safety', de: 'Richtlinie über Eisenbahnsicherheit' },
        note: {
          cs: 'Systémy zajišťování bezpečnosti, osvědčení o bezpečnosti, šetření nehod.',
          en: 'Safety management systems, safety certificates, accident investigation.',
          de: 'Sicherheitsmanagementsysteme, Sicherheitsbescheinigungen, Unfalluntersuchung.',
        },
        url: celex('32016L0798'),
      },
      {
        code: '2012/34/EU',
        title: {
          cs: 'Směrnice o vytvoření jednotného evropského železničního prostoru',
          en: 'Directive establishing a single European railway area',
          de: 'Richtlinie zur Schaffung eines einheitlichen europäischen Eisenbahnraums',
        },
        note: {
          cs: 'Přístup na infrastrukturu, poplatky za použití dráhy, prohlášení o dráze.',
          en: 'Access to infrastructure, track access charges, the network statement.',
          de: 'Zugang zur Infrastruktur, Wegeentgelte, Schienennetz-Nutzungsbedingungen.',
        },
        url: celex('32012L0034'),
      },
      {
        code: '(EU) 2024/1679',
        title: {
          cs: 'Nařízení o hlavních směrech Unie pro rozvoj transevropské dopravní sítě (TEN-T)',
          en: 'Regulation on Union guidelines for the development of the trans-European transport network (TEN-T)',
          de: 'Verordnung über Leitlinien der Union für den Aufbau des transeuropäischen Verkehrsnetzes (TEN-T)',
        },
        note: {
          cs: 'Požadavky na tratě sítě TEN-T: rychlost, nápravová hmotnost, délka vlaku, ETCS.',
          en: 'Requirements for TEN-T lines: speed, axle load, train length, ETCS.',
          de: 'Anforderungen an TEN-T-Strecken: Geschwindigkeit, Achslast, Zuglänge, ETCS.',
        },
        url: celex('32024R1679'),
      },
      {
        code: 'TSI INF · 1299/2014',
        title: {
          cs: 'TSI subsystému infrastruktura',
          en: 'TSI for the infrastructure subsystem',
          de: 'TSI für das Teilsystem Infrastruktur',
        },
        note: {
          cs: 'Rozchod, poloměry, převýšení a nedostatek převýšení, sklony, nástupiště.',
          en: 'Track gauge, radii, cant and cant deficiency, gradients, platforms.',
          de: 'Spurweite, Radien, Überhöhung und Überhöhungsfehlbetrag, Neigungen, Bahnsteige.',
        },
        url: celex('32014R1299'),
      },
      {
        code: 'TSI ENE · 1301/2014',
        title: { cs: 'TSI subsystému energie', en: 'TSI for the energy subsystem', de: 'TSI für das Teilsystem Energie' },
        note: {
          cs: 'Napájení trakce a trolejové vedení.',
          en: 'Traction power supply and the overhead contact line.',
          de: 'Bahnenergieversorgung und Oberleitung.',
        },
        url: celex('32014R1301'),
      },
      {
        code: 'TSI CCS · 2023/1695',
        title: {
          cs: 'TSI subsystémů řízení a zabezpečení',
          en: 'TSI for the control-command and signalling subsystems',
          de: 'TSI für die Teilsysteme Zugsteuerung, Zugsicherung und Signalgebung',
        },
        note: {
          cs: 'ETCS, rádiové spojení a detekce vlaků.',
          en: 'ETCS, radio communication and train detection.',
          de: 'ETCS, Funkkommunikation und Gleisfreimeldung.',
        },
        url: celex('32023R1695'),
      },
      {
        code: 'TSI OPE · 2019/773',
        title: {
          cs: 'TSI subsystému provoz a řízení dopravy',
          en: 'TSI for the operation and traffic management subsystem',
          de: 'TSI für das Teilsystem Verkehrsbetrieb und Verkehrssteuerung',
        },
        note: {
          cs: 'Provozní pravidla, sestava vlaku, komunikace při řízení dopravy.',
          en: 'Operating rules, train composition, communication in traffic management.',
          de: 'Betriebsregeln, Zugbildung, Kommunikation in der Verkehrssteuerung.',
        },
        url: celex('32019R0773'),
      },
      {
        code: 'TSI PRM · 1300/2014',
        title: {
          cs: 'TSI přístupnosti pro osoby se zdravotním postižením a osoby s omezenou schopností pohybu a orientace',
          en: 'TSI for accessibility for persons with disabilities and persons with reduced mobility',
          de: 'TSI für die Zugänglichkeit für Menschen mit Behinderungen und Menschen mit eingeschränkter Mobilität',
        },
        note: {
          cs: 'Nástupiště, přístupové cesty a informace pro cestující.',
          en: 'Platforms, access routes and passenger information.',
          de: 'Bahnsteige, Zugangswege und Fahrgastinformation.',
        },
        url: celex('32014R1300'),
      },
      {
        code: 'TSI SRT · 1303/2014',
        title: {
          cs: 'TSI bezpečnosti v železničních tunelech',
          en: 'TSI for safety in railway tunnels',
          de: 'TSI für die Sicherheit in Eisenbahntunneln',
        },
        note: {
          cs: 'Požární bezpečnost, evakuace a záchrana v tunelech.',
          en: 'Fire safety, evacuation and rescue in tunnels.',
          de: 'Brandschutz, Evakuierung und Rettung in Tunneln.',
        },
        url: celex('32014R1303'),
      },
      {
        code: 'RINF · 2019/777',
        title: {
          cs: 'Společné specifikace registru železniční infrastruktury',
          en: 'Common specifications for the register of railway infrastructure',
          de: 'Gemeinsame Spezifikationen für das Eisenbahninfrastrukturregister',
        },
        note: {
          cs: 'Co registr RINF eviduje o každém traťovém úseku.',
          en: 'What the RINF register records for every section of line.',
          de: 'Was das RINF-Register für jeden Streckenabschnitt erfasst.',
        },
        url: celex('32019R0777'),
      },
      {
        code: 'CSM · 402/2013',
        title: {
          cs: 'Společná bezpečnostní metoda pro hodnocení a posuzování rizik',
          en: 'Common safety method for risk evaluation and assessment',
          de: 'Gemeinsame Sicherheitsmethode für die Evaluierung und Bewertung von Risiken',
        },
        note: {
          cs: 'Jak se posuzují rizika významných změn na železnici.',
          en: 'How the risks of significant changes to the railway are assessed.',
          de: 'Wie die Risiken signifikanter Änderungen am Eisenbahnsystem bewertet werden.',
        },
        url: celex('32013R0402'),
      },
    ],
  },
  {
    id: 'standards',
    title: { cs: 'Technické normy', en: 'Technical standards', de: 'Technische Normen' },
    intro: {
      cs: 'Normy jsou autorská díla a prodává je Česká agentura pro standardizaci. Vyhledávání v katalogu je zdarma, plné texty jsou v ČSN online a v mnoha knihovnách. Vždy ověřte platné vydání.',
      en: 'Standards are copyrighted and sold by the Czech Standardization Agency (ČAS). Searching its catalogue is free; full texts are in ČSN online and in many libraries. Always check the current edition.',
      de: 'Normen sind urheberrechtlich geschützt und werden von der Tschechischen Normungsagentur (ČAS) verkauft. Die Katalogsuche ist kostenlos, Volltexte gibt es in ČSN online und in vielen Bibliotheken. Prüfen Sie immer die gültige Ausgabe.',
    },
    links: [
      {
        label: { cs: 'Vyhledávání ČSN (zdarma)', en: 'Search ČSN (free)', de: 'ČSN suchen (kostenlos)' },
        url: 'https://agenturacas.gov.cz/produkty-a-sluzby/technicke-normy/vyhledavani-csn-tni/',
      },
      {
        label: { cs: 'ČSN online (předplatné)', en: 'ČSN online (subscription)', de: 'ČSN online (Abonnement)' },
        url: 'https://agenturacas.gov.cz/produkty-a-sluzby/csn-online/',
      },
    ],
    items: [
      {
        code: 'ČSN 73 6360-1',
        title: {
          cs: 'Konstrukční a geometrické uspořádání koleje železničních drah a její prostorová poloha – Část 1: Projektování',
          en: 'Construction and geometric layout of railway track and its spatial position – Part 1: Design',
          de: 'Konstruktive und geometrische Gestaltung des Eisenbahngleises und seine Raumlage – Teil 1: Entwurf',
        },
        note: {
          cs: 'Poloměry, převýšení, přechodnice, sklony a jejich mezní hodnoty.',
          en: 'Radii, cant, transition curves, gradients and their limit values.',
          de: 'Radien, Überhöhung, Übergangsbögen, Neigungen und ihre Grenzwerte.',
        },
      },
      {
        code: 'ČSN 73 6360-2',
        title: {
          cs: 'Konstrukční a geometrické uspořádání koleje železničních drah a její prostorová poloha – Část 2: Stavba a přejímka, provoz a údržba',
          en: 'Construction and geometric layout of railway track and its spatial position – Part 2: Construction and acceptance, operation and maintenance',
          de: 'Konstruktive und geometrische Gestaltung des Eisenbahngleises und seine Raumlage – Teil 2: Bau und Abnahme, Betrieb und Instandhaltung',
        },
        note: {
          cs: 'Tolerance při přejímce a meze pro údržbu geometrie koleje.',
          en: 'Acceptance tolerances and maintenance limits of track geometry.',
          de: 'Abnahmetoleranzen und Instandhaltungsgrenzwerte der Gleisgeometrie.',
        },
      },
      {
        code: 'ČSN EN 13803',
        title: en('Railway applications – Track – Track alignment design parameters – Track gauges 1 435 mm and wider'),
        note: {
          cs: 'Evropská pravidla a meze pro návrh trasy koleje do 360 km/h.',
          en: 'European rules and limits for track alignment design up to 360 km/h.',
          de: 'Europäische Regeln und Grenzwerte für die Trassierung bis 360 km/h.',
        },
      },
      {
        code: 'ČSN EN 13848',
        title: en('Railway applications – Track – Track geometry quality (series)'),
        note: {
          cs: 'Měření a hodnocení geometrické kvality koleje.',
          en: 'Measuring and assessing track geometry quality.',
          de: 'Messung und Bewertung der Gleislagequalität.',
        },
      },
      {
        code: 'ČSN 73 6320',
        title: {
          cs: 'Průjezdné průřezy na drahách celostátních, drahách regionálních a vlečkách normálního rozchodu',
          en: 'Structure gauges on national and regional railways and standard-gauge sidings',
          de: 'Lichtraumprofile auf gesamtstaatlichen und regionalen Bahnen und regelspurigen Anschlussbahnen',
        },
        note: {
          cs: 'Průjezdný průřez a vzdálenosti kolejí v Česku.',
          en: 'Structure gauge and track spacing in Czechia.',
          de: 'Lichtraum und Gleisabstände in Tschechien.',
        },
      },
      {
        code: 'ČSN EN 15273',
        title: en('Railway applications – Gauges (series)'),
        note: {
          cs: 'Evropské metody výpočtu obrysů vozidel a průjezdného průřezu.',
          en: 'European methods for vehicle and infrastructure gauges.',
          de: 'Europäische Verfahren für Fahrzeug- und Infrastrukturbegrenzungslinien.',
        },
      },
      {
        code: 'ČSN 73 6380',
        title: {
          cs: 'Železniční přejezdy a přechody',
          en: 'Level crossings and pedestrian crossings',
          de: 'Bahnübergänge und Fußgängerüberwege',
        },
        note: {
          cs: 'Návrh úrovňových křížení dráhy s pozemní komunikací a stezkou.',
          en: 'Design of level crossings of railways with roads and paths.',
          de: 'Entwurf höhengleicher Kreuzungen der Bahn mit Straßen und Wegen.',
        },
      },
      {
        code: 'ČSN 73 6201',
        title: { cs: 'Projektování mostních objektů', en: 'Design of bridge structures', de: 'Entwurf von Brückenbauwerken' },
        note: {
          cs: 'Uspořádání mostů na pozemních komunikacích i drahách.',
          en: 'Layout of road and railway bridges.',
          de: 'Gestaltung von Straßen- und Eisenbahnbrücken.',
        },
      },
      {
        code: 'ČSN EN 1991-2',
        title: en('Eurocode 1: Actions on structures – Part 2: Traffic loads on bridges'),
        note: {
          cs: 'Zatěžovací modely železniční dopravy pro mosty (LM71).',
          en: 'Rail traffic load models for bridges (LM71).',
          de: 'Lastmodelle des Eisenbahnverkehrs für Brücken (LM71).',
        },
      },
      {
        code: 'ČSN EN 15528',
        title: en('Railway applications – Line categories for managing the interface between load limits of vehicles and infrastructure'),
        note: {
          cs: 'Traťové třídy zatížení podle nápravové a metrové hmotnosti.',
          en: 'Line categories by axle load and load per metre.',
          de: 'Streckenklassen nach Achslast und Meterlast.',
        },
      },
      {
        code: 'ČSN EN 50119',
        title: en('Railway applications – Fixed installations – Electric traction overhead contact lines'),
        note: {
          cs: 'Návrh trolejového vedení elektrické trakce.',
          en: 'Design of overhead contact lines for electric traction.',
          de: 'Entwurf von Oberleitungen für die elektrische Zugförderung.',
        },
      },
      {
        code: 'ČSN EN 50126-1',
        title: en('Railway applications – The specification and demonstration of Reliability, Availability, Maintainability and Safety (RAMS) – Part 1: Generic RAMS process'),
        note: {
          cs: 'Spolehlivost, pohotovost, udržovatelnost a bezpečnost železničních systémů.',
          en: 'Reliability, availability, maintainability and safety of railway systems.',
          de: 'Zuverlässigkeit, Verfügbarkeit, Instandhaltbarkeit und Sicherheit von Bahnsystemen.',
        },
      },
    ],
  },
  {
    id: 'sz',
    title: {
      cs: 'Předpisy Správy železnic',
      en: 'Správa železnic regulations',
      de: 'Vorschriften der Správa železnic',
    },
    intro: {
      cs: 'Vnitřní předpisy manažera infrastruktury, závazné pro práce na jeho síti. Předpisy s úrovní přístupu A lze zdarma stáhnout ze seznamu na Portálu provozování dráhy.',
      en: 'Internal regulations of the Czech infrastructure manager, binding for work on its network. Those with access level A can be downloaded free of charge from the list on its operations portal (in Czech).',
      de: 'Interne Vorschriften des tschechischen Infrastrukturbetreibers, verbindlich für Arbeiten in seinem Netz. Vorschriften der Zugangsstufe A sind kostenlos über die Liste im Betriebsportal abrufbar (auf Tschechisch).',
    },
    links: [
      {
        label: { cs: 'Seznam předpisů SŽ', en: 'List of SŽ regulations', de: 'Liste der SŽ-Vorschriften' },
        url: 'https://provoz.spravazeleznic.cz/portal/ViewArticle.aspx?oid=136',
      },
    ],
    items: [
      {
        code: 'SŽ S3',
        title: { cs: 'Železniční svršek', en: 'Track superstructure', de: 'Oberbau' },
        note: {
          cs: 'Konstrukce a údržba koleje a výhybek, prostorová poloha koleje.',
          en: 'Construction and maintenance of track and switches, track position.',
          de: 'Bau und Instandhaltung von Gleis und Weichen, Gleislage.',
        },
      },
      {
        code: 'SŽ S3/2',
        title: { cs: 'Bezstyková kolej', en: 'Continuous welded rail', de: 'Lückenloses Gleis' },
        note: {
          cs: 'Podmínky zřízení a udržování bezstykové koleje.',
          en: 'Conditions for laying and maintaining continuous welded track.',
          de: 'Bedingungen für Einbau und Unterhaltung des lückenlosen Gleises.',
        },
      },
      {
        code: 'SŽ S4',
        title: { cs: 'Železniční spodek', en: 'Track substructure', de: 'Unterbau' },
        note: {
          cs: 'Zemní těleso, pražcové podloží, odvodnění.',
          en: 'Earthworks, formation and drainage.',
          de: 'Erdkörper, Planum und Entwässerung.',
        },
      },
      {
        code: 'SŽ S4/4',
        title: { cs: 'Železniční přejezdy', en: 'Level crossings', de: 'Bahnübergänge' },
        note: {
          cs: 'Konstrukce, zřizování a údržba přejezdů.',
          en: 'Construction, installation and maintenance of level crossings.',
          de: 'Bau, Einrichtung und Instandhaltung von Bahnübergängen.',
        },
      },
      {
        code: 'SŽ D1',
        title: { cs: 'Dopravní a návěstní předpis', en: 'Traffic and signalling regulation', de: 'Fahrdienst- und Signalvorschrift' },
        note: {
          cs: 'Organizace a řízení drážní dopravy, návěsti.',
          en: 'Organising and controlling rail traffic, signals.',
          de: 'Organisation und Steuerung des Bahnbetriebs, Signale.',
        },
      },
      {
        code: 'SŽ SM011',
        title: {
          cs: 'Dokumentace staveb Správy železnic',
          en: 'Construction documentation of Správa železnic',
          de: 'Baudokumentation der Správa železnic',
        },
        note: {
          cs: 'Požadovaný obsah projektové dokumentace v jednotlivých stupních.',
          en: 'Required content of design documentation at each stage.',
          de: 'Geforderter Inhalt der Planungsunterlagen in jeder Phase.',
        },
      },
      {
        code: 'TKP',
        title: {
          cs: 'Technické kvalitativní podmínky staveb státních drah',
          en: 'Technical quality conditions for state railway construction',
          de: 'Technische Qualitätsbedingungen für Bauten der Staatsbahnen',
        },
        note: {
          cs: 'Požadavky na provedení a přejímku stavebních prací po kapitolách.',
          en: 'Requirements for executing and accepting construction work, chapter by chapter.',
          de: 'Anforderungen an Ausführung und Abnahme der Bauarbeiten, Kapitel für Kapitel.',
        },
      },
    ],
  },
  {
    id: 'bodies',
    title: { cs: 'Úřady, registry a přehledy', en: 'Authorities, registers and overviews', de: 'Behörden, Register und Übersichten' },
    intro: {
      cs: 'Kde hledat platné znění, aktuální údaje o síti a dozor nad drahami.',
      en: 'Where to find the current texts, up-to-date network data and railway supervision.',
      de: 'Wo es die geltenden Texte, aktuelle Netzdaten und die Bahnaufsicht gibt.',
    },
    items: [
      {
        code: 'SŽ',
        title: { cs: 'Prohlášení o dráze', en: 'Network statement', de: 'Schienennetz-Nutzungsbedingungen' },
        note: {
          cs: 'Tratě, jejich parametry a pravidla přidělování kapacity, pro každý jízdní řád.',
          en: 'Lines, their parameters and the rules for allocating capacity, for each timetable year.',
          de: 'Strecken, ihre Parameter und die Regeln der Kapazitätszuweisung, für jedes Fahrplanjahr.',
        },
        url: 'https://provoz.spravazeleznic.cz/portal/ViewArticle.aspx?oid=168',
      },
      {
        code: 'DÚ',
        title: { cs: 'Drážní úřad', en: 'Rail Authority (Drážní úřad)', de: 'Eisenbahnbehörde (Drážní úřad)' },
        note: {
          cs: 'Státní dozor nad drahami, licence a povolování vozidel.',
          en: 'State supervision of railways, operating licences and vehicle authorisation.',
          de: 'Staatliche Aufsicht über die Bahnen, Betriebsgenehmigungen und Fahrzeugzulassung.',
        },
        url: 'https://du.gov.cz/',
      },
      {
        code: 'MD',
        title: {
          cs: 'Ministerstvo dopravy – legislativa v drážní dopravě',
          en: 'Ministry of Transport – rail legislation',
          de: 'Verkehrsministerium – Eisenbahnrecht',
        },
        note: {
          cs: 'Přehled zákonů a vyhlášek pro drážní dopravu.',
          en: 'The laws and decrees for rail transport at a glance (in Czech).',
          de: 'Die Gesetze und Verordnungen für den Eisenbahnverkehr im Überblick (auf Tschechisch).',
        },
        url: 'https://md.gov.cz/Dokumenty/Drazni-doprava/Legislativa-v-drazni-doprave/Zakony-v-drazni-doprave',
      },
      {
        code: 'ERA',
        title: {
          cs: 'Agentura EU pro železnice – technické specifikace pro interoperabilitu',
          en: 'EU Agency for Railways – technical specifications for interoperability',
          de: 'Eisenbahnagentur der EU – Technische Spezifikationen für die Interoperabilität',
        },
        note: {
          cs: 'Přehled všech TSI, jejich změn a aplikačních příruček.',
          en: 'All TSIs, their revisions and application guides.',
          de: 'Alle TSI, ihre Überarbeitungen und Anwendungsleitfäden.',
        },
        url: 'https://www.era.europa.eu/domains/technical-specifications-interoperability_en',
      },
      {
        code: 'RINF',
        title: {
          cs: 'Registr železniční infrastruktury (ERA)',
          en: 'Register of Infrastructure (ERA)',
          de: 'Infrastrukturregister (ERA)',
        },
        note: {
          cs: 'Parametry tratí členských států v jednotné struktuře.',
          en: 'Line parameters of the member states in one common structure.',
          de: 'Streckenparameter der Mitgliedstaaten in einer gemeinsamen Struktur.',
        },
        url: 'https://www.era.europa.eu/domains/registers/rinf_en',
      },
      {
        code: 'TEN-T',
        title: {
          cs: 'Evropská komise – transevropská dopravní síť',
          en: 'European Commission – trans-European transport network',
          de: 'Europäische Kommission – transeuropäisches Verkehrsnetz',
        },
        note: {
          cs: 'Koridory, mapy sítě a financování.',
          en: 'Corridors, network maps and funding.',
          de: 'Korridore, Netzkarten und Finanzierung.',
        },
        url: 'https://transport.ec.europa.eu/transport-themes/infrastructure-and-investment/trans-european-transport-network-ten-t_en',
      },
    ],
  },
];
