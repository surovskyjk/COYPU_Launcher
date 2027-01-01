# 7 Řešení potíží

[Obsah](index.md) · Předchozí: [Nastavení a soukromí](06-settings-and-privacy.md) · Další: [Projekty](08-projects.md)

Když se něco nepovede, Launcher to napíše červeně nad obrazovku, v otevřeném dialogu nad jeho tlačítka. Hlášení zůstane,
dokud ho nezavřete nebo neodejdete na jinou obrazovku. Co Launcher právě dělá nebo dokončil, píše ve stavovém řádku dole.

## Instalace a spuštění Launcheru

**Systém Windows ochránil váš počítač.** Instalátor zatím není digitálně podepsaný. Ověřte soubor podle
`SHA256SUMS` (viz [Instalace](01-installation.md#stažení-a-kontrola-instalátoru)) a klikněte na **Další
informace → Přesto spustit**.

**Instalace WebView2 se nezdařila. Aplikace bez něj nemůže běžet.** Instalátor nedokázal stáhnout Microsoft
Edge WebView2 Runtime. Zkontrolujte připojení k internetu a spusťte instalátor znovu, případně nejprve
nainstalujte WebView2 Runtime z webu Microsoftu.

**Launcher ukáže jen svůj název a chybové hlášení.** Nepodařilo se mu přečíst nebo vytvořit své složky,
například proto, že složka `Dokumenty` je přesměrovaná na nedostupnou síťovou jednotku. Ověřte, že
`%APPDATA%`, `%LOCALAPPDATA%` i pracovní složka jsou dostupné, a spusťte ho znovu. (Poškozený soubor nastavení
příčinou není: Launcher ho pak ignoruje a spustí se jako poprvé.)

## Kontrola aktualizací

| Hlášení | Co dělat |
|---|---|
| **Nelze se připojit. Zkontrolujte připojení k internetu.** / **Vypršel časový limit spojení.** | Zkontrolujte připojení, proxy nebo bránu firewall, která blokuje `api.github.com`. |
| **GitHub teď další dotazy bez přihlášení nepřijímá. Zkuste to za hodinu.** | GitHub povoluje z jedné IP adresy (kterou může sdílet například celá kancelář) jen omezený počet dotazů bez přihlášení za hodinu. Počkejte nejvýše hodinu. |
| **Program zatím není veřejný, nelze ho stáhnout.** | Nástroj zatím nelze stáhnout. Balíček, který jste dostali, nainstalujte přes **Nainstalovat ze staženého souboru…**. |
| **GitHub odpověděl chybou (…).** | Dočasný problém na straně GitHubu. Zkuste to později. |

## Instalace a aktualizace nástrojů

| Hlášení | Co dělat |
|---|---|
| **Kontrolní součet nesouhlasí. Balíček nebyl nainstalován.** | Stažený soubor se cestou poškodil nebo změnil; Launcher ho smazal. Instalujte znovu. Opakuje-li se to, nahlaste to (viz níže). |
| **Vydání nezveřejňuje kontrolní součet tohoto balíčku, nelze jej ověřit.** | GitHub pro soubor nezveřejňuje kontrolní součet a vydání nemá `SHA256SUMS`, Launcher ho proto nestáhne. Požádejte autora nástroje o zveřejnění součtů, nebo balíček stáhněte ze stránky vydání a použijte **Nainstalovat ze staženého souboru…**, pokud mu důvěřujete. |
| **Stahování nebylo úplné. Zkuste to znovu.** | Zkuste to znovu; Launcher začne stahovat od začátku. |
| **Balíček by zapisoval mimo svou složku, proto byl odmítnut.** | Archiv se pokusil zapisovat mimo svou složku. Nepoužívejte ho a nahlaste to. |
| **Tento soubor není balíčkem tohoto nástroje (…).** | Vybrali jste balíček jiného nástroje nebo jiný druh souboru. |
| **Vydání neobsahuje balíček pro Windows.** | Nejnovější vydání nemá soubor, který Launcher rozpozná. Počkejte na další vydání nebo balíček nainstalujte ručně. |
| **Nejprve nástroj ukončete.** | Nástroj nebo jeho starší verze běží, nebo je v jeho složce otevřené okno konzole. Nástroj zůstal beze změny. Ukončete ho (u COYPU Karto a COYPU Cadastre zavřete jejich okno konzole) a zkuste to znovu. |
| **Zvolte jinou složku. Ve složce nástrojů a ve složce stažených balíčků Launcher maže soubory, …** | Pracovní složka by ležela ve složce nástrojů, nebo jedna z nich ve složce stažených balíčků. Zvolte pro nástroje samostatnou prázdnou složku. Stejná zpráva se objeví, když projekt zakládáte v mezipaměti stahování nebo ve složce nainstalované verze. |
| **Pro tento nástroj ještě běží jiná operace.** | Počkejte, až se dokončí probíhající instalace. |
| **Program nebyl v instalační složce nalezen. Nainstalujte nástroj znovu.** | Instalace není úplná, například když antivirový program odstranil soubor. Nástroj odinstalujte a nainstalujte znovu. |

## Spouštění nástrojů a otevírání souborů

**Nástroj se nepodařilo spustit: …** — hlášení uvádí důvod. Častá příčina: antivirový program zablokoval
program nebo byla instalační složka přesunuta. Nainstalujte nástroj znovu.

**Nejprve v Nastavení zvolte složku se zdrojovým kódem.** — COYPU Builder potřebuje složku se zdrojovým kódem
(viz [Úvod a nástroje](02-home-and-tools.md#coypu-builder-ze-zdrojového-kódu)), nebo zvolená složka není
repozitářem COYPU Builder.

**Tento Builder ještě neumí otevřít projekt jen pro čtení…** — starší Builder by projekt otevřel k úpravám, proto ho
Launcher nespustí. Aktualizujte zdrojový kód podle příručky Builderu (`git pull` a kroky po něm).

**COYPU Builder do minuty nesdělil svou verzi.** — Builder před odpovědí načte celý svůj backend a poprvé po přípravě to trvá
nejdéle. Zkuste to znovu.

**COYPU Builder nesdělil svou verzi.** — jeho backend neběží. Zopakujte krok příručky Builderu, který ho připraví.

**Z bezpečnostních důvodů Launcher tento typ souboru neotevírá.** — Launcher otevírá ve výchozím programu jen
dokumenty a data, nikdy programy ani skripty. Pokud souboru důvěřujete, otevřete ho v Průzkumníku Windows.

**Tato adresa není na seznamu stránek povolených Launcherem.** — Launcher otevírá odkazy jen na známé stránky
(GitHub, zdroje Akademie). Pokud adrese důvěřujete, zkopírujte ji do prohlížeče.

**Do COYPU Karto lze přidat jen projekty COYPU Speed (.coypu).** — COYPU Karto čte jen projekty `.coypu`.

**Nový soubor z nástroje se na obrazovce Soubory neobjeví.** Klikněte na **Načíst znovu**. Seznam ukazuje jen
soubory uvnitř pracovní složky; ukládejte a exportujte do jejích podsložek, nebo soubor otevřete přes
**Otevřít soubor…**.

**COYPU Karto nezobrazí přidanou trať.** Projekt musí obsahovat data pro COYPU Karto: náhled musí uvádět
**Obsahuje data pro COYPU Karto**. Pokud ne, otevřete projekt v COYPU Speed, proveďte výpočet a znovu ho uložte. Pak
v COYPU Karto data znovu načtěte.

## Projekty

| Hlášení | Co dělat |
|---|---|
| **Tato složka není složkou projektu (…).** | Vyberte složku, ve které je `coypu-project.json`, ne složku nad ní nebo pod ní. |
| **Mezitím to někdo změnil. Teď vidíte nejnovější stav; zkuste to prosím znovu.** | Podívejte se na nový stav a změnu zopakujte. |
| **Dva lidé změnili tento soubor ve stejnou chvíli** | Vyberte změnu, která platí (viz [Projekty](08-projects.md#spolupráce-v-jedné-složce)). |
| **Historie není úplná (…).** | Složka se nejspíš ještě synchronizuje. Počkejte a klikněte na **Obnovit**. Pokud hlášení zůstane, vraťte složku `history` ze zálohy. |
| **Historie je poškozená (…)** | Soubor ve složce `history` byl změněn. Vraťte ho ze zálohy. Do té doby Launcher změny odmítá. |
| **Soubory, které neodpovídají historii** | Zaznamenaný soubor někdo změnil nebo smazal mimo Launcher. Vraťte ho ze zálohy. |

## Nahlášení problému

Problémy Launcheru hlaste jako issue v [repozitáři COYPU Launcheru](https://github.com/surovskyjk/COYPU_Launcher/issues),
problémy nástroje v repozitáři daného nástroje. Popište, co jste udělali, co jste očekávali a co se stalo,
a uveďte verzi Launcheru (vpravo dole) a verzi Windows.

Než přiložíte snímek obrazovky nebo soubor, odstraňte z něj, co byste nezveřejnili: cesty ke složkám s vaším
uživatelským jménem, data projektu, osobní údaje. Issues jsou veřejné.

Bezpečnostní zranitelnost hlaste neveřejně, jak popisuje [SECURITY.md](../../../SECURITY.md) — nikdy ve
veřejném issue.
