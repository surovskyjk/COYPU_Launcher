# Privacy notice — COYPU Launcher

*Česká verze níže.*

COYPU Launcher is a desktop program that runs on your computer. It is designed so that **no personal data
is processed by its authors**: it has no user accounts, no analytics, no telemetry, no advertising and no
crash reporting.

## What the launcher stores, and where

Only on your computer, in your user profile:

| What | Where (Windows) |
|---|---|
| Settings (language, workspace folder, update preference, guide progress, an optional source-checkout folder, the name you give for the history of projects) | `%APPDATA%\COYPU Launcher\settings.json` |
| List of installed tools and their checksums | `%LOCALAPPDATA%\COYPU Launcher\installed.json` |
| Names and folders of the projects you opened last | `%APPDATA%\COYPU Launcher\projects.json` |
| Cached release information from GitHub | `%LOCALAPPDATA%\COYPU Launcher\releases.json` |
| Downloaded packages (temporary) and installed tools | `%LOCALAPPDATA%\COYPU Launcher\Downloads`, `…\Tools` |
| Working data of the embedded web view | `%LOCALAPPDATA%\io.github.surovskyjk.coypu-launcher` |

Your workspace (by default `Documents\COYPU`) belongs to you. The launcher creates its folders and copies a
project into the COYPU Karto data folder when you ask it to; it never deletes or uploads anything there.

**Projects.** When you create or change a project, the launcher writes into the project folder you chose: the copies of
your files, their original file names, what you typed (including names of people who checked, approved or received something), your
name as you gave it, and the time. If the folder is shared, everyone who can read it can read this. The history is only added to, so
a name in it cannot be removed later; initials or a role are enough. The launcher does not write the name of your Windows
account, your computer or the path of the original file. Removing the launcher's data does not touch project folders.

**COYPU Builder.** The **Files** screen shows the recent projects of COYPU Builder. For that the launcher reads the list Builder
keeps in your user profile (`%LOCALAPPDATA%\COYPU Builder\recent-projects.json`): paths, times and project ids. It shows
them on your screen only. It does not store them, send them, write them into a project or change the list.

You can delete the launcher's data at any time in **Settings → Remove launcher data**; tick the box there to remove the
installed tools and their list too. The uninstaller removes the program and, if you tick **Delete the application data**,
the data of the web view. It leaves everything else in place.

## Network access

The launcher connects to the internet only to check for and download releases of the COYPU tools:

- `api.github.com` — release information (anonymous HTTPS requests, no token);
- `github.com` and GitHub's download storage (`objects.githubusercontent.com`, `release-assets.githubusercontent.com`) — the packages.

**Automatic checks are off until you turn them on.** Like every web server, GitHub receives your IP address
and the launcher's name and version (User-Agent). GitHub's own privacy statement applies to those requests.
Links you open (manuals, Academy sources) open in your web browser, only for an allowlisted set of sites.

The web interface inside the launcher loads nothing from the internet: pictures and texts are part of the
application, the fonts are those of Windows, and a strict Content Security Policy blocks any other source. The launcher stores no cookies
or similar identifiers beyond what the embedded web view needs to work.

**Microsoft Edge WebView2** draws the launcher's window. It is a component of Windows, not of the launcher, and can send
diagnostic data and reports about its own crashes to Microsoft. What it sends beyond the required data depends on
**Settings → Privacy & security → Diagnostics & feedback** in Windows, and Microsoft's privacy statement applies
([details](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy)). The launcher does not
receive this data.

## Legal basis and your rights

The authors of the launcher receive no personal data, so there is no controller–user
data flow under the GDPR (Regulation (EU) 2016/679) or Czech Act No. 110/2019 Coll. The design follows
data protection by design and by default (Art. 25 GDPR). If you enter names of other people in a project,
you or your organisation are responsible for them. The tools you start through the launcher are
separate programs with their own documentation; in particular TrackDesignUtility can process data about
owners of land parcels — see its manual.

Questions about this notice: open an issue in the [COYPU_Launcher repository](https://github.com/surovskyjk/COYPU_Launcher/issues).
The Czech supervisory authority is the Úřad pro ochranu osobních údajů (www.uoou.gov.cz).

---

# Zásady ochrany soukromí — COYPU Launcher

COYPU Launcher je program, který běží na vašem počítači. Je navržen tak, aby jeho **autoři nezpracovávali
žádné osobní údaje**: nemá uživatelské účty, analytiku, telemetrii, reklamu ani hlášení pádů.

## Co launcher ukládá a kam

Pouze na váš počítač, do vašeho uživatelského profilu:

| Co | Kam (Windows) |
|---|---|
| Nastavení (jazyk, složka pracovního prostoru, volba aktualizací, postup v návodech, případná složka se zdrojovým kódem, jméno zadané pro historii projektů) | `%APPDATA%\COYPU Launcher\settings.json` |
| Seznam nainstalovaných nástrojů a jejich kontrolních součtů | `%LOCALAPPDATA%\COYPU Launcher\installed.json` |
| Názvy a složky naposledy otevřených projektů | `%APPDATA%\COYPU Launcher\projects.json` |
| Uložené informace o vydáních z GitHubu | `%LOCALAPPDATA%\COYPU Launcher\releases.json` |
| Stažené balíčky (dočasně) a nainstalované nástroje | `%LOCALAPPDATA%\COYPU Launcher\Downloads`, `…\Tools` |
| Pracovní data vestavěného webového zobrazení | `%LOCALAPPDATA%\io.github.surovskyjk.coypu-launcher` |

Pracovní prostor (výchozí `Dokumenty\COYPU`) patří vám. Launcher v něm vytváří složky a na vaši žádost
zkopíruje projekt do datové složky COYPU Karto; nikdy v něm nic nemaže ani neodesílá.

**Projekty.** Když projekt zakládáte nebo měníte, launcher zapisuje do složky projektu, kterou jste zvolili: kopie vašich
souborů, jejich původní názvy, co jste zadali (včetně jmen lidí, kteří něco zkontrolovali, schválili nebo převzali), vaše jméno tak,
jak jste ho uvedli, a čas. Je-li složka sdílená, přečte si to každý, kdo k ní má přístup. Do historie se jen přidává, jméno
z ní proto později nelze odstranit; stačí iniciály nebo role. Jméno účtu Windows, počítače ani cestu k původnímu souboru
launcher nezapisuje. Odstranění dat launcheru se složek projektů nedotkne.

**COYPU Builder.** Obrazovka **Soubory** ukazuje nedávné projekty COYPU Builder. Launcher k tomu čte seznam, který si Builder
vede ve vašem uživatelském profilu (`%LOCALAPPDATA%\COYPU Builder\recent-projects.json`): cesty, časy a identifikátory
projektů. Ukáže je jen na vaší obrazovce. Neukládá je, neodesílá, nezapisuje do projektů a seznam nemění.

Data launcheru můžete kdykoli smazat v **Nastavení → Odstranit data launcheru**; zaškrtnutím políčka tam odeberete
i nainstalované nástroje a jejich seznam. Odinstalátor odebere program a po zaškrtnutí **Smazat data aplikace** také data
webového zobrazení. Vše ostatní nechá na místě.

## Přístup k síti

Launcher se připojuje k internetu jen kvůli kontrole a stažení vydání nástrojů COYPU:

- `api.github.com` — informace o vydáních (anonymní požadavky HTTPS, bez tokenu);
- `github.com` a úložiště stahování GitHubu (`objects.githubusercontent.com`, `release-assets.githubusercontent.com`) — balíčky.

**Automatická kontrola je vypnutá, dokud ji nezapnete.** Jako každý webový server dostává GitHub vaši
IP adresu a název a verzi launcheru (User-Agent); na tyto požadavky se vztahují zásady ochrany soukromí
GitHubu. Odkazy (příručky, zdroje Akademie) se otevírají ve vašem prohlížeči, a to jen pro povolený seznam webů.

Webové rozhraní launcheru nic nenačítá z internetu: obrázky a texty jsou součástí aplikace, písma jsou ta, která mají Windows, a přísná
Content Security Policy blokuje jakýkoli jiný zdroj. Launcher neukládá cookies ani podobné identifikátory
nad rámec toho, co vestavěné webové zobrazení nezbytně potřebuje.

**Microsoft Edge WebView2** vykresluje okno launcheru. Je to součást Windows, ne launcheru, a může Microsoftu posílat
diagnostická data a hlášení o vlastních pádech. Co odešle nad rámec povinných dat, určuje v systému Windows
**Nastavení → Soukromí a zabezpečení → Diagnostika a zpětná vazba**; platí prohlášení Microsoftu o ochraně osobních údajů
([podrobnosti](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy), anglicky). Launcher
tato data nedostává.

## Právní základ a vaše práva

Autoři launcheru žádné osobní údaje nedostávají, nevzniká proto tok údajů mezi správcem a uživatelem
podle GDPR (nařízení (EU) 2016/679) ani zákona č. 110/2019 Sb. Návrh vychází z principu ochrany údajů
již od návrhu a standardně (čl. 25 GDPR). Zadáte-li do projektu jména dalších lidí,
odpovídáte za ně vy nebo vaše organizace. Nástroje spouštěné z launcheru jsou samostatné programy s vlastní
dokumentací; zejména TrackDesignUtility může zpracovávat údaje o vlastnících pozemků — viz jeho příručku.

Dotazy k těmto zásadám: založte issue v [repozitáři COYPU_Launcher](https://github.com/surovskyjk/COYPU_Launcher/issues).
Dozorovým úřadem v ČR je Úřad pro ochranu osobních údajů (www.uoou.gov.cz).
