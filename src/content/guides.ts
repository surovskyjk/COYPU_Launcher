// Step-by-step guides of the Guides tab. Bodies are Markdown; UI labels are quoted in bold exactly as
// each tool shows them (English-only tools keep their English labels in every language).
import type { Guide } from './types';

export const guides: Guide[] = [
  {
    id: 'first-steps',
    title: { cs: 'První kroky', en: 'First steps', de: 'Erste Schritte' },
    summary: {
      cs: 'Nastavte launcher: jazyk, pracovní složku, nástroje, aktualizace a příručky.',
      en: 'Set up the launcher: language, workspace, the tools, updates and the manuals.',
      de: 'Den Launcher einrichten: Sprache, Arbeitsordner, Werkzeuge, Updates und Handbücher.',
    },
    tools: ['feeder', 'coypu', 'karto'],
    steps: [
      {
        id: 'language-and-workspace',
        title: { cs: 'Zvolte jazyk a pracovní složku', en: 'Choose the language and the workspace', de: 'Sprache und Arbeitsordner wählen' },
        body: {
          cs: `Při prvním spuštění se otevře dialog **Vítejte v COYPU Launcheru**. V části **Zvolte jazyk** vyberte češtinu, angličtinu nebo němčinu. Rozhodněte, zda má launcher **Při spuštění launcheru automaticky kontrolovat nová vydání** — volba je ve výchozím stavu vypnutá a posílá jen anonymní dotazy na GitHub. V části **Vaše pracovní složka COYPU** ponechte navrženou složku (*Dokumenty\\COYPU*) nebo zvolte jinou: je to jediná složka, kde se potkávají vstupy a výstupy všech nástrojů. Klikněte na **Začít**.

Vše lze později změnit: jazyk v **Nastavení** › **Jazyk**, pracovní složku v **Data a složky** › **Změnit pracovní složku…**.`,
          en: `On the first start, the dialog **Welcome to COYPU Launcher** opens. Under **Choose your language**, pick Czech, English or German. Decide whether the launcher may **Check for new releases automatically when the launcher starts** — the option is off by default and only sends anonymous requests to GitHub. Under **Your COYPU workspace**, keep the suggested folder (*Documents\\COYPU*) or choose another one: it is the one folder where the inputs and outputs of all tools meet. Click **Start**.

You can change everything later: the language in **Settings** › **Language**, the workspace in **Data & folders** › **Change workspace…**.`,
          de: `Beim ersten Start öffnet sich der Dialog **Willkommen beim COYPU Launcher**. Wählen Sie unter **Sprache wählen** Tschechisch, Englisch oder Deutsch. Entscheiden Sie, ob der Launcher **Beim Start des Launchers automatisch nach neuen Releases suchen** soll — die Option ist anfangs aus und sendet nur anonyme Anfragen an GitHub. Behalten Sie unter **Ihr COYPU-Arbeitsordner** den vorgeschlagenen Ordner (*Dokumente\\COYPU*) oder wählen Sie einen anderen: In diesem einen Ordner treffen sich Ein- und Ausgaben aller Werkzeuge. Klicken Sie auf **Los geht’s**.

Alles lässt sich später ändern: die Sprache unter **Einstellungen** › **Sprache**, den Arbeitsordner unter **Daten & Ordner** › **Arbeitsordner ändern…**.`,
        },
        actions: [
          { kind: 'settings' },
        ],
      },
      {
        id: 'workspace-folders',
        title: { cs: 'Vytvořte pracovní složky', en: 'Create the workspace folders', de: 'Arbeitsordner anlegen' },
        body: {
          cs: `Otevřete **Data a složky** a klikněte na **Vytvořit pracovní složky**. Launcher v pracovní složce vytvoří podsložku pro každé předání:

- \`Feeder\` — osy v LandXML, projekty \`.coypuf\` a CSV zastávek z COYPU Feeder,
- \`COYPU\` — projekty \`.coypu\` a zprávy,
- \`Karto/Data/CZ\` — soubory \`.coypu\`, které kreslí COYPU Karto; \`Karto/Exports\` — jeho mapy PDF, PNG a HTML,
- \`Builder\` — dokumenty COYPU Builder,
- \`TrackDesignUtility\` — uložená katastrální data nástroje COYPU Cadastre.

Zároveň připraví soubor nastavení pro Karto, aby Karto četlo a zapisovalo právě do těchto složek. Ukládejte výstupy nástrojů sem a objeví se na obrazovce **Soubory**.`,
          en: `Open **Data & folders** and click **Create workspace folders**. The launcher creates one subfolder per hand-over in your workspace:

- \`Feeder\` — LandXML alignments, \`.coypuf\` projects and stops CSV from COYPU Feeder,
- \`COYPU\` — \`.coypu\` projects and reports,
- \`Karto/Data/CZ\` — the \`.coypu\` files COYPU Karto draws; \`Karto/Exports\` — its PDF, PNG and HTML maps,
- \`Builder\` — COYPU Builder documents,
- \`TrackDesignUtility\` — the cadastral data stored by COYPU Cadastre.

It also prepares a settings file for Karto, so that Karto reads and writes exactly these folders. Save the outputs of the tools here and they appear in the **Files** screen.`,
          de: `Öffnen Sie **Daten & Ordner** und klicken Sie auf **Arbeitsordner anlegen**. Der Launcher legt im Arbeitsordner für jede Übergabe einen Unterordner an:

- \`Feeder\` — LandXML-Achsen, \`.coypuf\`-Projekte und Halte-CSV aus COYPU Feeder,
- \`COYPU\` — \`.coypu\`-Projekte und Berichte,
- \`Karto/Data/CZ\` — die \`.coypu\`-Dateien, die COYPU Karto zeichnet; \`Karto/Exports\` — seine PDF-, PNG- und HTML-Karten,
- \`Builder\` — Dokumente von COYPU Builder,
- \`TrackDesignUtility\` — die gespeicherten Katasterdaten von COYPU Cadastre.

Außerdem legt er eine Einstellungsdatei für Karto an, damit Karto genau diese Ordner liest und beschreibt. Speichern Sie die Ergebnisse der Werkzeuge dort, dann erscheinen sie im Bereich **Dateien**.`,
        },
        actions: [
          { kind: 'folder', folder: 'Feeder' },
          { kind: 'files' },
        ],
      },
      {
        id: 'install-tools',
        title: { cs: 'Nainstalujte nástroje', en: 'Install the tools', de: 'Werkzeuge installieren' },
        body: {
          cs: `Otevřete **Nástroje** a nejprve klikněte na **Zkontrolovat aktualizace**: launcher se zeptá GitHubu na nejnovější vydání. Potom klikněte na **Nainstalovat** u **COYPU Feeder** a **COYPU Speed**. Každý balíček se před rozbalením porovná s kontrolním součtem SHA-256, který GitHub zveřejňuje; balíček, který nesouhlasí, se nenainstaluje. Nástroje se instalují jen pro váš účet Windows, bez práv správce.

Některé nástroje vyžadují jiný postup. **COYPU Karto** a **COYPU Cadastre** ukazují **Zatím neveřejné**: pokud jste jejich balíček dostali, použijte **Nainstalovat ze staženého souboru…**. **COYPU Builder** nemá vydání a spouští se ze zdrojového kódu (viz jeho vlastní návod). **COYPU Designer** má stav **Zatím nevydán**.`,
          en: `Open **Tools** and first click **Check for updates**: the launcher asks GitHub for the latest releases. Then click **Install** on **COYPU Feeder** and **COYPU Speed**. Every package is checked against the SHA-256 checksum GitHub publishes before it is unpacked; a package that does not match is not installed. The tools are installed for your Windows account only, without administrator rights.

Some tools need another way in. **COYPU Karto** and **COYPU Cadastre** show **Not public yet**: if you received their package, use **Install from a downloaded file…**. **COYPU Builder** has no release and runs from a source checkout (see its own guide). **COYPU Designer** has the state **Not released yet**.`,
          de: `Öffnen Sie **Werkzeuge** und klicken Sie zuerst auf **Nach Updates suchen**: Der Launcher fragt GitHub nach den neuesten Releases. Klicken Sie dann bei **COYPU Feeder** und **COYPU Speed** auf **Installieren**. Jedes Paket wird vor dem Entpacken mit der SHA-256-Prüfsumme verglichen, die GitHub veröffentlicht; ein abweichendes Paket wird nicht installiert. Die Werkzeuge werden nur für Ihr Windows-Konto installiert, ohne Administratorrechte.

Manche Werkzeuge brauchen einen anderen Weg. **COYPU Karto** und **COYPU Cadastre** zeigen **Noch nicht öffentlich**: Wenn Sie das Paket erhalten haben, nutzen Sie **Aus heruntergeladener Datei installieren…**. **COYPU Builder** hat kein Release und läuft aus einem Quellcode-Ordner (siehe eigene Anleitung). **COYPU Designer** ist ausgegraut und als **Noch nicht erschienen** markiert.`,
        },
        actions: [
          { kind: 'tools' },
          { kind: 'install', tool: 'feeder' },
          { kind: 'install', tool: 'coypu' },
        ],
      },
      {
        id: 'where-data-lives',
        title: { cs: 'Kde jsou vaše data', en: 'Know where your data lives', de: 'Wo Ihre Daten liegen' },
        body: {
          cs: `**Data a složky** ukazují tři druhy složek:

- **Pracovní složka** — vaše projekty a soubory, které si nástroje předávají. Aktualizace ani odinstalace nástroje na ni nesáhne. Launcher ji jen čte; zapisuje do ní pouze na váš pokyn (vytvoření složek, přidání projektu do Karto).
- **Nainstalované nástroje** — programové soubory, jedna složka pro každý nástroj a verzi. Lze je smazat: launcher je umí nainstalovat znovu.
- **Data nástrojů** — nastavení a dočasná data, která si nástroje zapisují samy, například katalog vozidel COYPU Speed nebo seznam českých tratí ve Feederu.

Zálohujte pracovní složku; je v ní vše, co je vaše. Karta **Soubory** ukazuje její obsah a každý soubor zobrazí v náhledu.`,
          en: `**Data & folders** lists three kinds of folders:

- **Workspace** — your projects and the files the tools exchange. Updating or uninstalling a tool never touches it. The launcher only reads it; it writes there only when you ask (creating folders, adding a project to Karto).
- **Installed tools** — the program files, one folder per tool and version. Safe to delete: the launcher can reinstall them.
- **Tool data** — settings and temporary data the tools write themselves, for example COYPU Speed's vehicle catalogue or Feeder's list of Czech lines.

Back up the workspace; it holds everything that is yours. The **Files** tab shows its content and previews each file.`,
          de: `**Daten & Ordner** zeigt drei Arten von Ordnern:

- **Arbeitsordner** — Ihre Projekte und die Dateien, die die Werkzeuge austauschen. Updates und Deinstallationen lassen ihn unberührt. Der Launcher liest ihn nur; er schreibt dort nur auf Ihren Wunsch (Ordner anlegen, Projekt zu Karto hinzufügen).
- **Installierte Werkzeuge** — die Programmdateien, ein Ordner je Werkzeug und Version. Sie dürfen gelöscht werden: Der Launcher installiert sie neu.
- **Werkzeugdaten** — Einstellungen und temporäre Daten, die die Werkzeuge selbst schreiben, etwa der Fahrzeugkatalog von COYPU Speed oder die tschechische Streckenliste des Feeders.

Sichern Sie den Arbeitsordner; er enthält alles, was Ihnen gehört. Der Bereich **Dateien** zeigt seinen Inhalt mit Vorschau.`,
        },
        actions: [
          { kind: 'files' },
        ],
      },
      {
        id: 'updates-and-rollback',
        title: { cs: 'Aktualizace a návrat k předchozí verzi', en: 'Update, and go back if needed', de: 'Aktualisieren und bei Bedarf zurück' },
        body: {
          cs: `Občas klikněte v **Nástrojích** na **Zkontrolovat aktualizace**, nebo v **Nastavení** zaškrtněte **Při spuštění launcheru kontrolovat nová vydání**. Má-li nástroj nové vydání, launcher u něj nabídne **Aktualizovat na** s číslem verze; nástroj nejprve zavřete a pak klikněte. Každá verze se instaluje do vlastní složky a soubory, které si nástroj drží vedle programu (nastavení a vozidla COYPU Speed, nastavení a data Karto), se do ní přenesou.

Je-li v **Nastavení** zaškrtnuto **Ponechat předchozí verzi každého nástroje pro návrat** (výchozí stav), zůstane předchozí verze nainstalovaná. Pokud nová nefunguje, jak má, otevřete u nástroje **Nainstalované verze** a klikněte na **Používat tuto verzi**.`,
          en: `Click **Check for updates** in **Tools** now and then, or tick **Check for new releases when the launcher starts** in **Settings**. When a tool has a new release, the launcher offers **Update to** and the version; close the tool first, then click it. Each version is installed into its own folder, and the files a tool keeps next to its program (COYPU's settings and vehicles, Karto's settings and data) are carried over into it.

With **Keep the previous version of each tool, so that you can go back to it** ticked in **Settings** (the default), the version you had before stays installed. If the new one misbehaves, open **Installed versions** under the tool and click **Use this version**.`,
          de: `Klicken Sie unter **Werkzeuge** ab und zu auf **Nach Updates suchen**, oder aktivieren Sie in den **Einstellungen** **Beim Start des Launchers nach neuen Releases suchen**. Hat ein Werkzeug ein neues Release, bietet der Launcher **Auf … aktualisieren** an; schließen Sie das Werkzeug zuerst und klicken Sie dann darauf. Jede Version wird in einen eigenen Ordner installiert, und die Dateien, die ein Werkzeug neben seinem Programm ablegt (Einstellungen und Fahrzeuge von COYPU Speed, Einstellungen und Daten von Karto), werden übernommen.

Ist in den **Einstellungen** **Vorherige Version jedes Werkzeugs behalten, um zu ihr zurückkehren zu können** aktiv (Standard), bleibt die bisherige Version installiert. Macht die neue Probleme, öffnen Sie beim Werkzeug **Installierte Versionen** und klicken Sie auf **Diese Version verwenden**.`,
        },
        actions: [
          { kind: 'tools' },
          { kind: 'settings' },
        ],
      },
      {
        id: 'manuals',
        title: { cs: 'Kde najdete příručky', en: 'Find the manuals', de: 'Die Handbücher finden' },
        body: {
          cs: `Každý nástroj má podrobnou příručku v angličtině a češtině; němečtí čtenáři dostanou anglickou. Otevřete je v **Akademie** › **Příručky**, nebo tlačítky **Příručka** v krocích těchto návodů, která vedou rovnou na správnou kapitolu. Před prvním spuštěním nástroje si přečtěte jeho kapitolu o instalaci: uvádí systémové požadavky a místo, kam nástroj ukládá svá nastavení.

Nástroje mají i vlastní nápovědu: COYPU Speed otevře panel nápovědy klávesou **F1**, COYPU Feeder má nabídku **Help**. Výsledky všech nástrojů COYPU jsou inženýrskou pomůckou — před použitím v projektu je zkontrolujte.`,
          en: `Every tool has a step-by-step manual in English and Czech; German readers get the English one. Open the manuals from **Academy** › **Manuals**, or with the **Manual** buttons in the steps of these guides, which lead straight to the right chapter. Read a tool's installation chapter before its first start: it lists the system requirements and where the tool keeps its settings.

The tools have help of their own as well: COYPU Speed opens its help panel with **F1**, COYPU Feeder has the **Help** menu. The results of all COYPU tools are engineering aids — check them before you use them in a design.`,
          de: `Jedes Werkzeug hat ein Schritt-für-Schritt-Handbuch auf Englisch und Tschechisch; deutschsprachige Leser erhalten das englische. Sie öffnen die Handbücher unter **Akademie** › **Handbücher** oder über die Schaltflächen **Handbuch** in den Schritten dieser Anleitungen, die direkt zum passenden Kapitel führen. Lesen Sie vor dem ersten Start eines Werkzeugs sein Installationskapitel: Es nennt die Systemanforderungen und den Ort seiner Einstellungen.

Die Werkzeuge haben auch eigene Hilfe: COYPU Speed öffnet sein Hilfefenster mit **F1**, COYPU Feeder hat das Menü **Help**. Die Ergebnisse aller COYPU-Werkzeuge sind Hilfsmittel für Ingenieure — prüfen Sie sie, bevor Sie sie in einem Entwurf verwenden.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '01-installation.md',
              label: { cs: 'COYPU Feeder: Instalace', en: 'COYPU Feeder: Installation', de: 'COYPU Feeder: Installation' },
            },
          },
          {
            kind: 'manual',
            ref: {
              tool: 'coypu',
              file: '01-installation.md',
              label: { cs: 'COYPU Speed: Instalace', en: 'COYPU Speed: Installation', de: 'COYPU Speed: Installation' },
            },
          },
          {
            kind: 'manual',
            ref: {
              tool: 'karto',
              file: '01-installation.md',
              label: { cs: 'COYPU Karto: Instalace', en: 'COYPU Karto: Installation', de: 'COYPU Karto: Installation' },
            },
          },
        ],
      },
    ],
  },
  {
    id: 'osm-to-map',
    title: { cs: 'Z OpenStreetMap do mapy jízdních dob', en: 'From OpenStreetMap to a running-time map', de: 'Von OpenStreetMap zur Fahrzeitenkarte' },
    summary: {
      cs: 'Hlavní řetězec: proložte osu trati v COYPU Feeder, navrhněte převýšení a nasimulujte jízdy v COYPU Speed a v COYPU Karto vykreslete a exportujte jízdní doby.',
      en: 'The main chain: fit the alignment of a line in COYPU Feeder, design cant and simulate the runs in COYPU Speed, then draw and export the running times in COYPU Karto.',
      de: 'Die Hauptkette: die Achse einer Strecke in COYPU Feeder einpassen, in COYPU Speed die Überhöhung entwerfen und Fahrten simulieren, dann in COYPU Karto die Fahrzeiten zeichnen und exportieren.',
    },
    tools: ['feeder', 'coypu', 'karto'],
    steps: [
      {
        id: 'feeder-find-line',
        title: { cs: 'Vyhledejte trať v COYPU Feeder', en: 'Find the line in COYPU Feeder', de: 'Strecke in COYPU Feeder finden' },
        body: {
          cs: `Spusťte COYPU Feeder; potřebujete připojení k internetu. Okno se otevře na kroku **Step 1 — Find Railway** (Vyhledání trati). Rozhraní je jen anglicky.

1. Klikněte na kartu **Czech Railways** (České železnice) — přiložený seznam českých tratí se zobrazí okamžitě.
2. Do pole **Filter:** napište číslo trati, název nebo koncovou stanici.
3. Klikněte na trať a potom na **Fetch selected** (Načíst vybranou).

Další možnosti: karta **Search** (podle **Timetable line number (ref tag)**, **Name** nebo **Number in relation name**, případně číselné ID relace OSM s tlačítkem **Fetch**) a karta **In View** pro aktuální výřez mapy (nejvýše asi 20 × 20 km). Vytížené servery OpenStreetMap mohou odpovídat pomaleji.`,
          en: `Start COYPU Feeder; you need an internet connection. The window opens on **Step 1 — Find Railway**. Its interface is in English only.

1. Click the **Czech Railways** tab — the bundled list of Czech lines appears at once.
2. Type a line number, a name or a terminal station into **Filter:**.
3. Click the line, then **Fetch selected**.

Other ways in: the **Search** tab (by **Timetable line number (ref tag)**, **Name** or **Number in relation name**, or a numeric OSM relation ID with **Fetch**) and the **In View** tab for the current map view (at most about 20 × 20 km). Busy OpenStreetMap servers can take a while to answer.`,
          de: `Starten Sie COYPU Feeder; Sie brauchen eine Internetverbindung. Das Fenster öffnet sich bei **Step 1 — Find Railway** (Strecke suchen). Die Oberfläche ist nur auf Englisch.

1. Klicken Sie auf den Reiter **Czech Railways** (Tschechische Bahnen) — die mitgelieferte Liste tschechischer Strecken erscheint sofort.
2. Geben Sie in **Filter:** eine Streckennummer, einen Namen oder einen Endbahnhof ein.
3. Klicken Sie auf die Strecke und dann auf **Fetch selected** (Auswahl laden).

Weitere Wege: der Reiter **Search** (nach **Timetable line number (ref tag)**, **Name** oder **Number in relation name** oder eine numerische OSM-Relations-ID mit **Fetch**) und der Reiter **In View** für den aktuellen Kartenausschnitt (höchstens etwa 20 × 20 km). Ausgelastete OpenStreetMap-Server antworten manchmal langsam.`,
        },
        actions: [
          { kind: 'launch', tool: 'feeder' },
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '04-find-and-select.md',
              label: { cs: 'Vyhledání trati a výběr kolejí', en: 'Finding a line and selecting tracks', de: 'Strecke finden und Gleise wählen' },
            },
          },
        ],
      },
      {
        id: 'feeder-select-section',
        title: { cs: 'Vyberte kolej (krok 2)', en: 'Select the track (Step 2)', de: 'Gleis wählen (Schritt 2)' },
        body: {
          cs: `**Step 2 — Select Section** (Výběr úseku) vypíše úseky relace jako koleje v seznamu **Select tracks to export:** a v mapě je vykreslí různými barvami. Osa se prokládá podle **jedné** koleje — první vybrané.

- Pokud trať přišla jako několik kolejí, které tvoří jednu trasu, vyberte všechny a klikněte na **🔗 Merge selected** (Sloučit vybrané); konce vzdálené více než 50 m sloučit nelze.
- Potřebujete-li jen část koleje, vyberte ji, klikněte na **📍 Split at map point** (Rozdělit v bodě mapy) a klikněte do mapy.
- Nepotřebné koleje odstraňte tlačítkem **🗑 Remove selected**.

Zkontrolujte, že je vybrána správná kolej, a klikněte na **Next → Configure** (Další → Konfigurace).`,
          en: `**Step 2 — Select Section** lists the ways of the relation as tracks under **Select tracks to export:** and draws them on the map in different colours. The alignment is fitted to **one** track — the first selected one.

- If the line arrived as several tracks that form one route, select them all and click **🔗 Merge selected** (ends more than 50 m apart are refused).
- If you need only part of a track, select it, click **📍 Split at map point** and click the map.
- Remove tracks you do not need with **🗑 Remove selected**.

Make sure the right track is selected and click **Next → Configure**.`,
          de: `**Step 2 — Select Section** (Abschnitt wählen) listet die Wege der Relation als Gleise unter **Select tracks to export:** und zeichnet sie farbig in die Karte. Die Achse wird an **ein** Gleis angepasst — das erste ausgewählte.

- Kam die Strecke als mehrere Gleise, die eine Route bilden, wählen Sie alle aus und klicken Sie auf **🔗 Merge selected** (Auswahl zusammenführen); Enden, die mehr als 50 m auseinanderliegen, werden abgelehnt.
- Brauchen Sie nur einen Teil, wählen Sie das Gleis, klicken Sie auf **📍 Split at map point** und dann in die Karte.
- Nicht benötigte Gleise entfernen Sie mit **🗑 Remove selected**.

Prüfen Sie, dass das richtige Gleis gewählt ist, und klicken Sie auf **Next → Configure**.`,
        },
        actions: [],
      },
      {
        id: 'feeder-configure',
        title: { cs: 'Nastavte projekt a proložení (krok 3)', en: 'Set the project and the fitting values (Step 3)', de: 'Projekt und Anpassungswerte festlegen (Schritt 3)' },
        body: {
          cs: `V kroku **Step 3 — Configure** (Konfigurace):

1. Do pole **Project name:** (Název projektu) napište název — zapíše se do LandXML a nabídne se jako název souboru.
2. Zkontrolujte hodnoty ve skupině **Alignment Geometry** (Geometrie osy): **Max deviation (PI tolerance):** (výchozí 1,00 m; menší hodnota sleduje OSM věrněji, ale s více prvky), **Minimum curve radius:** (150 m) a **Spiral length (Level 3):** (20 m).
3. Ponechte zaškrtnuté **Auto-consolidate curve runs (recommended)**.
4. Skupina **Export Settings** jen předvyplňuje niveletu v kroku 8 (interval vzorkování, délka zakružovacích oblouků, **Elevation source:**); pro české tratě ponechte **ČÚZK DMR 5G**.
5. Klikněte na **Next → Candidates** (Další → Varianty).`,
          en: `In **Step 3 — Configure**:

1. Type a name into **Project name:** — it is written into the LandXML and suggested as the file name.
2. Check the **Alignment Geometry** values: **Max deviation (PI tolerance):** (default 1.00 m; a smaller value follows OSM more closely, with more elements), **Minimum curve radius:** (150 m) and **Spiral length (Level 3):** (20 m).
3. Leave **Auto-consolidate curve runs (recommended)** ticked.
4. The **Export Settings** only seed the vertical profile of Step 8 (sample interval, vertical curve length, **Elevation source:**); keep **ČÚZK DMR 5G** for Czech lines.
5. Click **Next → Candidates**.`,
          de: `In **Step 3 — Configure** (Konfiguration):

1. Geben Sie in **Project name:** einen Namen ein — er wird in die LandXML geschrieben und als Dateiname vorgeschlagen.
2. Prüfen Sie die Werte unter **Alignment Geometry**: **Max deviation (PI tolerance):** (Standard 1,00 m; ein kleinerer Wert folgt OSM enger, mit mehr Elementen), **Minimum curve radius:** (150 m) und **Spiral length (Level 3):** (20 m).
3. Lassen Sie **Auto-consolidate curve runs (recommended)** aktiviert.
4. Die **Export Settings** geben nur Startwerte für den Längsschnitt in Schritt 8 vor (Abtastabstand, Ausrundungslänge, **Elevation source:**); behalten Sie für tschechische Strecken **ČÚZK DMR 5G**.
5. Klicken Sie auf **Next → Candidates**.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '05-configure-and-candidates.md',
              label: { cs: 'Konfigurace a varianty osy', en: 'Configuration and candidate alignments', de: 'Konfiguration und Achsvarianten' },
            },
          },
        ],
      },
      {
        id: 'feeder-candidates',
        title: { cs: 'Vyberte variantu osy (krok 4)', en: 'Choose a candidate alignment (Step 4)', de: 'Eine Achsvariante wählen (Schritt 4)' },
        body: {
          cs: `**Step 4 — Candidates** (Varianty) na pozadí spočítá tři úrovně osy a každou vykreslí do mapy:

- **Level 1 — OSM Polyline** — surová linie z OSM, jen pro srovnání;
- **Level 2 — Lines + Arcs** — přímé a kružnicové oblouky se spojitou tečnou (C1);
- **Level 3 — Lines + Spirals + Arcs** — navíc přechodnice tvaru klotoidy.

Počkejte na *3/3 algorithms succeeded*. Porovnejte na kartách **Max deviation:**, **RMSE:**, **Elements:** a **C1 mismatch:** (zelená hodnota C1 znamená méně než 0,1°). Pro COYPU Speed zvolte **Level 3 — Lines + Spirals + Arcs** a klikněte na **Select This** (Vybrat tuto). Tlačítkem **← Back to Configure** se vrátíte ke změně hodnot.`,
          en: `**Step 4 — Candidates** computes three alignment levels in the background and draws each on the map:

- **Level 1 — OSM Polyline** — the raw OSM line, a reference only;
- **Level 2 — Lines + Arcs** — straights and circular curves with a continuous tangent (C1);
- **Level 3 — Lines + Spirals + Arcs** — adds clothoid transition curves.

Wait for *3/3 algorithms succeeded*. Compare **Max deviation:**, **RMSE:**, **Elements:** and **C1 mismatch:** on the cards (a green C1 means less than 0.1°). For COYPU Speed choose **Level 3 — Lines + Spirals + Arcs** and click **Select This**. **← Back to Configure** takes you back to change the values.`,
          de: `**Step 4 — Candidates** (Varianten) berechnet im Hintergrund drei Achsstufen und zeichnet jede in die Karte:

- **Level 1 — OSM Polyline** — die rohe OSM-Linie, nur als Referenz;
- **Level 2 — Lines + Arcs** — Geraden und Kreisbögen mit stetiger Tangente (C1);
- **Level 3 — Lines + Spirals + Arcs** — zusätzlich Übergangsbögen als Klothoiden.

Warten Sie auf *3/3 algorithms succeeded*. Vergleichen Sie auf den Karten **Max deviation:**, **RMSE:**, **Elements:** und **C1 mismatch:** (ein grünes C1 heißt unter 0,1°). Für COYPU Speed wählen Sie **Level 3 — Lines + Spirals + Arcs** und klicken auf **Select This**. Mit **← Back to Configure** ändern Sie die Werte und rechnen neu.`,
        },
        actions: [],
      },
      {
        id: 'feeder-refine',
        title: { cs: 'Zkontrolujte a upravte osu (krok 5)', en: 'Check and refine the alignment (Step 5)', de: 'Achse prüfen und verfeinern (Schritt 5)' },
        body: {
          cs: `**Step 5 — Refine & Consolidate** (Úpravy a slučování) vypíše všechny prvky v tabulce pod mapou a odchylky ve stavovém řádku (Δmean, RMSE, Δmax, C1). Při prvním průchodu můžete osu ponechat, jak je. Chcete-li ji vylepšit:

- zadejte novou hodnotu do **Radius [m]** u oblouku nebo do **Spiral L [m]** u přechodnice;
- nadbytečný oblouk odstraňte tlačítkem **Omit PI**;
- klikněte v panelu nástrojů na **Edit mode**, odemkněte vrchol a přetáhněte ho v mapě;
- rozbalte **Consolidate curve runs**, klikněte na **🔍 Scan** a pak na **✅ Apply selected** — sloučí po sobě jdoucí oblouky téhož směru.

Úpravy, které by porušily tečnový polygon nebo spojitost C1, se odmítnou; **Undo** (Ctrl+Z) vrátí každou úpravu. Nakonec klikněte na **Accept →** (Přijmout).`,
          en: `**Step 5 — Refine & Consolidate** lists every element in the table under the map and shows the deviation figures in the status bar (Δmean, RMSE, Δmax, C1). For a first run you can keep the alignment as it is. To improve it:

- type a new value into **Radius [m]** of an Arc row or **Spiral L [m]** of a spiral row;
- remove a superfluous curve with **Omit PI**;
- click **Edit mode** in the toolbar, unlock a PI and drag it on the map;
- open **Consolidate curve runs**, click **🔍 Scan**, then **✅ Apply selected** to merge successive curves turning the same way.

Edits that would break the tangent polygon or C1 continuity are refused; **Undo** (Ctrl+Z) reverses any edit. Finally click **Accept →**.`,
          de: `**Step 5 — Refine & Consolidate** (Verfeinern und Zusammenfassen) listet alle Elemente in der Tabelle unter der Karte und zeigt die Abweichungen in der Statusleiste (Δmean, RMSE, Δmax, C1). Beim ersten Durchgang können Sie die Achse so lassen. Zum Verbessern:

- tragen Sie in **Radius [m]** eines Bogens oder **Spiral L [m]** eines Übergangsbogens einen neuen Wert ein;
- entfernen Sie einen überflüssigen Bogen mit **Omit PI**;
- klicken Sie in der Werkzeugleiste auf **Edit mode**, entsperren Sie einen Tangentenschnittpunkt und ziehen Sie ihn in der Karte;
- öffnen Sie **Consolidate curve runs**, klicken Sie auf **🔍 Scan** und dann auf **✅ Apply selected**, um aufeinanderfolgende gleichsinnige Bögen zusammenzufassen.

Änderungen, die das Tangentenpolygon oder die C1-Stetigkeit verletzen würden, werden abgelehnt; **Undo** (Strg+Z) nimmt jede Änderung zurück. Klicken Sie zuletzt auf **Accept →**.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '06-refine-and-consolidate.md',
              label: { cs: 'Úpravy a slučování (krok 5)', en: 'Refine & Consolidate (step 5)', de: 'Refine & Consolidate (Schritt 5)' },
            },
          },
        ],
      },
      {
        id: 'feeder-stations',
        title: { cs: 'Doplňte stanice a zastavovací vzory (krok 6)', en: 'Add the stations and stopping patterns (Step 6)', de: 'Bahnhöfe und Haltemuster ergänzen (Schritt 6)' },
        body: {
          cs: `V kroku **Step 6 — Stations** (Stanice):

1. Klikněte na **⚡ Auto-detect**. Stanice, zastávky a místa zastavení z OpenStreetMap do 100 m od osy se objeví v tabulce pod mapou.
2. Klikněte na **🏛 Municipality & population** (Obec a počet obyvatel) — podle počtu obyvatel se určí zastavení spěšných vlaků.
3. Zkontrolujte zastavovací vzory ve sloupcích **Os**, **Sp** a **Ex**: Os staví všude, Sp v koncových zastávkách a v obcích nad **Sp threshold:** (výchozí 2 000 obyvatel), Ex v koncových zastávkách. Vlastní zaškrtnutí Sp nebo Ex je ruční přepis pravidla.
4. Chybějící zastávky doplňte tlačítkem **📍 Place on map** nebo **＋ Add row**.
5. Klikněte na **Next →** (Další).

Při exportu se seznam uloží vedle souboru LandXML jako CSV zastávek pro COYPU Speed.`,
          en: `In **Step 6 — Stations**:

1. Click **⚡ Auto-detect**. OpenStreetMap stations, halts and stop positions within 100 m of the alignment appear in the table under the map.
2. Click **🏛 Municipality & population** — the number of inhabitants decides where semi-fast trains stop.
3. Check the stopping patterns in the **Os**, **Sp** and **Ex** columns: Os stops everywhere, Sp at the end stops and in municipalities above the **Sp threshold:** (default 2,000 inhabitants), Ex at the end stops. A tick you set yourself in Sp or Ex is a manual override.
4. Add missing stops with **📍 Place on map** or **＋ Add row**.
5. Click **Next →**.

The export writes the list next to the LandXML as COYPU Speed's stops CSV.`,
          de: `In **Step 6 — Stations** (Bahnhöfe):

1. Klicken Sie auf **⚡ Auto-detect**. Bahnhöfe, Haltepunkte und Haltepositionen aus OpenStreetMap bis 100 m von der Achse erscheinen in der Tabelle unter der Karte.
2. Klicken Sie auf **🏛 Municipality & population** (Gemeinde und Einwohner) — die Einwohnerzahl entscheidet, wo Eilzüge halten.
3. Prüfen Sie die Haltemuster in den Spalten **Os**, **Sp** und **Ex**: Os hält überall, Sp an den Endhalten und in Gemeinden über **Sp threshold:** (Standard 2 000 Einwohner), Ex an den Endhalten. Ein selbst gesetztes Häkchen bei Sp oder Ex ist eine manuelle Übersteuerung.
4. Fehlende Halte ergänzen Sie mit **📍 Place on map** oder **＋ Add row**.
5. Klicken Sie auf **Next →**.

Der Export schreibt die Liste als Halte-CSV für COYPU Speed neben die LandXML.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '07-stations-and-cross-section.md',
              label: { cs: 'Stanice a příčné řezy', en: 'Stations and cross-section analysis', de: 'Bahnhöfe und Querprofilanalyse' },
            },
          },
        ],
      },
      {
        id: 'feeder-vertical-profile',
        title: { cs: 'Navrhněte niveletu (kroky 7 a 8)', en: 'Build the vertical profile (Steps 7 and 8)', de: 'Den Längsschnitt erzeugen (Schritte 7 und 8)' },
        body: {
          cs: `**Step 7 — Cross-Section** (Příčné řezy) je volitelný: **Run Analysis** ukáže, kde by byly vysoké náspy nebo hluboké zářezy, **Skip →** krok přeskočí.

V kroku **Step 8 — Vertical Profile** (Niveleta):

1. Ponechte **Elevation source:** na **ČÚZK DMR 5G (CZ, ~0.2 m accuracy)** a nastavte **Sample interval:**.
2. Klikněte na **Sample terrain** a počkejte na *Sampled … points*. Pod mapou se objeví graf podélného profilu.
3. Nastavte **Max gradient:** (výchozí 15,0 ‰) — pevná mez; kde je terén strmější, niveleta ho opustí v zářezu nebo násypu.
4. Pro tunely a mosty přidejte úsek v **Direct connections (tunnels / bridges)** tlačítkem **＋ Add range**.
5. Klikněte na **Apply / Confirm Profile →**.`,
          en: `**Step 7 — Cross-Section** is optional: **Run Analysis** shows where high embankments or deep cuttings would be needed, **Skip →** goes on without it.

In **Step 8 — Vertical Profile**:

1. Keep **Elevation source:** at **ČÚZK DMR 5G (CZ, ~0.2 m accuracy)** and set the **Sample interval:**.
2. Click **Sample terrain** and wait for *Sampled … points*. The profile chart appears under the map.
3. Set **Max gradient:** (default 15.0 ‰) — a hard limit; where the terrain is steeper, the design line leaves it in cut or fill.
4. For tunnels and viaducts, add a range under **Direct connections (tunnels / bridges)** with **＋ Add range**.
5. Click **Apply / Confirm Profile →**.`,
          de: `**Step 7 — Cross-Section** (Querprofile) ist optional: **Run Analysis** zeigt, wo hohe Dämme oder tiefe Einschnitte nötig wären, **Skip →** überspringt den Schritt.

In **Step 8 — Vertical Profile** (Längsschnitt):

1. Behalten Sie **Elevation source:** auf **ČÚZK DMR 5G (CZ, ~0.2 m accuracy)** und setzen Sie **Sample interval:**.
2. Klicken Sie auf **Sample terrain** und warten Sie auf *Sampled … points*. Unter der Karte erscheint das Längsschnitt-Diagramm.
3. Setzen Sie **Max gradient:** (Standard 15,0 ‰) — eine harte Grenze; wo das Gelände steiler ist, verlässt die Gradiente es im Einschnitt oder Damm.
4. Für Tunnel und Brücken fügen Sie unter **Direct connections (tunnels / bridges)** mit **＋ Add range** einen Bereich hinzu.
5. Klicken Sie auf **Apply / Confirm Profile →**.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '08-vertical-profile.md',
              label: { cs: 'Niveleta (krok 8)', en: 'Vertical profile (step 8)', de: 'Längsschnitt (Schritt 8)' },
            },
          },
        ],
      },
      {
        id: 'feeder-export',
        title: { cs: 'Exportujte LandXML do pracovní složky (krok 9)', en: 'Export the LandXML into the workspace (Step 9)', de: 'LandXML in den Arbeitsordner exportieren (Schritt 9)' },
        body: {
          cs: `V kroku **Step 9 — Export**:

1. V poli **Preset:** zvolte **S-JTSK / Krovak East North (EPSG:5514)** — COYPU Speed čte LandXML ve výchozím stavu v EPSG:5514. Volbu **Force all coordinates positive** nechte nezaškrtnutou.
2. Klikněte na **Browse…** (Procházet), otevřete složku \`Feeder\` v pracovní složce, zadejte název souboru a potvrďte uložení.
3. Volitelně soubor zkontrolujte tlačítkem **👁 Preview LandXML**.
4. Klikněte na **▶ Start Export** a počkejte na **Export complete!**.

Složka teď obsahuje soubor LandXML 1.2 a, pokud existují stanice, i stejnojmenné CSV. Převýšení se zapíše jako nulové zástupné hodnoty; navrhne ho až COYPU Speed. Nakonec uložte relaci přes **File › Save project** (Ctrl+S) jako \`.coypuf\` do stejné složky.`,
          en: `In **Step 9 — Export**:

1. Under **Preset:** choose **S-JTSK / Krovak East North (EPSG:5514)** — COYPU Speed reads LandXML in EPSG:5514 by default. Leave **Force all coordinates positive** unticked.
2. Click **Browse…**, open the \`Feeder\` folder of your workspace, type a file name and save.
3. Optionally check the file with **👁 Preview LandXML**.
4. Click **▶ Start Export** and wait for **Export complete!**.

The folder now holds the LandXML 1.2 file and, when there are stations, a CSV of the same name. Cant is written as 0 mm placeholders; COYPU Speed designs it. Finally save the session with **File › Save project** (Ctrl+S) as a \`.coypuf\` in the same folder.`,
          de: `In **Step 9 — Export**:

1. Wählen Sie unter **Preset:** **S-JTSK / Krovak East North (EPSG:5514)** — COYPU Speed liest LandXML standardmäßig in EPSG:5514. Lassen Sie **Force all coordinates positive** deaktiviert.
2. Klicken Sie auf **Browse…**, öffnen Sie den Ordner \`Feeder\` im Arbeitsordner, geben Sie einen Dateinamen ein und speichern Sie.
3. Optional prüfen Sie die Datei mit **👁 Preview LandXML**.
4. Klicken Sie auf **▶ Start Export** und warten Sie auf **Export complete!**.

Der Ordner enthält nun die LandXML-1.2-Datei und, wenn es Halte gibt, eine gleichnamige CSV. Die Überhöhung wird mit 0 mm als Platzhalter geschrieben; COYPU Speed entwirft sie. Speichern Sie zuletzt die Sitzung mit **File › Save project** (Strg+S) als \`.coypuf\` im selben Ordner.`,
        },
        actions: [
          { kind: 'folder', folder: 'Feeder' },
          {
            kind: 'manual',
            ref: {
              tool: 'feeder',
              file: '09-export.md',
              label: { cs: 'Export (krok 9)', en: 'Export (step 9)', de: 'Export (Schritt 9)' },
            },
          },
        ],
      },
      {
        id: 'files-preview-landxml',
        title: { cs: 'Zkontrolujte LandXML na kartě Soubory', en: 'Check the LandXML in the Files tab', de: 'LandXML im Bereich Dateien prüfen' },
        body: {
          cs: `Vraťte se do launcheru a otevřete **Soubory**. Export najdete v seznamu **Soubory v pracovní složce** (pokud tam ještě není, klikněte na **Načíst znovu**). Vyberte soubor \`.xml\`. Náhled ukáže:

- **Situace** osy obarvená podle druhu prvků a **Podélný profil (polygon lomových bodů nivelety)**;
- **Délka**, **Počáteční staničení**, **Nejmenší poloměr** a **Prvky** (počty přímých, přechodnic a oblouků);
- **Souřadnicový systém** a program v řádku **Vytvořil**.

Ověřte, že souřadnicový systém je EPSG:5514 a že soubor obsahuje podélný profil. CSV zastávek se otevře jako tabulka, projekt \`.coypuf\` s referenční linií z OSM a tečnovým polygonem.`,
          en: `Back in the launcher, open **Files**. Your export is listed under **Workspace files** (click **Load again** if it is not there yet). Select the \`.xml\` file. The preview shows:

- the **Plan view** of the alignment, coloured by element type, and the **Vertical profile (PVI polygon)**;
- **Length**, **Start chainage**, **Smallest radius** and **Elements** (the numbers of straights, transitions and curves);
- the **Coordinate system** and the program it was **Written by**.

Check that the coordinate system is EPSG:5514 and that the profile is there. The stops CSV opens as a table, the \`.coypuf\` project with its OSM reference line and tangent polygon.`,
          de: `Wechseln Sie zurück in den Launcher und öffnen Sie **Dateien**. Ihr Export steht unter **Dateien im Arbeitsordner** (fehlt er noch, klicken Sie auf **Neu einlesen**). Wählen Sie die \`.xml\`-Datei. Die Vorschau zeigt:

- den **Lageplan** der Achse, nach Elementtyp eingefärbt, und den **Längsschnitt (Polygon der Neigungswechsel)**;
- **Länge**, **Anfang der Kilometrierung**, **Kleinster Radius** und **Elemente** (Anzahl der Geraden, Übergangsbögen und Kreisbögen);
- das **Koordinatensystem** und das Programm unter **Erstellt mit**.

Prüfen Sie, dass das Koordinatensystem EPSG:5514 ist und der Längsschnitt vorhanden ist. Die Halte-CSV öffnet sich als Tabelle, das \`.coypuf\`-Projekt mit OSM-Referenzlinie und Tangentenpolygon.`,
        },
        actions: [
          { kind: 'files' },
          { kind: 'folder', folder: 'Feeder' },
        ],
      },
      {
        id: 'coypu-load',
        title: { cs: 'Otevřete LandXML v COYPU Speed', en: 'Open the LandXML in COYPU Speed', de: 'LandXML in COYPU Speed öffnen' },
        body: {
          cs: `Spusťte COYPU Speed; jeho okno se zatím může jmenovat jen COYPU. Rozhraní je česky, anglicky a německy (karta **Nastavení** › skupina **Jazyk**).

1. Zkontrolujte souřadnicový systém: karta **Nastavení** › **Konfigurace** › **Mapa** › **Souřadnicový systém LandXML na vstupu** musí být \`EPSG:5514\` (výchozí). COYPU Speed ho ze souboru nečte.
2. Na kartě **Projekt** klikněte ve skupině **Otevřít** na **LandXML** (popisek *Otevřít a zpracovat LandXML*, Ctrl+L).
3. Vyberte soubor \`.xml\` ze složky \`Feeder\` v pracovní složce a otevřete ho. Obsahuje-li soubor více os, zvolte jednu v dialogu **Výběr osy**.

Osa se zobrazí v mapě a v grafech a krok **1. Načíst LandXML** v panelu **Postup práce** zezelená.`,
          en: `Start COYPU Speed; its window may still be called just COYPU. Its interface is available in English, Czech and German (**Settings** tab › **Language** group).

1. Check the coordinate system: **Settings** tab › **Configuration** › **Map** › **Input EPSG coordinate system of LandXML** must be \`EPSG:5514\` (the default). COYPU Speed does not take it from the file.
2. On the **Project** tab, click **LandXML** in the **Open** group (tooltip *Open and Parse LandXML*, Ctrl+L).
3. Choose the \`.xml\` file from the workspace \`Feeder\` folder and open it. If the file holds several alignments, pick one in the **Select Alignment** dialog.

The alignment appears on the map and in the plots, and step **1. Load LandXML** in the **Workflow** panel turns green.`,
          de: `Starten Sie COYPU Speed; sein Fenster heißt möglicherweise noch einfach COYPU. Die Oberfläche gibt es auf Deutsch, Englisch und Tschechisch (Reiter **Einstellungen** › Gruppe **Sprache**).

1. Prüfen Sie das Koordinatensystem: Reiter **Einstellungen** › **Konfiguration** › **Karte** › **Eingabe-EPSG-Koordinatensystem von LandXML** muss \`EPSG:5514\` sein (Standard). COYPU Speed liest es nicht aus der Datei.
2. Klicken Sie im Reiter **Projekt** in der Gruppe **Öffnen** auf **LandXML** (Tooltip *LandXML öffnen und verarbeiten*, Strg+L).
3. Wählen Sie die \`.xml\`-Datei aus dem Ordner \`Feeder\` des Arbeitsordners und öffnen Sie sie. Enthält die Datei mehrere Achsen, wählen Sie eine im Dialog **Achse auswählen**.

Die Achse erscheint in Karte und Diagrammen, und Schritt **1. LandXML laden** im Fenster **Arbeitsablauf** wird grün.`,
        },
        actions: [
          { kind: 'launch', tool: 'coypu' },
          {
            kind: 'manual',
            ref: {
              tool: 'coypu',
              file: '03-loading-and-map.md',
              label: { cs: 'Hlavní okno, načítání dat a mapa', en: 'Main window, loading data and the map', de: 'Hauptfenster, Daten laden und Karte' },
            },
          },
        ],
      },
      {
        id: 'coypu-cant',
        title: { cs: 'Navrhněte převýšení a rychlosti', en: 'Design cant and speeds', de: 'Überhöhung und Geschwindigkeiten entwerfen' },
        body: {
          cs: `LandXML z Feederu nese převýšení jen jako nulové zástupné hodnoty, takže ho teď navrhne COYPU Speed.

1. Volitelně si na kartě **Geometrie** ve skupině **Konfigurace** prohlédněte zásady návrhu: **Mezní hodnoty** a **Přístup**.
2. Ve skupině **Výpočet** klikněte na **Návrh** (Ctrl+G; celý název *Vypočítat D, I a odpovídající rychlosti*).

COYPU Speed navrhne převýšení D a nedostatek převýšení I v každém oblouku a vypočte dovolené rychlosti rychlostních profilů V100, V130, V150 a VK (vozidla s naklápěcí skříní). Stavový řádek ukáže *Geometrie spočtena* a panel **GPK a rychlostní profil** zobrazí převýšení, nedostatek převýšení a rychlosti podél staničení.`,
          en: `The LandXML from Feeder carries cant only as 0 mm placeholders, so COYPU Speed designs it now.

1. Optionally review the design rules on the **Geometry** tab, **Configuration** group: **Norm limits** and **Approach**.
2. Click **Design** in the **Calculate** group (Ctrl+G; full name *Calculate D, I and respective speeds*).

COYPU Speed designs the cant D and the cant deficiency I of every curve and computes the permitted speeds of the speed profiles V100, V130, V150 and VK (tilting trains). The status bar reports *Geometry calculated*, and the **Track geometry and speed profile** panel shows cant, cant deficiency and the speeds along the chainage.`,
          de: `Die LandXML aus dem Feeder enthält die Überhöhung nur als 0-mm-Platzhalter; COYPU Speed entwirft sie jetzt.

1. Prüfen Sie bei Bedarf im Reiter **Geometrie**, Gruppe **Konfiguration**, die Entwurfsregeln: **Grenzwerte** und **Ansatz**.
2. Klicken Sie in der Gruppe **Berechnung** auf **Entwurf** (Strg+G; voller Name *Berechnen u, u_f und Geschwindigkeiten*).

COYPU Speed entwirft in jedem Bogen die Überhöhung und den Überhöhungsfehlbetrag und berechnet die zulässigen Geschwindigkeiten der Profile V100, V130, V150 und VK (Neigetechnik). Die Statusleiste meldet *Geometrie berechnet*, und das Fenster **Gleisgeometrie und Geschwindigkeitsprofil** zeigt Überhöhung, Fehlbetrag und Geschwindigkeiten entlang der Stationierung.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'coypu',
              file: '04-cant-design.md',
              label: { cs: 'Návrh převýšení a rychlostní profily', en: 'Cant design and speed profiles', de: 'Überhöhungsentwurf und Geschwindigkeitsprofile' },
            },
          },
        ],
      },
      {
        id: 'coypu-vehicles-stops',
        title: { cs: 'Nastavte vlaky a zastávky', en: 'Set up the trains and the stops', de: 'Züge und Halte festlegen' },
        body: {
          cs: `Na kartě **Simulace**, ve skupině **Konfigurace**:

1. Klikněte na **Vozidla**. V dialogu **Nastavení parametrů vozidla** klikněte na **Načíst základní trojici** a potvrďte **Yes** (Ano) — nastaví DMU BR 650 (CD 840), Generic BEMU a Expres (230 km/h). Právě tato vozidla COYPU Karto řadí do svých tříd RS1, BEMU a Expres 230, takže jedna volba platí pro všechny tratě. Klikněte na **OK**.
2. Klikněte na **Zastávky**. V dialogu **Nastavení zastávek** klikněte na **Načíst z CSV** a vyberte CSV, které Feeder uložil vedle LandXML. Zkontrolujte zaškrtnutí ve sloupcích **Os**, **Sp** a **Ex**, zvolte **Aktivní zastavovací vzor:** a klikněte na **OK**.

Každý vzor potřebuje alespoň dvě zastávky.`,
          en: `On the **Simulation** tab, **Configuration** group:

1. Click **Vehicles**. In the **Vehicle Settings** dialog, click **Load baseline trio** and confirm with **Yes** — it sets DMU BR 650 (CD 840), Generic BEMU and Expres (230 km/h). COYPU Karto groups exactly these vehicles into its classes RS1, BEMU and Expres 230, so one choice there applies to all lines. Click **OK**.
2. Click **Stops**. In the **Stops Settings** dialog, click **Import from CSV** and choose the CSV that Feeder wrote next to the LandXML. Check the ticks in the **Os**, **Sp** and **Ex** columns, choose the **Active stopping pattern:** and click **OK**.

Every pattern needs at least two stops.`,
          de: `Im Reiter **Simulation**, Gruppe **Konfiguration**:

1. Klicken Sie auf **Fahrzeuge**. Klicken Sie im Dialog **Fahrzeug-Einstellungen** auf **Basis-Trio laden** und bestätigen Sie mit **Yes** (Ja) — das setzt DMU BR 650 (CD 840), Generic BEMU und Expres (230 km/h). Genau diese Fahrzeuge ordnet COYPU Karto seinen Klassen RS1, BEMU und Expres 230 zu, sodass dort eine Auswahl für alle Strecken gilt. Klicken Sie auf **OK**.
2. Klicken Sie auf **Halte**. Klicken Sie im Dialog **Halteeinstellungen** auf **CSV-Datei importieren** und wählen Sie die CSV, die der Feeder neben die LandXML geschrieben hat. Prüfen Sie die Häkchen in den Spalten **Os**, **Sp** und **Ex**, wählen Sie **Aktives Haltemuster:** und klicken Sie auf **OK**.

Jedes Muster braucht mindestens zwei Halte.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'coypu',
              file: '06-vehicles-and-stops.md',
              label: { cs: 'Vozidla, zastávky a jízdní řádové rezervy', en: 'Vehicles, stops and timetable margins', de: 'Fahrzeuge, Halte und Fahrplanzuschläge' },
            },
          },
        ],
      },
      {
        id: 'coypu-simulate',
        title: { cs: 'Nasimulujte jízdy a matici scénářů', en: 'Simulate the runs and the scenario matrix', de: 'Fahrten und Szenariomatrix simulieren' },
        body: {
          cs: `Stále na kartě **Simulace**:

1. Zvolte **Zastavovací vzor** a **Rychlostní profil** a ve skupině **Výpočet** klikněte na **Spustit simulaci** (Ctrl+R). Když stavový řádek ukáže *Simulace dokončena*, panel **Statistika trati** zobrazí **Celkový čas jízdy** každého vozidla.
2. Klikněte na **Matice scénářů**. Zaškrtněte **Rychlostní profily (stupně GPK)**, **Vozidla** a **Zastavovací vzory**, které chcete mít v mapě, a klikněte na **OK**. Profily, pro které není schváleno žádné vozidlo, zaškrtnout nelze.

COYPU Karto kreslí mapu z matice scénářů — bez ní má trať v Karto stav *bez jízdních dob*.`,
          en: `Still on the **Simulation** tab:

1. Choose the **Stopping pattern** and the **Speed profile**, then click **Run simulation** in the **Calculate** group (Ctrl+R). When the status bar says *Simulation finished*, the **Track Statistics** panel shows the **Total running time** of each vehicle.
2. Click **Scenario matrix**. Tick the **Speed profiles (GPK tiers)**, **Vehicles** and **Stopping patterns** you want on the map and click **OK**. Profiles for which no vehicle is certified cannot be ticked.

COYPU Karto draws its map from the scenario matrix — without it, Karto lists the line with the status *no running times*.`,
          de: `Weiter im Reiter **Simulation**:

1. Wählen Sie **Haltemuster** und **Geschwindigkeitsprofil** und klicken Sie in der Gruppe **Berechnung** auf **Simulation starten** (Strg+R). Meldet die Statusleiste *Simulation beendet*, zeigt das Fenster **Streckenstatistik** die **Gesamtfahrzeit** jedes Fahrzeugs.
2. Klicken Sie auf **Szenariomatrix**. Kreuzen Sie unter **Geschwindigkeitsprofile (GPK-Stufen)**, **Fahrzeuge** und **Haltemuster** an, was auf der Karte erscheinen soll, und klicken Sie auf **OK**. Profile ohne zugelassenes Fahrzeug lassen sich nicht ankreuzen.

COYPU Karto zeichnet seine Karte aus der Szenariomatrix — ohne sie führt Karto die Strecke mit dem Status *no running times*.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'coypu',
              file: '07-simulation.md',
              label: { cs: 'Simulace jízdy, grafy a jízdní doby', en: 'Run simulation, plots and running times', de: 'Fahrsimulation, Diagramme und Fahrzeiten' },
            },
          },
        ],
      },
      {
        id: 'coypu-save',
        title: { cs: 'Doplňte údaje o trati a uložte .coypu', en: 'Fill in the line and save the .coypu', de: 'Streckendaten eintragen und .coypu speichern' },
        body: {
          cs: `Karto přebírá číslo, název a kategorii trati z vlastností projektu.

1. Na kartě **Projekt** klikněte na **Vlastnosti** (Ctrl+I). Vyplňte **Název projektu:**, **Číslo trati:**, **Název trati:** a **Kategorie trati:** (například **Regionální**, **Celostátní** nebo **TEN-T**) a klikněte na **OK**.
2. Klikněte na **Uložit** (Ctrl+S). V dialogu **Uložit projekt jako...** otevřete složku \`COYPU\` v pracovní složce, ponechte nebo změňte navržený název a soubor uložte. Stavový řádek ukáže *Projekt uložen*.

Každé uložení zapíše do souboru \`.coypu\` i data pro Karto; samostatný příkaz k tomu není. Hlásí-li stavový řádek, že datovou sadu pro Karto se nepodařilo sestavit, projekt se uložil bez ní.`,
          en: `Karto takes the line number, name and category from the project properties.

1. On the **Project** tab, click **Properties** (Ctrl+I). Fill in **Project title:**, **Line number:**, **Line name:** and **Line category:** (for example **Regional**, **National** or **TEN-T**) and click **OK**.
2. Click **Save** (Ctrl+S). In the **Save Project As...** dialog, open the workspace \`COYPU\` folder, keep or change the suggested name and save. The status bar says *Project saved*.

Every save also writes the Karto dataset into the \`.coypu\` file; there is no separate command. If the status bar says the Karto dataset could not be built, the project was saved without it.`,
          de: `Karto übernimmt Streckennummer, -name und -kategorie aus den Projekteigenschaften.

1. Klicken Sie im Reiter **Projekt** auf **Eigenschaften** (Strg+I). Füllen Sie **Projekttitel:**, **Streckennummer:**, **Streckenname:** und **Streckenkategorie:** aus (zum Beispiel **Regional**, **National** oder **TEN-T**) und klicken Sie auf **OK**.
2. Klicken Sie auf **Speichern** (Strg+S). Öffnen Sie im Dialog **Projekt speichern unter...** den Ordner \`COYPU\` des Arbeitsordners, übernehmen oder ändern Sie den vorgeschlagenen Namen und speichern Sie. Die Statusleiste meldet *Projekt gespeichert*.

Jedes Speichern schreibt auch den Karto-Datensatz in die \`.coypu\`-Datei; einen eigenen Befehl gibt es nicht. Meldet die Statusleiste, dass der Karto-Datensatz nicht erstellt werden konnte, wurde das Projekt ohne ihn gespeichert.`,
        },
        actions: [
          { kind: 'folder', folder: 'COYPU' },
          {
            kind: 'manual',
            ref: {
              tool: 'coypu',
              file: '09-projects-and-exports.md',
              label: { cs: 'Projekty, exporty a nastavení', en: 'Projects, exports and settings', de: 'Projekte, Exporte und Einstellungen' },
            },
          },
        ],
      },
      {
        id: 'files-add-to-karto',
        title: { cs: 'Zkontrolujte .coypu a přidejte ho do Karto', en: 'Check the .coypu and add it to Karto', de: '.coypu prüfen und zu Karto hinzufügen' },
        body: {
          cs: `V launcheru otevřete **Soubory** a vyberte nový soubor \`.coypu\` ze složky \`COYPU\`. Náhled ukáže **Trať**, **Kategorie**, **Zastávky** na schematické mapě a kdy byl soubor **Uloženo**.

Hledejte řádek **Obsahuje data pro COYPU Karto**. Pokud náhled hlásí, že data pro Karto chybí, otevřete projekt v COYPU Speed, proveďte výpočet a uložte ho znovu.

Klikněte na **Přidat do COYPU Karto**. Launcher zkopíruje soubor do složky \`Karto/Data/CZ\` a oznámí, kam ho uložil. Originál ve složce \`COYPU\` zůstane beze změny. Karto čte jen soubory \`.coypu\` a nikdy je nemění; po další úpravě v COYPU Speed soubor přidejte znovu.`,
          en: `In the launcher, open **Files** and select the new \`.coypu\` file from the \`COYPU\` folder. The preview shows the **Line**, its **Category**, the **Stops** on a schematic map and when the file was **Saved**.

Look for the line **Contains the COYPU Karto dataset**. If the preview says there is no Karto dataset, open the project in COYPU Speed, run the calculation and save it again.

Click **Add to COYPU Karto**. The launcher copies the file into \`Karto/Data/CZ\` and tells you where. The original in \`COYPU\` stays as it is. Karto reads only \`.coypu\` files and never changes them; after a further change in COYPU Speed, add the file again.`,
          de: `Öffnen Sie im Launcher **Dateien** und wählen Sie die neue \`.coypu\`-Datei aus dem Ordner \`COYPU\`. Die Vorschau zeigt **Strecke**, **Kategorie**, die **Halte** auf einer schematischen Karte und wann die Datei **Gespeichert** wurde.

Achten Sie auf die Zeile **Enthält den Datensatz für COYPU Karto**. Meldet die Vorschau, dass der Karto-Datensatz fehlt, öffnen Sie das Projekt in COYPU Speed, rechnen Sie und speichern Sie erneut.

Klicken Sie auf **Zu COYPU Karto hinzufügen**. Der Launcher kopiert die Datei nach \`Karto/Data/CZ\` und nennt den Zielort. Das Original in \`COYPU\` bleibt unverändert. Karto liest nur \`.coypu\`-Dateien und ändert sie nie; nach einer weiteren Änderung in COYPU Speed fügen Sie die Datei erneut hinzu.`,
        },
        actions: [
          { kind: 'files' },
          { kind: 'folder', folder: 'Karto/Data/CZ' },
        ],
      },
      {
        id: 'karto-explore',
        title: { cs: 'Spusťte COYPU Karto a najděte trať', en: 'Start COYPU Karto and find the line', de: 'COYPU Karto starten und die Strecke finden' },
        body: {
          cs: `Spusťte COYPU Karto. Běží v okně konzole (jeho zavřením Karto ukončíte) a své studio otevře v okně Edge nebo Chrome. Launcher mu nastaví složku \`Karto/Data/CZ\`; soubory přidané za běhu načte samo. Jazyk přepnete v záhlaví (**Čeština** / **English**).

1. Do pole **Hledat trať, stanici nebo obec…** napište číslo trati nebo stanici a vyberte výsledek.
2. V bočním panelu v části **Scénář** ponechte **Zdroj jízdních dob** na **Matice scénářů**; zvolte vozidlo, **Zastavování**, **Rychlostní profil**, **Jízdní doba** (**Jízdní řád (T_sch)** nebo **Teoretická (T_raw-th)**) a **Směr**.
3. Najeďte myší na úsek a uvidíte jeho jízdní dobu. Karta **Tratě** ukazuje stav každého souboru (**v pořádku**).`,
          en: `Start COYPU Karto. It runs in a console window (closing it stops Karto) and opens its studio in an Edge or Chrome window. The launcher points it at \`Karto/Data/CZ\`; files added while it runs are read automatically. The studio starts in Czech: choose **English** in the header.

1. Type a line number or a station into **Search line, station or municipality…** and pick a result.
2. In the side panel under **Scenario**, keep **Travel time source** on **Scenario matrix**; choose a vehicle, the **Stopping pattern**, the **Speed profile**, the **Travel time** (**Timetable (T_sch)** or **Theoretical (T_raw-th)**) and the **Direction**.
3. Point at a section to see its running time. The **Lines** tab shows the status of every file (**ok**).`,
          de: `Starten Sie COYPU Karto. Es läuft in einem Konsolenfenster (Schließen beendet Karto) und öffnet sein Studio in einem Edge- oder Chrome-Fenster. Der Launcher stellt \`Karto/Data/CZ\` als Datenordner ein; während des Betriebs hinzugefügte Dateien liest Karto selbst ein. Das Studio startet tschechisch; wählen Sie im Kopfbereich **English**.

1. Geben Sie in **Search line, station or municipality…** eine Streckennummer oder einen Bahnhof ein und wählen Sie ein Ergebnis.
2. Lassen Sie im Seitenbereich unter **Scenario** die **Travel time source** auf **Scenario matrix**; wählen Sie Fahrzeug, **Stopping pattern**, **Speed profile**, **Travel time** (**Timetable (T_sch)** oder **Theoretical (T_raw-th)**) und **Direction**.
3. Zeigen Sie auf einen Abschnitt, um seine Fahrzeit zu sehen. Der Reiter **Lines** zeigt den Status jeder Datei (**ok**).`,
        },
        actions: [
          { kind: 'launch', tool: 'karto' },
          {
            kind: 'manual',
            ref: {
              tool: 'karto',
              file: '04-interactive-map.md',
              label: { cs: 'Interaktivní mapa', en: 'The interactive map', de: 'Die interaktive Karte' },
            },
          },
          {
            kind: 'manual',
            ref: {
              tool: 'karto',
              file: '05-scenarios-and-categories.md',
              label: { cs: 'Scénáře, kategorie tratí a styl mapy', en: 'Scenarios, line categories and map style', de: 'Szenarien, Streckenkategorien und Kartenstil' },
            },
          },
        ],
      },
      {
        id: 'karto-export',
        title: { cs: 'Exportujte mapu do PDF, PNG nebo HTML', en: 'Export the map as PDF, PNG or HTML', de: 'Karte als PDF, PNG oder HTML exportieren' },
        body: {
          cs: `Exporty se řídí scénářem a vrstvami zvolenými v bočním panelu.

- **PDF nebo PNG:** otevřete kartu **Tisk a export**, zvolte **Papír** a **Orientace**, případně vyplňte **Nadpis** a **Autor**; tlačítkem **Převzít výřez z mapy** vytisknete výřez z karty **Mapa** místo celé sítě. Klikněte na **Exportovat PDF** nebo **Exportovat PNG** a počkejte, až se **Exportuji…** změní na **Uloženo:** s cestou k souboru.
- **HTML pro web:** na kartě **HTML pro web** klikněte na **Vygenerovat HTML** a pak na **Zkopírovat kód pro Elementor**; samostatnou mapu vložíte do stránky WordPressu.

Karto spuštěné z launcheru ukládá všechny exporty do složky \`Karto/Exports\` v pracovní složce. PDF a PNG vyžadují Edge, Chrome nebo Chromium.`,
          en: `The exports follow the scenario and the layers chosen in the side panel.

- **PDF or PNG:** open the **Print and export** tab, choose **Paper** and **Orientation**, optionally fill in **Title** and **Author**; **Use the map view extent** prints the area shown on the **Map** tab instead of the whole network. Click **Export PDF** or **Export PNG** and wait until **Exporting…** changes to **Saved:** with the path.
- **HTML for a website:** on the **HTML for web** tab, click **Generate HTML**, then **Copy code for Elementor** to paste the self-contained map into a WordPress page.

Started from the launcher, Karto writes all exports into the workspace \`Karto/Exports\` folder. PDF and PNG need Edge, Chrome or Chromium.`,
          de: `Die Exporte folgen dem Szenario und den Ebenen im Seitenbereich.

- **PDF oder PNG:** Öffnen Sie den Reiter **Print and export**, wählen Sie **Paper** und **Orientation** und füllen Sie bei Bedarf **Title** und **Author** aus; **Use the map view extent** druckt den Ausschnitt des Reiters **Map** statt des ganzen Netzes. Klicken Sie auf **Export PDF** oder **Export PNG** und warten Sie, bis aus **Exporting…** die Meldung **Saved:** mit dem Pfad wird.
- **HTML für Webseiten:** Klicken Sie im Reiter **HTML for web** auf **Generate HTML** und dann auf **Copy code for Elementor**, um die eigenständige Karte in eine WordPress-Seite einzufügen.

Vom Launcher gestartet, speichert Karto alle Exporte im Ordner \`Karto/Exports\` des Arbeitsordners. PDF und PNG brauchen Edge, Chrome oder Chromium.`,
        },
        actions: [
          { kind: 'folder', folder: 'Karto/Exports' },
          {
            kind: 'manual',
            ref: {
              tool: 'karto',
              file: '08-print-pdf-png.md',
              label: { cs: 'Tisk a export: PDF a PNG', en: 'Print and export: PDF and PNG', de: 'Drucken und exportieren: PDF und PNG' },
            },
          },
          {
            kind: 'manual',
            ref: {
              tool: 'karto',
              file: '09-html-for-web.md',
              label: { cs: 'HTML pro web a WordPress / Elementor', en: 'HTML for web and WordPress / Elementor', de: 'HTML für das Web und WordPress / Elementor' },
            },
          },
        ],
      },
    ],
  },
  {
    id: 'to-builder',
    title: { cs: 'Trať v COYPU Builder', en: 'Take the line to COYPU Builder', de: 'Die Strecke in COYPU Builder' },
    summary: {
      cs: 'Spusťte COYPU Builder ze zdrojového kódu a otevřete osu v LandXML nebo projekt COYPU Speed ve 3D, s přehráváním jízdy a terénem.',
      en: 'Run COYPU Builder from a source checkout and open a LandXML alignment or a COYPU Speed project in 3D, with run playback and terrain.',
      de: 'COYPU Builder aus dem Quellcode starten und eine LandXML-Achse oder ein COYPU-Speed-Projekt in 3D öffnen, mit Fahrtwiedergabe und Gelände.',
    },
    tools: ['feeder', 'coypu', 'builder'],
    steps: [
      {
        id: 'builder-requirements',
        title: { cs: 'Co Builder potřebuje', en: 'Know what Builder needs', de: 'Was Builder braucht' },
        body: {
          cs: `COYPU Builder zobrazí osu ve 3D a přehraje jízdu vlaku, kterou nasimuloval COYPU Speed. Je v rané fázi vývoje: nemá instalátor ani vydání, spouští se proto ze zdrojového kódu. Rozhraní je jen anglicky.

Budete potřebovat:

- Windows s PowerShellem 5.1 nebo novějším,
- \`git\` pro stažení a aktualizaci zdrojového kódu,
- \`uv\`, nástroj pro projekty v Pythonu, který připraví a spouští backend,
- Godot 4.7.2 (standardní sestavení) — stáhne ho za vás skript,
- grafickou kartu, která zvládne renderer Forward+ enginu Godot,
- připojení k internetu pro první nastavení a pro online terén.`,
          en: `COYPU Builder shows an alignment in 3D and replays a train run that COYPU Speed simulated. It is in early development: there is no installer and no release, so you run it from its source code. Its interface is in English only.

You need:

- Windows with PowerShell 5.1 or newer,
- \`git\`, to get and update the source code,
- \`uv\`, the Python project tool that sets up and starts the backend,
- Godot 4.7.2 (standard build) — a script downloads it for you,
- a graphics card that runs Godot's Forward+ renderer,
- internet access for the first set-up and for online terrain.`,
          de: `COYPU Builder zeigt eine Achse in 3D und spielt eine Zugfahrt ab, die COYPU Speed simuliert hat. Es ist in früher Entwicklung: Es gibt weder Installer noch Release, Sie starten es daher aus dem Quellcode. Die Oberfläche ist nur auf Englisch.

Sie brauchen:

- Windows mit PowerShell 5.1 oder neuer,
- \`git\`, um den Quellcode zu holen und zu aktualisieren,
- \`uv\`, das Python-Projektwerkzeug, das das Backend einrichtet und startet,
- Godot 4.7.2 (Standard-Build) — ein Skript lädt es für Sie herunter,
- eine Grafikkarte, die den Forward+-Renderer von Godot ausführt,
- Internetzugang für die Ersteinrichtung und für Online-Gelände.`,
        },
        actions: [
          { kind: 'tools' },
          {
            kind: 'manual',
            ref: {
              tool: 'builder',
              file: '01-installation.md',
              label: { cs: 'Zprovoznění ze zdrojového kódu', en: 'Getting it running from source', de: 'Aus dem Quellcode zum Laufen bringen' },
            },
          },
        ],
      },
      {
        id: 'builder-setup',
        title: { cs: 'Připravte zdrojový kód', en: 'Set up the source checkout', de: 'Den Quellcode-Ordner einrichten' },
        body: {
          cs: `Postupujte podle kapitoly 1 příručky Builderu; ve zkratce:

1. Naklonujte repozitář COYPU Builder příkazem \`git clone\` do libovolné složky — klidně mimo pracovní složku COYPU.
2. Nainstalujte \`uv\` (příručka používá \`winget install --id astral-sh.uv -e\`) a otevřete nové okno PowerShellu.
3. Ve složce \`backend\` spusťte \`uv sync --extra gis\`. Vytvoří prostředí Pythonu 3.13 pro backend; doplněk GIS je potřeba pro terén, ortofoto a obálku koridoru.
4. Ze stejné složky spusťte \`..\\tools\\install_godot.ps1\`. Skript stáhne Godot do \`tools\\godot\` a vypíše \`Installed: …\`.

Při pozdější aktualizaci zavřete Builder, spusťte \`git pull\` a zopakujte kroky 3 a 4.`,
          en: `Follow chapter 1 of the Builder manual; in short:

1. Clone the COYPU Builder repository with \`git clone\` into a folder of your choice — outside the COYPU workspace is fine.
2. Install \`uv\` (the manual uses \`winget install --id astral-sh.uv -e\`) and open a new PowerShell window.
3. In the \`backend\` folder, run \`uv sync --extra gis\`. It creates the backend's Python 3.13 environment; the GIS add-on is needed for terrain, imagery and the corridor envelope.
4. From the same folder, run \`..\\tools\\install_godot.ps1\`. The script downloads Godot into \`tools\\godot\` and prints \`Installed: …\`.

To update later, close Builder, run \`git pull\` and repeat steps 3 and 4.`,
          de: `Folgen Sie Kapitel 1 des Builder-Handbuchs; kurz gefasst:

1. Klonen Sie das Repository von COYPU Builder mit \`git clone\` in einen Ordner Ihrer Wahl — gern außerhalb des COYPU-Arbeitsordners.
2. Installieren Sie \`uv\` (das Handbuch nutzt \`winget install --id astral-sh.uv -e\`) und öffnen Sie ein neues PowerShell-Fenster.
3. Führen Sie im Ordner \`backend\` den Befehl \`uv sync --extra gis\` aus. Er richtet die Python-3.13-Umgebung des Backends ein; die GIS-Erweiterung brauchen Gelände, Luftbilder und die Korridorhülle.
4. Führen Sie im selben Ordner \`..\\tools\\install_godot.ps1\` aus. Das Skript lädt Godot nach \`tools\\godot\` und meldet \`Installed: …\`.

Für spätere Updates schließen Sie Builder, führen \`git pull\` aus und wiederholen die Schritte 3 und 4.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'builder',
              file: '01-installation.md',
              label: { cs: 'Zprovoznění ze zdrojového kódu', en: 'Getting it running from source', de: 'Aus dem Quellcode zum Laufen bringen' },
            },
          },
        ],
      },
      {
        id: 'builder-set-checkout',
        title: { cs: 'Nastavte launcheru složku se zdrojovým kódem', en: 'Point the launcher at the checkout', de: 'Den Launcher auf den Quellcode-Ordner verweisen' },
        body: {
          cs: `Otevřete **Nastavení** a v části **Zdrojový kód COYPU Builder** zvolte složku se zdrojovým kódem — tu, která obsahuje složky \`client\` a \`backend\`. Totéž umí tlačítko **Použít složku se zdrojovým kódem…** u Builderu v **Nástrojích**.

Launcher složku přijme, jen když obsahuje klienta Godot (\`client/project.godot\`), a spouští program Godot, který najde ve složce \`tools\\godot\`. Jakmile je složka nastavená, launcher umí Builder spustit a obrazovka **Soubory** nabídne u souborů LandXML, \`.coypu\` a \`.coypub\` tlačítko **Otevřít v COYPU Builder**.`,
          en: `Open **Settings** and, under **Source code of COYPU Builder**, choose the checkout folder — the one that contains the \`client\` and \`backend\` folders. The button **Use a source code folder…** next to Builder in **Tools** does the same.

The launcher accepts the folder only if it holds the Godot client (\`client/project.godot\`), and it starts the Godot program it finds in \`tools\\godot\`. Once the folder is set, the launcher can start Builder, and the **Files** screen offers **Open in COYPU Builder** for LandXML, \`.coypu\` and \`.coypub\` files.`,
          de: `Öffnen Sie die **Einstellungen** und wählen Sie unter **Quellcode-Ordner von COYPU Builder** den Ordner, der die Ordner \`client\` und \`backend\` enthält. Die Schaltfläche **Quellcode-Ordner verwenden…** bei Builder unter **Werkzeuge** tut dasselbe.

Der Launcher akzeptiert den Ordner nur, wenn er den Godot-Client enthält (\`client/project.godot\`), und startet das Godot-Programm, das er in \`tools\\godot\` findet. Sobald der Ordner gesetzt ist, kann der Launcher Builder starten, und der Bereich **Dateien** bietet für LandXML-, \`.coypu\`- und \`.coypub\`-Dateien **In COYPU Builder öffnen** an.`,
        },
        actions: [
          { kind: 'settings' },
          { kind: 'tools' },
        ],
      },
      {
        id: 'builder-open-file',
        title: { cs: 'Otevřete soubor z karty Soubory', en: 'Open a file from the Files tab', de: 'Eine Datei aus dem Bereich Dateien öffnen' },
        body: {
          cs: `Na obrazovce **Soubory** vyberte soubor a klikněte na **Otevřít v COYPU Builder**:

- projekt \`.coypu\` ze složky \`COYPU\` přinese osu, všechny nasimulované jízdy, zastávky a vlak;
- LandXML \`.xml\` ze složky \`Feeder\` přinese jen osu s niveletou a převýšením — není co přehrávat. Samotné LandXML nelze otevřít z pásu karet Builderu, takže tohle je nejsnazší cesta.

Builder si backend spustí sám. Počkejte, až stavový řádek ukáže **Backend: ready** a okno *Opening …* se zavře; dlouhá trať chvíli trvá. Stavový řádek pak ukáže **CRS** projektu a osu s její délkou.`,
          en: `In **Files**, select a file and click **Open in COYPU Builder**:

- a \`.coypu\` project from the \`COYPU\` folder brings the alignment, every simulated run, the stops and a train;
- a LandXML \`.xml\` from the \`Feeder\` folder brings the alignment only, with its vertical profile and cant — there is nothing to play. A single LandXML cannot be opened from Builder's ribbon, so this is the easy way.

Builder starts its backend by itself. Wait until the status bar reads **Backend: ready** and the window *Opening …* closes; a long line takes a while. The status bar then shows the project's **CRS** and the alignment with its length.`,
          de: `Wählen Sie im Bereich **Dateien** eine Datei und klicken Sie auf **In COYPU Builder öffnen**:

- ein \`.coypu\`-Projekt aus dem Ordner \`COYPU\` bringt die Achse, alle simulierten Fahrten, die Halte und einen Zug mit;
- eine LandXML-Datei \`.xml\` aus dem Ordner \`Feeder\` bringt nur die Achse mit Längsschnitt und Überhöhung — es gibt nichts abzuspielen. Eine einzelne LandXML lässt sich nicht über das Menüband von Builder öffnen, daher ist dies der einfache Weg.

Builder startet sein Backend selbst. Warten Sie, bis die Statusleiste **Backend: ready** zeigt und das Fenster *Opening …* sich schließt; eine lange Strecke dauert etwas. Die Statusleiste zeigt dann das **CRS** des Projekts und die Achse mit ihrer Länge.`,
        },
        actions: [
          { kind: 'files' },
          { kind: 'folder', folder: 'COYPU' },
          {
            kind: 'manual',
            ref: {
              tool: 'builder',
              file: '03-projects-and-alignments.md',
              label: { cs: 'Projekty, trasy a základní bod projektu', en: 'Projects, alignments and the Project Base Point', de: 'Projekte, Achsen und der Projektbasispunkt' },
            },
          },
        ],
      },
      {
        id: 'builder-viewport',
        title: { cs: 'Rozhlédněte se ve 3D zobrazení', en: 'Look around the 3D view', de: 'Sich in der 3D-Ansicht umsehen' },
        body: {
          cs: `Okno má nahoře pás karet, vlevo panel **Layers**, uprostřed 3D zobrazení, vpravo **Inspector** a dole záložky **Timeline** a **Profile**.

- Tažením levým tlačítkem myši otáčíte, kolečkem přibližujete, tažením prostředním tlačítkem posouváte.
- Kameru přepnete ve skupině **View**: **Orbit** (1), **Wayside** (2) vedle trati, **Cab** (3) z čela vlaku.
- Otevřete tlačítko režimu (**Realistic ▾**) a zvolte **Diagnostics**: kolej se obarví podle křivosti a objeví se legenda. Stejný seznam nabízí i **Gradient** a **Cant**.

Kliknutím na řádek v **Layers** zobrazíte jeho vlastnosti v **Inspector**.`,
          en: `The window has the ribbon at the top, the **Layers** panel on the left, the 3D view in the middle, the **Inspector** on the right and the **Timeline** and **Profile** tabs below.

- Drag with the left mouse button to rotate, turn the wheel to zoom, drag with the middle button to pan.
- Switch the camera in the **View** group: **Orbit** (1), **Wayside** (2) beside the track, **Cab** (3) from the leading vehicle.
- Open the mode button (**Realistic ▾**) and choose **Diagnostics**: the track is coloured by curvature, with a legend. The same list offers **Gradient** and **Cant**.

Click a row in **Layers** to see its properties in the **Inspector**.`,
          de: `Das Fenster hat oben das Menüband, links das Fenster **Layers**, in der Mitte die 3D-Ansicht, rechts den **Inspector** und darunter die Reiter **Timeline** und **Profile**.

- Ziehen mit der linken Maustaste dreht die Ansicht, das Mausrad zoomt, Ziehen mit der mittleren Taste verschiebt.
- Die Kamera wechseln Sie in der Gruppe **View**: **Orbit** (1), **Wayside** (2) neben dem Gleis, **Cab** (3) vom führenden Fahrzeug.
- Öffnen Sie die Modus-Schaltfläche (**Realistic ▾**) und wählen Sie **Diagnostics**: Das Gleis wird nach Krümmung eingefärbt, mit Legende. Dieselbe Liste bietet **Gradient** und **Cant**.

Ein Klick auf eine Zeile in **Layers** zeigt ihre Eigenschaften im **Inspector**.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'builder',
              file: '04-viewport-and-navigation.md',
              label: { cs: 'Okno, kamery a režimy zobrazení', en: 'The window, the cameras and the view modes', de: 'Fenster, Kameras und Ansichtsmodi' },
            },
          },
        ],
      },
      {
        id: 'builder-playback',
        title: { cs: 'Přehrajte jízdu z COYPU Speed', en: 'Play a run from COYPU Speed', de: 'Eine Fahrt aus COYPU Speed abspielen' },
        body: {
          cs: `Projekt \`.coypu\` přináší nasimulované jízdy; Builder přehraje **první jízdu** na první ose přesně tak, jak ji spočítal COYPU Speed, včetně převýšení a sklonu.

1. Stiskněte **Space** (mezerník) nebo klikněte na tlačítko přehrávání na záložce **Timeline**. Údaj ukazuje čas, staničení (*km …*) a rychlost.
2. V seznamu rychlosti přehrávání zvolte vyšší násobek (**1×** až **16×**).
3. Kliknutím do časové osy skočíte v čase; **Ctrl+Right** / **Ctrl+Left** skočí na další / předchozí zastávku.

Builder kreslí vlak jen pro vozidla ze svého malého katalogu: *DMU BR 650 (CD 840)*, *Generic BEMU* a *Generic low-floor tram*. Používá-li první jízda jiné vozidlo, časová osa zůstane prázdná.`,
          en: `A \`.coypu\` project brings the simulated runs; Builder plays the **first run** on the first alignment exactly as COYPU Speed computed it, with cant and gradient applied.

1. Press **Space** or click the play button in the **Timeline** tab. The readout shows the time, the chainage (*km …*) and the speed.
2. Choose a faster rate in the rate list (**1×** to **16×**).
3. Click the scrub row to jump in time; **Ctrl+Right** / **Ctrl+Left** jump to the next / previous stop.

Builder draws a train only for vehicles in its small catalogue: *DMU BR 650 (CD 840)*, *Generic BEMU* and *Generic low-floor tram*. If the first run uses another vehicle, the timeline stays empty.`,
          de: `Ein \`.coypu\`-Projekt bringt die simulierten Fahrten mit; Builder spielt die **erste Fahrt** auf der ersten Achse genau so ab, wie COYPU Speed sie berechnet hat, mit Überhöhung und Neigung.

1. Drücken Sie **Space** (Leertaste) oder klicken Sie im Reiter **Timeline** auf Wiedergabe. Die Anzeige zeigt Zeit, Station (*km …*) und Geschwindigkeit.
2. Wählen Sie in der Liste der Wiedergabegeschwindigkeit einen höheren Faktor (**1×** bis **16×**).
3. Ein Klick in die Zeitleiste springt in der Zeit; **Ctrl+Right** / **Ctrl+Left** springen zum nächsten / vorherigen Halt.

Builder zeichnet einen Zug nur für Fahrzeuge aus seinem kleinen Katalog: *DMU BR 650 (CD 840)*, *Generic BEMU* und *Generic low-floor tram*. Nutzt die erste Fahrt ein anderes Fahrzeug, bleibt die Zeitleiste leer.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'builder',
              file: '05-kinematic-playback.md',
              label: { cs: 'Přehrávání jízdy vlaku', en: 'Playing a train run', de: 'Eine Zugfahrt abspielen' },
            },
          },
        ],
      },
      {
        id: 'builder-terrain-and-save',
        title: { cs: 'Přidejte terén a uložte projekt', en: 'Add terrain and save the project', de: 'Gelände hinzufügen und Projekt speichern' },
        body: {
          cs: `1. Ve skupině **Import** klikněte na **Import…** (Ctrl+I). Zvolte **Online source** a vyberte například **ČÚZK DMR 5G** pro český lidarový terén nebo **Copernicus DEM GLO-30** mimo Česko — případně tlačítkem **Files…** vlastní soubory GeoTIFF, LAS/LAZ nebo ortofoto. Projděte kroky **Inspect** a **Settings** (pozor na **Buffer half-width** koridoru) a klikněte na **Import**.
2. Záložka **Profile** pak ukáže terén pod kolejí se zářezy a násypy.
3. Klikněte na **Save As…** (Ctrl+Shift+S) a uložte projekt do složky \`Builder\` v pracovní složce. Builder doplní příponu \`.coypub\`; složky uvnitř zdrojového kódu odmítne.

Soubor \`.coypub\` obsahuje osu, jízdy, kopie importovaných souborů a nastavení online zdrojů, jejichž data se při otevření stáhnou znovu.`,
          en: `1. Click **Import…** in the **Import** group (Ctrl+I). Choose **Online source** and pick, for example, **ČÚZK DMR 5G** for Czech lidar terrain or **Copernicus DEM GLO-30** outside Czechia — or click **Files…** for your own GeoTIFF, LAS/LAZ or orthophoto files. Go through **Inspect** and **Settings** (mind the **Buffer half-width** of the corridor) and click **Import**.
2. The **Profile** tab then shows the ground under the track, with cut and fill.
3. Click **Save As…** (Ctrl+Shift+S) and save the project into the workspace \`Builder\` folder. Builder adds \`.coypub\`; it refuses folders inside the checkout.

The \`.coypub\` keeps the alignment, the runs, copies of imported files and the settings of online sources, whose data are fetched again on opening.`,
          de: `1. Klicken Sie in der Gruppe **Import** auf **Import…** (Strg+I). Wählen Sie **Online source** und dann etwa **ČÚZK DMR 5G** für tschechisches Lidar-Gelände oder **Copernicus DEM GLO-30** außerhalb Tschechiens — oder über **Files…** eigene GeoTIFF-, LAS/LAZ- oder Orthofoto-Dateien. Gehen Sie durch **Inspect** und **Settings** (achten Sie auf **Buffer half-width** des Korridors) und klicken Sie auf **Import**.
2. Der Reiter **Profile** zeigt dann das Gelände unter dem Gleis mit Einschnitt und Damm.
3. Klicken Sie auf **Save As…** (Strg+Umschalt+S) und speichern Sie das Projekt im Ordner \`Builder\` des Arbeitsordners. Builder ergänzt \`.coypub\`; Ordner im Quellcode-Ordner lehnt es ab.

Die \`.coypub\`-Datei enthält Achse, Fahrten, Kopien importierter Dateien und die Einstellungen der Online-Quellen, deren Daten beim Öffnen erneut geladen werden.`,
        },
        actions: [
          { kind: 'folder', folder: 'Builder' },
          {
            kind: 'manual',
            ref: {
              tool: 'builder',
              file: '06-terrain-and-imagery.md',
              label: { cs: 'Terén, letecké snímky a podélný řez terénem', en: 'Terrain, imagery and the ground profile', de: 'Gelände, Luftbilder und Geländeprofil' },
            },
          },
        ],
      },
    ],
  },
  {
    id: 'parcels',
    title: { cs: 'Dotčené pozemky v COYPU Cadastre', en: 'Affected land parcels with COYPU Cadastre', de: 'Betroffene Flurstücke mit COYPU Cadastre' },
    summary: {
      cs: 'Doprovodný nástroj: najděte pozemky českého katastru, kterých se stavba dotkne, se zábory, zprávami a exporty. S údaji o vlastnících zacházejte opatrně.',
      en: 'A companion tool: find the Czech cadastral parcels a construction touches, with take areas, reports and exports. Handle owner data with care.',
      de: 'Ein Begleitwerkzeug: die tschechischen Katasterflurstücke finden, die ein Bauvorhaben berührt, mit Flächen, Berichten und Exporten. Eigentümerdaten sorgsam behandeln.',
    },
    tools: ['tdu'],
    steps: [
      {
        id: 'tdu-input',
        title: { cs: 'Připravte geometrii stavby', en: 'Prepare the construction geometry', de: 'Die Baugeometrie vorbereiten' },
        body: {
          cs: `COYPU Cadastre (dříve TrackDesignUtility, tak se zatím jmenuje jeho soubor i složka) pracuje samostatně: nečte soubory LandXML ani \`.coypu\` z řetězce COYPU. Potřebuje **plochy** stavby (trvalý a dočasný zábor, pásy věcných břemen, ochranná pásma) a případně **linie** (kabely, potrubí, osu koleje) v S-JTSK.

Podporované formáty: **DXF**, **GeoJSON**, text **WKT** a **Shapefile** zabalený v ZIP. Výkresy DWG a DGN nejprve uložte jako DXF. Názvy vrstev, které říkají, co objekt je — například \`ZABOR_TRVALY_101\` pro trvalý zábor stavebního objektu SO 101 — umožní importu automaticky určit kategorii a číslo SO. Katastrální mapu si aplikace stáhne sama.`,
          en: `COYPU Cadastre (formerly TrackDesignUtility, still the name of its file and folder) works on its own: it does not read LandXML or \`.coypu\` files from the COYPU chain. It needs the **areas** of the construction (permanent and temporary take, easement strips, protection zones) and optionally **lines** (cables, pipes, the track axis), in S-JTSK.

Supported formats: **DXF**, **GeoJSON**, **WKT** text and **Shapefile** packed in a ZIP. Save DWG or DGN drawings as DXF first. Layer names that say what an object is — for example \`ZABOR_TRVALY_101\` for the permanent take of construction object SO 101 — let the import set the category and the SO number automatically. The application downloads the cadastral map itself.`,
          de: `COYPU Cadastre (früher TrackDesignUtility, so heißen Datei und Ordner noch) arbeitet eigenständig: Es liest keine LandXML- oder \`.coypu\`-Dateien aus der COYPU-Kette. Es braucht die **Flächen** des Bauvorhabens (dauerhafte und vorübergehende Inanspruchnahme, Dienstbarkeitsstreifen, Schutzzonen) und optional **Linien** (Kabel, Leitungen, Gleisachse) in S-JTSK.

Unterstützte Formate: **DXF**, **GeoJSON**, **WKT**-Text und **Shapefile** in einer ZIP-Datei. Speichern Sie DWG- oder DGN-Zeichnungen zuerst als DXF. Layernamen, die sagen, was ein Objekt ist — etwa \`ZABOR_TRVALY_101\` für die dauerhafte Inanspruchnahme des Bauobjekts SO 101 —, lassen den Import Kategorie und SO-Nummer selbst setzen. Die Katasterkarte lädt die Anwendung selbst herunter.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '04-construction.md',
              label: { cs: 'Geometrie stavby: import, kreslení a úpravy', en: 'Construction geometry: import, drawing and editing', de: 'Baugeometrie: Import, Zeichnen und Bearbeiten' },
            },
          },
        ],
      },
      {
        id: 'tdu-install-start',
        title: { cs: 'Nainstalujte a spusťte nástroj', en: 'Install and start it', de: 'Installieren und starten' },
        body: {
          cs: `Program zatím není veřejný, v **Nástrojích** má proto stav **Zatím neveřejné**. Pokud jste balíček dostali, klikněte na **Nainstalovat ze staženého souboru…**. Launcher ho nemůže porovnat se zveřejněným kontrolním součtem, instalujte ho tedy jen z důvěryhodného zdroje.

Klikněte na **Spustit**. COYPU Cadastre běží v okně konzole — jeho zavřením aplikaci ukončíte — a rozhraní (mapu a boční panel) otevře ve webovém prohlížeči. Launcher mu jako datovou složku předá složku \`TrackDesignUtility\` v pracovní složce; ukládají se tam stažená katastrální data a protokol přístupů. Jazyk přepnete tlačítky **CZ** / **EN** vpravo nahoře.`,
          en: `The program is not public yet, so its state in **Tools** is **Not public yet**. If you received the package, click **Install from a downloaded file…**. The launcher cannot compare it with a published checksum, so install it only if you trust where it came from.

Click **Start**. COYPU Cadastre runs in a console window — closing it stops the application — and opens its interface, a map and a side panel, in your web browser. The launcher passes the workspace folder \`TrackDesignUtility\` as its data folder, so the downloaded cadastral data and the access log are kept there. Switch the language with **CZ** / **EN** in the top right corner.`,
          de: `Das Programm ist noch nicht öffentlich, daher steht es unter **Werkzeuge** mit dem Status **Noch nicht öffentlich**. Wenn Sie das Paket erhalten haben, klicken Sie auf **Aus heruntergeladener Datei installieren…**. Der Launcher kann es mit keiner veröffentlichten Prüfsumme vergleichen; installieren Sie es also nur aus vertrauenswürdiger Quelle.

Klicken Sie auf **Starten**. COYPU Cadastre läuft in einem Konsolenfenster — Schließen beendet die Anwendung — und öffnet seine Oberfläche, Karte und Seitenbereich, im Webbrowser. Der Launcher übergibt den Ordner \`TrackDesignUtility\` des Arbeitsordners als Datenordner; dort liegen die heruntergeladenen Katasterdaten und das Zugriffsprotokoll. Stellen Sie oben rechts mit **EN** auf Englisch um; die folgenden Schritte nennen die englischen Beschriftungen.`,
        },
        actions: [
          { kind: 'tools' },
          { kind: 'launch', tool: 'tdu' },
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '01-installation.md',
              label: { cs: 'Instalace', en: 'Installation', de: 'Installation' },
            },
          },
        ],
      },
      {
        id: 'tdu-import',
        title: { cs: 'Importujte stavbu', en: 'Import the construction', de: 'Die Baugeometrie importieren' },
        body: {
          cs: `1. Otevřete záložku **2 Stavba**.
2. Ponechte **Souřadnice:** na **automaticky** — kladné souřadnice S-JTSK (Y, X) se rozpoznají a převedou na EPSG:5514.
3. Přetáhněte soubory na pole **Přetáhněte soubory sem, nebo**, nebo klikněte na **vyberte soubory…**.
4. Přečtěte si hlášení pod polem: kolik ploch a linií se načetlo, zda se převáděly souřadnice a které popisné vrstvy se přeskočily. Varování, že objekty leží mimo území ČR, znamená jiný souřadnicový systém nebo jiné jednotky výkresu — data nejprve převeďte.
5. V seznamu **Prvky stavby** zkontrolujte kategorii a číslo SO každého prvku a případně je opravte přímo v řádku.`,
          en: `1. Open the tab **2 Construction**.
2. Leave **Coordinates:** on **automatic** — positive S-JTSK coordinates (Y, X) are recognised and converted to EPSG:5514.
3. Drag your files onto **Drop files here, or**, or click **choose files…**.
4. Read the messages below the box: how many areas and lines were imported, whether coordinates were converted and which description layers were skipped. A warning that objects lie outside the Czech Republic means another coordinate system or other drawing units — convert the data first.
5. In **Construction features**, check the category and the SO number of each feature and correct them in the row if needed.`,
          de: `1. Öffnen Sie den Reiter **2 Construction**.
2. Lassen Sie **Coordinates:** auf **automatic** — positive S-JTSK-Koordinaten (Y, X) werden erkannt und nach EPSG:5514 umgerechnet.
3. Ziehen Sie Ihre Dateien auf **Drop files here, or** oder klicken Sie auf **choose files…**.
4. Lesen Sie die Meldungen unter dem Feld: wie viele Flächen und Linien importiert wurden, ob Koordinaten umgerechnet und welche Beschriftungslayer übersprungen wurden. Eine Warnung, dass Objekte außerhalb Tschechiens liegen, deutet auf ein anderes Koordinatensystem oder andere Zeichnungseinheiten — rechnen Sie die Daten zuerst um.
5. Prüfen Sie unter **Construction features** Kategorie und SO-Nummer jedes Elements und korrigieren Sie sie bei Bedarf direkt in der Zeile.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '04-construction.md',
              label: { cs: 'Geometrie stavby: import, kreslení a úpravy', en: 'Construction geometry: import, drawing and editing', de: 'Baugeometrie: Import, Zeichnen und Bearbeiten' },
            },
          },
        ],
      },
      {
        id: 'tdu-cadastre',
        title: { cs: 'Načtěte katastrální mapu', en: 'Load the cadastral map', de: 'Die Katasterkarte laden' },
        body: {
          cs: `1. Otevřete záložku **1 Katastr** a klikněte na **Najít k.ú. podle stavby**. Aplikace se služby ČÚZK zeptá, kterými katastrálními územími stavba prochází.
2. V seznamu **Nalezená katastrální území** odškrtněte nepotřebná území a klikněte na **Načíst vybraná k.ú.**.
3. Počkejte, až okno průběhu ohlásí **Hotovo**. Území se objeví v tabulce **Načtená katastrální území**.

Bezplatná katastrální mapa ČÚZK (KM-KU-SHP, jeden ZIP na katastrální území) se uloží do datové složky a použije se i v dalších projektech. Sloupec **Data z** ukazuje její stáří; **Stáhnout znovu** stáhne aktuální data. Území lze přidat i podle názvu ve vyhledávacím poli.`,
          en: `1. Open the tab **1 Cadastre** and click **Find cadastral areas from construction**. The application asks the ČÚZK service which cadastral areas the construction crosses.
2. Under **Cadastral areas found**, untick the areas you do not need and click **Load selected areas**.
3. Wait until the progress box reports **Done**. The areas appear in **Loaded cadastral areas**.

The free ČÚZK cadastral map (KM-KU-SHP, one ZIP per cadastral area) is kept in the data folder and reused in later projects. The column **Data from** shows how old it is; **Download again** fetches the current data. You can also add areas by name in the search field.`,
          de: `1. Öffnen Sie den Reiter **1 Cadastre** und klicken Sie auf **Find cadastral areas from construction**. Die Anwendung fragt beim Dienst des ČÚZK, welche Katastralgemeinden das Bauvorhaben quert.
2. Entfernen Sie unter **Cadastral areas found** die Häkchen bei nicht benötigten Gebieten und klicken Sie auf **Load selected areas**.
3. Warten Sie, bis das Fortschrittsfeld **Done** meldet. Die Gebiete erscheinen unter **Loaded cadastral areas**.

Die freie Katasterkarte des ČÚZK (KM-KU-SHP, eine ZIP-Datei je Katastralgemeinde) bleibt im Datenordner und wird in späteren Projekten wiederverwendet. Die Spalte **Data from** zeigt ihr Alter; **Download again** lädt die aktuellen Daten. Gebiete lassen sich auch per Name im Suchfeld hinzufügen.`,
        },
        actions: [
          { kind: 'folder', folder: 'TrackDesignUtility' },
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '03-cadastre.md',
              label: { cs: 'Katastr: vyhledání a načtení katastrálních území', en: 'Cadastre: finding and loading cadastral areas', de: 'Kataster: Katastralgemeinden finden und laden' },
            },
          },
        ],
      },
      {
        id: 'tdu-analysis',
        title: { cs: 'Spusťte analýzu', en: 'Run the analysis', de: 'Die Analyse ausführen' },
        body: {
          cs: `1. Otevřete záložku **3 Výsledky**.
2. V části **Rozsah vyhodnocení** ponechte **Celá stavba**, nebo vyhodnoťte jen jednu kategorii, například **Trvalý zábor**. Má-li stavba více stavebních objektů, v části **Stavební objekty** můžete některé vynechat.
3. Klikněte na **Spustit analýzu**.

Dotčené pozemky se v mapě zbarví žlutě, sousední světle modře; panel ukáže součty a tabulku se záborem podle kategorií, délkami linií a čísly SO. Kliknutím na pozemek zobrazíte jeho podrobnosti. Plochy se počítají graficky z katastrální mapy: jsou informativní a nenahrazují geometrický plán.`,
          en: `1. Open the tab **3 Results**.
2. Under **Scope of the analysis**, keep **Whole construction**, or evaluate a single category, for example **Permanent take**. If the construction has several construction objects, **Construction objects** lets you leave some out.
3. Click **Run analysis**.

Affected parcels turn yellow on the map and neighbouring parcels light blue; the panel shows the totals and a table with the take per category, the line lengths and the SO numbers. Click a parcel for its details. The areas are computed graphically from the cadastral map: they are informative and do not replace a survey plan.`,
          de: `1. Öffnen Sie den Reiter **3 Results**.
2. Behalten Sie unter **Scope of the analysis** **Whole construction** oder werten Sie nur eine Kategorie aus, etwa **Permanent take**. Hat das Vorhaben mehrere Bauobjekte, können Sie unter **Construction objects** einzelne weglassen.
3. Klicken Sie auf **Run analysis**.

Betroffene Flurstücke werden in der Karte gelb, benachbarte hellblau; der Bereich zeigt die Summen und eine Tabelle mit der Inanspruchnahme je Kategorie, den Linienlängen und den SO-Nummern. Ein Klick auf ein Flurstück zeigt seine Details. Die Flächen werden grafisch aus der Katasterkarte berechnet: Sie dienen der Information und ersetzen keinen Vermessungsplan.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '06-analysis.md',
              label: { cs: 'Analýza a výsledky', en: 'Analysis and results', de: 'Analyse und Ergebnisse' },
            },
          },
        ],
      },
      {
        id: 'tdu-export',
        title: { cs: 'Stáhněte zprávu a exporty', en: 'Download the report and the exports', de: 'Bericht und Exporte herunterladen' },
        body: {
          cs: `Část **Export** dole na záložce **3 Výsledky** se objeví po první analýze.

1. Rozbalte **Údaje o stavbě (do zprávy)**, vyplňte **Název stavby** a další pole a klikněte na **Uložit údaje**.
2. Chcete-li podrobné mapy, zvolte **Mapové listy ve zprávě:** a **Podklad map ve zprávě:**.
3. Klikněte na **PDF**, **Word**, **Excel**, **DXF**, **SHP**, **GeoPackage** nebo **GeoJSON**. Prohlížeč uloží soubor do své složky pro stažené soubory jako \`dotcene_pozemky_<datum>\` (v anglickém rozhraní \`affected_parcels_<datum>\`).

Tlačítkem **Uložit projekt** v horní liště uložíte práci jako soubor \`.tdu.json\`; obrazovka **Soubory** launcheru ho rozpozná. Údaje o vlastnících se do projektu nikdy neukládají.`,
          en: `The **Export** section at the bottom of the tab **3 Results** appears after the first analysis.

1. Open **Project details (for the report)**, fill in **Project name** and the other fields and click **Save details**.
2. For detail maps, choose **Map sheets in report:** and **Report map background:**.
3. Click **PDF**, **Word**, **Excel**, **DXF**, **SHP**, **GeoPackage** or **GeoJSON**. The browser saves the file into its download folder as \`affected_parcels_<date>\` (\`dotcene_pozemky_<date>\` in the Czech interface).

**Save project** in the top bar keeps your work as a \`.tdu.json\` file, which the launcher's **Files** screen recognises. Owner data are never saved in the project.`,
          de: `Der Abschnitt **Export** unten im Reiter **3 Results** erscheint nach der ersten Analyse.

1. Öffnen Sie **Project details (for the report)**, füllen Sie **Project name** und die weiteren Felder aus und klicken Sie auf **Save details**.
2. Für Detailkarten wählen Sie **Map sheets in report:** und **Report map background:**.
3. Klicken Sie auf **PDF**, **Word**, **Excel**, **DXF**, **SHP**, **GeoPackage** oder **GeoJSON**. Der Browser speichert die Datei in seinem Download-Ordner als \`affected_parcels_<Datum>\` (\`dotcene_pozemky_<Datum>\` in der tschechischen Oberfläche).

**Save project** in der oberen Leiste sichert Ihre Arbeit als \`.tdu.json\`-Datei, die der Bereich **Dateien** des Launchers erkennt. Eigentümerdaten werden nie im Projekt gespeichert.`,
        },
        actions: [
          { kind: 'files' },
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '07-exports-and-reports.md',
              label: { cs: 'Exporty a zprávy', en: 'Exports and reports', de: 'Exporte und Berichte' },
            },
          },
        ],
      },
      {
        id: 'tdu-data-protection',
        title: { cs: 'Chraňte údaje o vlastnících', en: 'Protect owner data', de: 'Eigentümerdaten schützen' },
        body: {
          cs: `Jména a adresy vlastníků z katastru jsou osobní údaje podle GDPR. Načítejte je, jen když je úkol potřebuje, například pro seznam dotčených vlastníků při přípravě stavby.

- Vlastníky přinese jen soubor VFK z dálkového přístupu ČÚZK: **Vlastníci (VFK)** › **Načíst VFK…** nejprve žádá potvrzení účelu. Data zůstávají jen v paměti, do projektu se neukládají a **Vymazat projekt** je odstraní.
- Exporty obsahují jména jen se zaškrtnutým **Zahrnout vlastníky (osobní údaje)**. Pokud výstup vlastníky uvádět nemusí, nechte volbu vypnutou.
- Ve verzi 0.3.0 obsahuje **GeoJSON** jména vlastníků vždy, když jsou načtena — použijte raději GeoPackage nebo SHP.
- Exporty s vlastníky držte v soukromí: nesdílejte je, nezveřejňujte, ukládejte jen tam, kde je to nutné, a po splnění účelu je smažte.`,
          en: `Owner names and addresses from the cadastre are personal data under the GDPR. Load them only when the task needs them, for example the list of affected owners when preparing the construction.

- Owners come only from a VFK file of the ČÚZK remote access: **Owners (VFK)** › **Load VFK…** first asks you to confirm the purpose. The data stay in memory only, are not saved in the project, and **Clear project** removes them.
- Exports contain names only when **Include owners (personal data)** is ticked. Leave it off unless the output must list owners.
- In version 0.3.0, **GeoJSON** contains owner names whenever they are loaded — use GeoPackage or SHP instead.
- Keep exports with owner data private: do not share or publish them, store them only where needed and delete them when the purpose is fulfilled.`,
          de: `Namen und Anschriften von Eigentümern aus dem Kataster sind personenbezogene Daten nach der DSGVO. Laden Sie sie nur, wenn die Aufgabe sie erfordert, etwa für die Liste der betroffenen Eigentümer bei der Vorbereitung des Bauvorhabens.

- Eigentümer liefert nur eine VFK-Datei aus dem Fernzugang des ČÚZK: **Owners (VFK)** › **Load VFK…** fragt zuerst nach dem Zweck. Die Daten bleiben nur im Speicher, werden nicht im Projekt gespeichert, und **Clear project** entfernt sie.
- Exporte enthalten Namen nur mit aktiviertem **Include owners (personal data)**. Lassen Sie die Option aus, wenn die Ausgabe keine Eigentümer nennen muss.
- In Version 0.3.0 enthält **GeoJSON** die Eigentümernamen immer, wenn sie geladen sind — nutzen Sie stattdessen GeoPackage oder SHP.
- Halten Sie Exporte mit Eigentümerdaten vertraulich: nicht weitergeben oder veröffentlichen, nur wo nötig speichern und nach Erfüllung des Zwecks löschen.`,
        },
        actions: [
          {
            kind: 'manual',
            ref: {
              tool: 'tdu',
              file: '05-owners-and-data-protection.md',
              label: { cs: 'Vlastníci (VFK) a ochrana osobních údajů', en: 'Owners (VFK) and data protection', de: 'Eigentümer (VFK) und Datenschutz' },
            },
          },
        ],
      },
    ],
  },
  {
    id: 'designer-preview',
    title: { cs: 'COYPU Designer (připravujeme)', en: 'COYPU Designer (coming later)', de: 'COYPU Designer (in Vorbereitung)' },
    summary: {
      cs: 'Co bude plánovaný nástroj pro železniční spodek a svršek dělat a kde se objeví.',
      en: 'What the planned tool for the railway substructure and superstructure is about and where it will appear.',
      de: 'Worum es beim geplanten Werkzeug für Unterbau und Oberbau geht und wo es erscheinen wird.',
    },
    tools: ['designer'],
    steps: [
      {
        id: 'designer-planned',
        title: { cs: 'Železniční spodek a svršek', en: 'Railway substructure and superstructure', de: 'Unterbau und Oberbau' },
        body: {
          cs: `COYPU Designer je plánovaný člen řetězce pro návrh a posouzení železničního spodku — zemního tělesa — a svršku, který na něm leží: kolejnic, pražců a kolejového lože. Připravujeme ho a zatím není k dispozici.

V **Nástrojích** má stav **Zatím nevydán**. Až vyjde, objeví se tam s tlačítkem **Nainstalovat** jako ostatní nástroje a tento návod i jeho příručka se doplní. Do té doby není co instalovat ani připravovat; pokračujte s osami, jízdami a 3D modely ostatních nástrojů.`,
          en: `COYPU Designer is the planned member of the chain for the design and assessment of the railway substructure — the earth structure — and of the superstructure on it: rails, sleepers and ballast. It is being prepared and is not available yet.

In **Tools** its state is **Not released yet**. When it is released, it will appear there with an **Install** button like the other tools, and this guide and its manual will be completed. Until then there is nothing to install or prepare; keep working with the alignments, runs and 3D models of the other tools.`,
          de: `COYPU Designer ist das geplante Glied der Kette für Entwurf und Nachweis des Unterbaus — des Erdkörpers — und des Oberbaus darauf: Schienen, Schwellen und Schotterbett. Es ist in Vorbereitung und noch nicht verfügbar.

Unter **Werkzeuge** hat es den Status **Noch nicht erschienen**. Sobald es erscheint, steht es dort wie die anderen Werkzeuge mit der Schaltfläche **Installieren** bereit, und diese Anleitung sowie sein Handbuch werden ergänzt. Bis dahin gibt es nichts zu installieren oder vorzubereiten; arbeiten Sie mit den Achsen, Fahrten und 3D-Modellen der anderen Werkzeuge weiter.`,
        },
        actions: [
          { kind: 'tools' },
        ],
      },
    ],
  },
];
