# COYPU Launcher

*[Česká verze níže](#cesky)*

> [!IMPORTANT]
> **In development.** COYPU Launcher is still in development. Functions, files and results may change. A qualified person must check the results before they are used.
>
> **Ve vývoji.** COYPU Launcher je stále ve vývoji. Funkce, soubory i výsledky se mohou změnit. Výsledky musí před použitím zkontrolovat kvalifikovaná osoba.
>
> **In Entwicklung.** COYPU Launcher ist noch in Entwicklung. Funktionen, Dateien und Ergebnisse können sich ändern. Eine qualifizierte Person muss die Ergebnisse prüfen, bevor sie verwendet werden.

One desktop app for the whole COYPU railway toolchain: it **installs and updates** the tools, **starts** them,
**passes files between them** with built-in previews, keeps the files of a **project** with states, revisions and
a history, walks you through the chain from OpenStreetMap to
a running-time map and a 3D model with **step-by-step guides**, and teaches the railway engineering behind it
in the **Academy**. Czech, English and German.

![COYPU Launcher home screen](docs/manual/img/en/01-home.png)

| Tool | What it does | State | In the Launcher |
|---|---|---|---|
| **COYPU Feeder** | OpenStreetMap railway line → C1-continuous alignment, exported as LandXML 1.2 | In development | install, update, start |
| **COYPU Speed** | Cant, permitted speeds and running-time simulation; `.coypu` projects | In development | install, update, start |
| **COYPU Karto** | Running-time maps of the Czech network (PDF, PNG, HTML) | In development | install, update, start; “Add to COYPU Karto” |
| **COYPU Builder** | 3D model and open BIM (IFC 4.3) | In development | start from a source checkout; “Open in COYPU Builder” |
| **COYPU Designer** | Railway substructure and superstructure | In development | announced, no program to download yet |
| **COYPU Cadastre** | Check beside the model: affected land parcels from the Czech cadastre | In development | install, update, start |

**Projects** supports work by ISO 19650 on your own computer or a shared folder, without a server or an account: files
are work in progress, shared, published or archived, each with a revision, a check, an approval and a SHA-256, and the
Launcher shows what is out of date. Revisions are handed over with a list and checksums; you send them yourself. See the
[manual](docs/manual/en/08-projects.md) and the [design](docs/design/project-cde.md).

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
- Every downloaded package is verified against the SHA-256 GitHub publishes for it before it is unpacked; archives are
  checked for unsafe paths. See [SECURITY.md](SECURITY.md) for details and how to report a vulnerability.
- The interface loads nothing from the internet (strict Content Security Policy; the font is part of the app).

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
| `src-tauri/src/` | Rust back end: GitHub releases (`github.rs`), verified install and rollback (`install.rs`), file previews (`preview.rs`), workspace and folders (`workspace.rs`), starting tools (`launch.rs`), whether another program still runs (`process.rs`), projects (`project/`), a small read-only SQLite reader for `.coypub` (`sqlite.rs`) |
| `src-tauri/catalog.json` | The tool catalogue: repositories, release asset names, how each tool starts |
| `src/` | TypeScript interface; `src/views/` one file per screen, `src/map.ts` the railway map, `src/own-lines.ts` the lines of the projects, `src/styles/main.css` the layout |
| `src/data/` | Lines and stations of the railway map, from OpenStreetMap; [how they were made](src/data/README.md) |
| `src/coypu/` | Colours, font, icons and logo, copied from the [COYPU design manual](https://github.com/surovskyjk/COYPU_UI); do not edit them here |
| `src/i18n/` | Czech, English and German texts (`en.ts` is the reference; a test keeps the three in step) |
| `src/content/` | Academy articles, glossary and guides |
| `docs/manual/` | User manual, English and Czech |
| `docs/design/` | Design of the projects and of the interface |

Releases come from two runs of the [Release](.github/workflows/release.yml) workflow on `main`. The first run gets only the
version: it builds the installer and keeps it with the run for 30 days, so that it can be tested. The second run also gets the
number of the first one and publishes exactly that installer, with a `SHA256SUMS` file.

## Licence

MIT — see [LICENSE](LICENSE). The data of the railway map are © OpenStreetMap contributors under the
[Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Third-party components and data:
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
The engineering results of the COYPU tools must be checked by a qualified person.

---

<a id="cesky"></a>

# COYPU Launcher (česky)

Jedna aplikace pro celý železniční řetězec COYPU: nástroje **instaluje a aktualizuje**, **spouští** je,
**předává mezi nimi soubory** s vestavěným náhledem, vede soubory **projektu** se stavy, revizemi a historií, **návody krok za krokem** provede cestou od
OpenStreetMap k mapě cestovních dob a 3D modelu a v **Akademii** vysvětluje železniční inženýrství,
na kterém nástroje stojí. Česky, anglicky a německy.

![Úvodní obrazovka COYPU Launcheru](docs/manual/img/cs/01-home.png)

| Nástroj | Co dělá | Stav | V Launcheru |
|---|---|---|---|
| **COYPU Feeder** | železniční trať z OpenStreetMap → spojitá osa (C1), export do LandXML 1.2 | Ve vývoji | instalace, aktualizace, spuštění |
| **COYPU Speed** | převýšení, dovolené rychlosti a simulace jízdních dob; projekty `.coypu` | Ve vývoji | instalace, aktualizace, spuštění |
| **COYPU Karto** | mapy cestovních dob po české síti (PDF, PNG, HTML) | Ve vývoji | instalace, aktualizace, spuštění; „Přidat do COYPU Karto“ |
| **COYPU Builder** | 3D model a otevřený BIM (IFC 4.3) | Ve vývoji | spuštění ze zdrojového kódu; „Otevřít v COYPU Builder“ |
| **COYPU Designer** | železniční spodek a svršek | Ve vývoji | ohlášen, program ke stažení zatím není |
| **COYPU Cadastre** | kontrola vedle modelu: dotčené pozemky z katastru nemovitostí | Ve vývoji | instalace, aktualizace, spuštění |

**Projekty** podporují práci podle ISO 19650 ve vašem počítači nebo ve sdílené složce, bez serveru a bez účtu: soubory
jsou rozpracované, sdílené, publikované nebo archivované, každý s revizí, kontrolou, schválením a SHA-256, a Launcher
ukáže, co není aktuální. Revize předáváte se seznamem a kontrolními součty; odesíláte je sami. Viz [příručka](docs/manual/cs/08-projects.md) a [návrh](docs/design/project-cde.md) (anglicky).

Repozitáře, které zatím nejsou veřejné, Launcher takto označí; balíček, který jste dostali, nainstalujete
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
- Každý stažený balíček se před rozbalením ověří proti kontrolnímu součtu SHA-256, který GitHub zveřejňuje; archivy se
  kontrolují na nebezpečné cesty. Podrobnosti a hlášení zranitelností: [SECURITY.md](SECURITY.md).
- Rozhraní nic nenačítá z internetu (přísná Content Security Policy, písmo je součástí aplikace).

## Sestavení ze zdrojového kódu

Viz anglický oddíl [Build from source](#build-from-source) — příkazy jsou stejné.

## Licence

MIT — viz [LICENSE](LICENSE). Data železniční mapy jsou © přispěvatelé OpenStreetMap pod licencí
[Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Komponenty a data třetích stran:
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
Inženýrské výsledky nástrojů COYPU musí zkontrolovat kvalifikovaná osoba.
