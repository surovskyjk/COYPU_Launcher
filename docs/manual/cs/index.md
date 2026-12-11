# COYPU Launcher — uživatelská příručka

[English](../en/index.md) · [Výběr jazyka](../README.md)

## Co je COYPU Launcher

COYPU Launcher je jedna desktopová aplikace pro celý řetězec nástrojů COYPU. Launcher:

- **instaluje a aktualizuje** nástroje COYPU z jejich vydání na GitHubu, každý balíček ověří proti
  kontrolnímu součtu SHA-256, který GitHub zveřejňuje, a ponechává předchozí verzi pro návrat;
- nástroje **spouští** a ukazuje, které z nich běží;
- zobrazuje **náhledy** souborů, které si nástroje předávají (osy v LandXML, projekty COYPU, projekty
  COYPU Feeder, tabulky, obrázky), a **posílá je dál**: projekt COYPU do COYPU Karto, osu do COYPU Builder;
- spravuje jednu **pracovní složku**, kde se potkávají vstupy a výstupy všech nástrojů;
- provází řetězcem **návody krok za krokem**;
- v **Akademii** vysvětluje železniční inženýrství, na kterém nástroje stojí: články, česko-anglicko-německý
  slovník, příručky všech nástrojů a přehled zdrojů;
- v části **Předpisy a normy** odkazuje na nejdůležitější české a evropské právní předpisy, technické normy
  a předpisy Správy železnic;
- vede **projekty** v malém místním společném datovém prostředí (CDE): dohodnuté složky a názvy kontejnerů,
  plán předávání se stavy informací podle ISO 19650 a připomínky vyměňované ve formátu BCF.

Rozhraní je **česky, anglicky a německy**.

## Nástroje COYPU

| Nástroj | Co dělá | Stav v launcheru |
|---|---|---|
| **COYPU Feeder** | Z trati v OpenStreetMap proloží spojitou osu; exportuje LandXML 1.2. | instalace, aktualizace, spuštění |
| **COYPU** | Převýšení, dovolené rychlosti a simulace jízdních dob; ukládá projekty `.coypu`. | instalace, aktualizace, spuštění |
| **COYPU Karto** | Z projektů `.coypu` kreslí mapy jízdních dob po české síti. | instalace, aktualizace, spuštění |
| **COYPU Builder** | 3D model na terénu, návrh osy (PI/VPI) a export LandXML; IFC 4.3 se připravuje. Ve vývoji. | spuštění ze zdrojového kódu |
| **COYPU Designer** | Návrh a posouzení železničního spodku. | ohlášen, zatím není k dispozici |
| **TrackDesignUtility** | Doprovodný nástroj: pozemky katastru nemovitostí dotčené stavbou. | instalace, aktualizace, spuštění |

Nástroj, jehož repozitář zatím není veřejný, je označen **Zatím neveřejné**. Pokud jste jeho balíček
dostali, nainstalujete jej přes **Nainstalovat ze staženého souboru…** (viz [Úvod a nástroje](02-home-and-tools.md)).

## O této příručce

Text cituje **české** popisky přesně tak, jak je ukazuje české rozhraní; anglická příručka cituje anglické.
Snímky obrazovky vznikly s ukázkovými daty (testovací projekt trati 092 Kralupy nad Vltavou – Neratovice).
Ukazují cesty ke složkám testovacího počítače; ve Windows vypadají vaše cesty jako
`C:\Users\<vaše jméno>\Documents\COYPU`.

## Obsah

1. [Instalace](01-installation.md) — požadavky, stažení a kontrolní součet, první spuštění, kde launcher
   ukládá svá data, aktualizace a odebrání launcheru
2. [Úvod a nástroje](02-home-and-tools.md) — úvodní obrazovka, instalace, aktualizace, spuštění
   a odinstalace nástrojů, instalace ze souboru, návrat k předchozí verzi, COYPU Builder ze zdrojového kódu
3. [Soubory](03-files.md) — náhledy os, projektů a tabulek, předání souborů do COYPU Karto a COYPU Builder
4. [Návody a Akademie](04-guides-and-academy.md) — návody krok za krokem, články, slovník, příručky, zdroje
   a Předpisy a normy
5. [Data a složky](05-data-and-folders.md) — pracovní složka a její podsložky, nainstalované nástroje, data
   nástrojů, mezipaměť stahování
6. [Nastavení a soukromí](06-settings-and-privacy.md) — jazyk, aktualizace, animace, odstranění dat
   launcheru, ochrana soukromí a soulad s předpisy
7. [Projekty (CDE)](07-projects.md) — místní společné datové prostředí: složky a konvence projektu, plán
   předávání a stavy podle ISO 19650, připomínky v BCF, záznam změn a kontrola integrity, šablony
8. [Řešení potíží](08-troubleshooting.md) — hlášení a co s nimi, jak nahlásit problém

## Důležité

Launcher nástroje instaluje a spouští; jejich inženýrské výsledky nekontroluje. Výsledky nástrojů COYPU musí
zkontrolovat kvalifikovaná osoba podle platných norem a předpisů.
