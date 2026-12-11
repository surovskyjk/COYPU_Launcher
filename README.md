# COYPU Launcher

*[Česká verze níže](#cesky)*

One desktop app for the whole COYPU railway toolchain: it **installs and updates** the tools, **starts** them,
**passes files between them** with built-in previews, walks you through the chain from OpenStreetMap to
a travel-time map and a 3D model with **step-by-step guides**, teaches the railway engineering behind it
in the **Academy** and links the key laws, standards and regulations under **References**. Czech, English and German.

**Projects (CDE)** is a small common data environment on your own computer: agreed folders and container
names, a delivery plan with the ISO 19650 information states (work in progress, shared, published,
archived) and issues exchanged as **BCF 3.0**. Presets (ISO 19650 / UK National Annex, a Czech railway
project, a simple one) can be edited, imported and shared as JSON. Everything stays in the project folder.

![Projects: delivery plan](docs/manual/img/en/22-projects-plan.png)

![COYPU Launcher home screen](docs/manual/img/en/01-home.png)

| Tool | What it does | In the launcher |
|---|---|---|
| **COYPU Feeder** | OpenStreetMap railway line → C1-continuous alignment, exported as LandXML 1.2 | install, update, start |
| **COYPU** | Cant, permissible speeds and running-time simulation; `.coypu` projects | install, update, start |
| **COYPU Karto** | Travel-time maps of the Czech network (PDF, PNG, HTML) | install, update, start; “Add to COYPU Karto” |
| **COYPU Builder** | 3D model, alignment design (PI/VPI) and LandXML export; IFC 4.3 planned — in development | start from a source checkout; “Open in COYPU Builder” |
| **COYPU Designer** | Substructure design and analysis | announced, not available yet |
| **TrackDesignUtility** | Companion tool: affected land parcels from the Czech cadastre | install, update, start |

Repositories that are not public yet are shown as such; a package you received can be installed with
**Install from a downloaded file…**.

## Install

1. Download `COYPU-Launcher-<version>-setup-x64.exe` and `SHA256SUMS` from
   [Releases](https://github.com/surovskyjk/COYPU_Launcher/releases).
2. Optional but recommended — compare the checksum in PowerShell:
   `Get-FileHash .\COYPU-Launcher-<version>-setup-x64.exe -Algorithm SHA256`
3. Run the installer. It installs for the current user only and needs no administrator rights. The installer
   is not code-signed yet, so Windows SmartScreen may ask for confirmation (**More info → Run anyway**).

Windows 10 or 11 (x64). The Microsoft Edge WebView2 runtime is part of current Windows; the installer
fetches it if it is missing.

The [user manual](docs/manual/README.md) (English and Czech) explains every screen.

## Privacy and security

- No accounts, no analytics, no telemetry. Settings stay on your computer. See [PRIVACY.md](PRIVACY.md).
- Update checks are **off until you turn them on**; they are anonymous HTTPS requests to GitHub. No token or API key.
- Every package is verified against the SHA-256 GitHub publishes for it before it is unpacked; archives are
  checked for unsafe paths. See [SECURITY.md](SECURITY.md) for details and how to report a vulnerability.
- The interface loads nothing from the internet (strict Content Security Policy, bundled fonts).
- Projects (CDE) use no network at all. Imported BCF, CSV and preset files are treated as untrusted: size
  and ratio limits, no XML entities, no paths outside the project, formula-safe CSV export.

## Standards and compliance

The [compliance and standards audit](docs/compliance/AUDIT.md) ([česky](docs/compliance/AUDIT.cs.md))
reviews the launcher against EU and Czech law (CRA, PLD, Act 264/2025 Sb., GDPR, accessibility, AI Act,
copyright, trademarks, building and BIM law) and against ISO 19650, BCF, IFC 4.3, ISO/IEC 27001 and
EN 50716, with confidence levels and open points. Projects (CDE) are aligned with ISO 19650, not certified.

COYPU is not affiliated with or endorsed by the OpenStreetMap Foundation, buildingSMART International,
ČÚZK or Správa železnic; their names are used only to describe data sources and compatibility.

## Build from source

Requirements: Node.js 24, Rust (stable, via rustup) and the Tauri 2 prerequisites for your system
(on Windows: Microsoft C++ Build Tools and WebView2).

```powershell
npm ci
npm run tauri dev        # run with live reload
npm test                 # translations, content checks
cd src-tauri; cargo test # back end: downloads, verification, unpacking, previews
npm run tauri build      # Windows installer in src-tauri/target/release/bundle/nsis
```

| Path | Contents |
|---|---|
| `src-tauri/src/` | Rust back end: GitHub releases (`github.rs`), verified install and rollback (`install.rs`), file previews (`preview.rs`), workspace and folders (`workspace.rs`), starting tools (`launch.rs`) |
| `src-tauri/src/cde/` | Projects (CDE): records and state moves (`store.rs`), naming rules (`naming.rs`), BCF 2.1/3.0 (`bcf.rs`), CSV (`table.rs`), bounded XML parser (`xml.rs`), hash-chained log (`audit.rs`) |
| `src-tauri/presets/` | Built-in CDE presets (JSON) |
| `src-tauri/catalog.json` | The tool catalogue: repositories, release asset names, how each tool starts |
| `src/` | TypeScript interface; `src/views/` one file per screen, `src/hero/` the animated network |
| `src/i18n/` | Czech, English and German texts (`en.ts` is the reference; a test keeps the three in step) |
| `src/content/` | Academy articles, glossary and guides |
| `docs/manual/` | User manual, English and Czech |

Releases are built by GitHub Actions from a `v*.*.*` tag and published with a `SHA256SUMS` file.

## Licence

MIT — see [LICENSE](LICENSE). Third-party components and data: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
The engineering results of the COYPU tools must be checked by a qualified person.

---

<a id="cesky"></a>

# COYPU Launcher (česky)

Jedna aplikace pro celý železniční řetězec COYPU: nástroje **instaluje a aktualizuje**, **spouští** je,
**předává mezi nimi soubory** s vestavěným náhledem, **návody krok za krokem** provede cestou od
OpenStreetMap k mapě cestovních dob a 3D modelu, v **Akademii** vysvětluje železniční inženýrství,
na kterém nástroje stojí, a v části **Předpisy a normy** odkazuje na hlavní zákony, normy a předpisy. Česky, anglicky a německy.

**Projekty (CDE)** jsou malé společné datové prostředí na vašem počítači: dohodnuté složky a názvy
kontejnerů, plán předávání se stavy informací podle ISO 19650 (rozpracováno, sdíleno, publikováno,
archivováno) a připomínky vyměňované ve formátu **BCF 3.0**. Šablony (ISO 19650 / britská národní příloha,
železniční projekt v ČR, jednoduchá) lze upravovat, importovat a sdílet jako JSON. Vše zůstává ve složce projektu.

![Projekty: plán předávání](docs/manual/img/cs/22-projects-plan.png)

![Úvodní obrazovka COYPU Launcheru](docs/manual/img/cs/01-home.png)

| Nástroj | Co dělá | V launcheru |
|---|---|---|
| **COYPU Feeder** | železniční trať z OpenStreetMap → spojitá osa (C1), export do LandXML 1.2 | instalace, aktualizace, spuštění |
| **COYPU** | převýšení, dovolené rychlosti a simulace jízdních dob; projekty `.coypu` | instalace, aktualizace, spuštění |
| **COYPU Karto** | mapy cestovních dob po české síti (PDF, PNG, HTML) | instalace, aktualizace, spuštění; „Přidat do COYPU Karto“ |
| **COYPU Builder** | 3D model, návrh osy (PI/VPI) a export LandXML; IFC 4.3 se připravuje — ve vývoji | spuštění ze zdrojového kódu; „Otevřít v COYPU Builder“ |
| **COYPU Designer** | návrh a posouzení železničního spodku | ohlášen, zatím není k dispozici |
| **TrackDesignUtility** | doprovodný nástroj: dotčené pozemky z katastru nemovitostí | instalace, aktualizace, spuštění |

Repozitáře, které zatím nejsou veřejné, launcher takto označí; balíček, který jste dostali, nainstalujete
přes **Nainstalovat ze staženého souboru…**.

## Instalace

1. Stáhněte `COYPU-Launcher-<verze>-setup-x64.exe` a `SHA256SUMS` z
   [Releases](https://github.com/surovskyjk/COYPU_Launcher/releases).
2. Doporučeno — porovnejte kontrolní součet v PowerShellu:
   `Get-FileHash .\COYPU-Launcher-<verze>-setup-x64.exe -Algorithm SHA256`
3. Spusťte instalátor. Instaluje jen pro aktuálního uživatele a nepotřebuje práva správce. Instalátor zatím
   není digitálně podepsaný, Windows SmartScreen se proto může zeptat (**Další informace → Přesto spustit**).

Windows 10 nebo 11 (x64). Microsoft Edge WebView2 je součástí aktuálních Windows; pokud chybí, instalátor ho stáhne.

[Uživatelská příručka](docs/manual/README.md) (česky a anglicky) popisuje všechny obrazovky.

## Soukromí a bezpečnost

- Žádné účty, analytika ani telemetrie. Nastavení zůstává ve vašem počítači. Viz [PRIVACY.md](PRIVACY.md).
- Kontrola aktualizací je **vypnutá, dokud ji nezapnete**; jde o anonymní požadavky HTTPS na GitHub, bez tokenu a klíčů.
- Každý balíček se před rozbalením ověří proti kontrolnímu součtu SHA-256, který GitHub zveřejňuje; archivy se
  kontrolují na nebezpečné cesty. Podrobnosti a hlášení zranitelností: [SECURITY.md](SECURITY.md).
- Rozhraní nic nenačítá z internetu (přísná Content Security Policy, písma jsou součástí aplikace).
- Projekty (CDE) síť vůbec nepoužívají. Importované soubory BCF, CSV a šablony se považují za nedůvěryhodné:
  limity velikosti a komprese, žádné entity XML, žádné cesty mimo projekt, export CSV chráněný proti vzorcům.

## Normy a soulad s předpisy

[Audit souladu s právem a normami](docs/compliance/AUDIT.cs.md) ([English](docs/compliance/AUDIT.md))
posuzuje launcher podle práva EU a ČR (CRA, směrnice o odpovědnosti za výrobky, zákon č. 264/2025 Sb.,
GDPR, přístupnost, AI Act, autorské právo, ochranné známky, stavební právo a BIM) a podle ISO 19650, BCF,
IFC 4.3, ISO/IEC 27001 a EN 50716, s úrovněmi jistoty a otevřenými body. Projekty (CDE) jsou v souladu
s postupy ISO 19650, nejsou certifikované.

COYPU není spojeno s OpenStreetMap Foundation, buildingSMART International, ČÚZK ani Správou železnic,
ani jimi schváleno; jejich názvy slouží jen k popisu zdrojů dat a kompatibility.

## Sestavení ze zdrojového kódu

Viz anglický oddíl [Build from source](#build-from-source) — příkazy jsou stejné.

## Licence

MIT — viz [LICENSE](LICENSE). Komponenty a data třetích stran: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Inženýrské výsledky nástrojů COYPU musí zkontrolovat kvalifikovaná osoba.
