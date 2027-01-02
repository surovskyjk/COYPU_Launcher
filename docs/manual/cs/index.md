# COYPU Launcher — uživatelská příručka

[English](../en/index.md) · [Výběr jazyka](../README.md)

## Co je COYPU Launcher

COYPU Launcher je jedna desktopová aplikace pro celý řetězec nástrojů COYPU. Launcher:

- **instaluje a aktualizuje** nástroje COYPU z jejich vydání na GitHubu, každý balíček ověří proti
  kontrolnímu součtu SHA-256, který GitHub zveřejňuje, a ponechává předchozí verzi pro návrat;
- nástroje **spouští** a ukazuje, které z nich běží;
- zobrazuje **náhledy** souborů, které si nástroje předávají (osy v LandXML, projekty COYPU Speed, projekty
  COYPU Feeder, tabulky, obrázky), a **posílá je dál**: projekt COYPU Speed do COYPU Karto, osu do COYPU Builder;
- spravuje jednu **pracovní složku**, kde se potkávají vstupy a výstupy všech nástrojů;
- uchovává soubory **projektu** v jedné složce se stavy, revizemi a historií; podporuje práci podle ISO 19650,
  bez serveru a bez účtu;
- provází řetězcem **návody krok za krokem**;
- v **Akademii** vysvětluje železniční inženýrství, na kterém nástroje stojí: články, česko-anglicko-německý
  slovník, příručky všech nástrojů a přehled zdrojů.

Rozhraní je **česky, anglicky a německy**.

## Nástroje COYPU

Všechny nástroje i Launcher jsou ve vývoji: funkce, soubory i výsledky se mohou změnit.

| Nástroj | Co dělá | Stav v Launcheru |
|---|---|---|
| **COYPU Feeder** | Z trati v OpenStreetMap proloží spojitou osu; exportuje LandXML 1.2. | instalace, aktualizace, spuštění |
| **COYPU Speed** | Převýšení, dovolené rychlosti a simulace jízdních dob; ukládá projekty `.coypu`. | instalace, aktualizace, spuštění |
| **COYPU Karto** | Z projektů `.coypu` kreslí mapy jízdních dob po české síti. | instalace, aktualizace, spuštění |
| **COYPU Builder** | 3D model a otevřený BIM (IFC 4.3). | spuštění ze zdrojového kódu |
| **COYPU Designer** | Železniční spodek a svršek. | ohlášen, program ke stažení zatím není |
| **COYPU Cadastre** | Kontrola vedle modelu: pozemky katastru nemovitostí dotčené stavbou. | instalace, aktualizace, spuštění |

Nástroj, který zatím není veřejný, je označen **Zatím neveřejné**. Pokud jste jeho balíček
dostali, nainstalujete jej přes **Nainstalovat ze staženého souboru…** (viz [Úvod a nástroje](02-home-and-tools.md)).

Složky a soubory si ponechávají dřívější názvy, aby nic uloženého nepřestalo fungovat: COYPU Speed je program
`COYPU.exe` a složka `COYPU`, COYPU Cadastre je program `TrackDesignUtility.exe` a složka `TrackDesignUtility`.

## O této příručce

Text cituje **české** popisky přesně tak, jak je ukazuje české rozhraní; anglická příručka cituje anglické.
Snímky obrazovky vznikly s ukázkovými daty (testovací projekt trati 092 Kralupy nad Vltavou – Neratovice).
Ukazují cesty ke složkám testovacího počítače; ve Windows vypadají vaše cesty jako
`C:\Users\<vaše jméno>\Documents\COYPU`.

## Obsah

1. [Instalace](01-installation.md) — požadavky, stažení a kontrolní součet, první spuštění, kde Launcher
   ukládá svá data, aktualizace a odebrání Launcheru
2. [Úvod a nástroje](02-home-and-tools.md) — úvodní obrazovka, instalace, aktualizace, spuštění
   a odinstalace nástrojů, instalace ze souboru, návrat k předchozí verzi, COYPU Builder ze zdrojového kódu
3. [Soubory](03-files.md) — náhledy os, projektů a tabulek, předání souborů do COYPU Karto a COYPU Builder
4. [Návody a Akademie](04-guides-and-academy.md) — návody krok za krokem, články, slovník, příručky a zdroje
5. [Data a složky](05-data-and-folders.md) — pracovní složka a její podsložky, nainstalované nástroje, data
   nástrojů, stažené balíčky
6. [Nastavení a soukromí](06-settings-and-privacy.md) — jazyk, aktualizace, motiv, animace, odstranění dat
   Launcheru, ochrana soukromí a soulad s předpisy
7. [Řešení potíží](07-troubleshooting.md) — hlášení a co s nimi, jak nahlásit problém
8. [Projekty](08-projects.md) — projekt jako složka: stavy, revize, kontrola a schválení, historie, spolupráce,
   co není aktuální

## Důležité

Launcher nástroje instaluje a spouští; jejich inženýrské výsledky nekontroluje. Výsledky nástrojů COYPU musí
zkontrolovat kvalifikovaná osoba podle platných norem a předpisů.
