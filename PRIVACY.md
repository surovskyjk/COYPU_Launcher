# Privacy notice — COYPU Launcher

*Česká verze níže.*

COYPU Launcher is a desktop program that runs on your computer. It is designed so that **no personal data
is processed by its authors**: it has no user accounts, no analytics, no telemetry, no advertising and no
crash reporting.

## What the launcher stores, and where

Only on your computer, in your user profile:

| What | Where (Windows) |
|---|---|
| Settings (language, workspace folder, update preference, guide progress, an optional source-checkout folder) | `%APPDATA%\COYPU Launcher\settings.json` |
| List of installed tools and their checksums | `%LOCALAPPDATA%\COYPU Launcher\installed.json` |
| Cached release information from GitHub | `%LOCALAPPDATA%\COYPU Launcher\releases.json` |
| Downloaded packages (temporary) and installed tools | `%LOCALAPPDATA%\COYPU Launcher\Downloads`, `…\Tools` |
| Working data of the embedded web view | `%LOCALAPPDATA%\io.github.surovskyjk.coypu-launcher` |

Your workspace (by default `Documents\COYPU`) belongs to you. The launcher creates its folders and copies a
project into the COYPU Karto data folder when you ask it to; it never deletes or uploads anything there.

You can delete this data at any time in **Settings → Remove launcher data**; tick the box there to remove the installed
tools and their list too. The uninstaller removes the program and, if you tick **Delete the application data**, the
data of the web view. It leaves everything else in place.

## Network access

The launcher connects to the internet only to check for and download releases of the COYPU tools:

- `api.github.com` — release information (anonymous HTTPS requests, no token);
- `github.com` and GitHub's download storage (`objects.githubusercontent.com`, `release-assets.githubusercontent.com`) — the packages.

**Automatic checks are off until you turn them on.** Like every web server, GitHub receives your IP address
and the launcher's name and version (User-Agent). GitHub's own privacy statement applies to those requests.
Links you open (manuals, Academy sources) open in your web browser, only for an allowlisted set of sites.

The web interface inside the launcher loads nothing from the internet: fonts, pictures and texts are part of
the application, and a strict Content Security Policy blocks any other source. The launcher stores no cookies
or similar identifiers beyond what the embedded web view needs to work.

**Microsoft Edge WebView2** draws the launcher's window. It is a component of Windows, not of the launcher, and can send
diagnostic data and reports about its own crashes to Microsoft. What it sends beyond the required data depends on
**Settings → Privacy & security → Diagnostics & feedback** in Windows, and Microsoft's privacy statement applies
([details](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy)). The launcher does not
receive this data.

## Legal basis and your rights

Because the launcher does not process personal data on behalf of its authors, there is no controller–user
data flow under the GDPR (Regulation (EU) 2016/679) or Czech Act No. 110/2019 Coll. The design follows
data protection by design and by default (Art. 25 GDPR). The tools you start through the launcher are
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
| Nastavení (jazyk, složka pracovního prostoru, volba aktualizací, postup v návodech, případná složka se zdrojovým kódem) | `%APPDATA%\COYPU Launcher\settings.json` |
| Seznam nainstalovaných nástrojů a jejich kontrolních součtů | `%LOCALAPPDATA%\COYPU Launcher\installed.json` |
| Uložené informace o vydáních z GitHubu | `%LOCALAPPDATA%\COYPU Launcher\releases.json` |
| Stažené balíčky (dočasně) a nainstalované nástroje | `%LOCALAPPDATA%\COYPU Launcher\Downloads`, `…\Tools` |
| Pracovní data vestavěného webového zobrazení | `%LOCALAPPDATA%\io.github.surovskyjk.coypu-launcher` |

Pracovní prostor (výchozí `Dokumenty\COYPU`) patří vám. Launcher v něm vytváří složky a na vaši žádost
zkopíruje projekt do datové složky COYPU Karto; nikdy v něm nic nemaže ani neodesílá.

Tato data můžete kdykoli smazat v **Nastavení → Odstranit data launcheru**; zaškrtnutím políčka tam odeberete
i nainstalované nástroje a jejich seznam. Odinstalátor odebere program a po zaškrtnutí **Smazat data aplikace** také data
webového zobrazení. Vše ostatní nechá na místě.

## Přístup k síti

Launcher se připojuje k internetu jen kvůli kontrole a stažení vydání nástrojů COYPU:

- `api.github.com` — informace o vydáních (anonymní požadavky HTTPS, bez tokenu);
- `github.com` a úložiště stahování GitHubu (`objects.githubusercontent.com`, `release-assets.githubusercontent.com`) — balíčky.

**Automatická kontrola je vypnutá, dokud ji nezapnete.** Jako každý webový server dostává GitHub vaši
IP adresu a název a verzi launcheru (User-Agent); na tyto požadavky se vztahují zásady ochrany soukromí
GitHubu. Odkazy (příručky, zdroje Akademie) se otevírají ve vašem prohlížeči, a to jen pro povolený seznam webů.

Webové rozhraní launcheru nic nenačítá z internetu: písma, obrázky a texty jsou součástí aplikace a přísná
Content Security Policy blokuje jakýkoli jiný zdroj. Launcher neukládá cookies ani podobné identifikátory
nad rámec toho, co vestavěné webové zobrazení nezbytně potřebuje.

**Microsoft Edge WebView2** vykresluje okno launcheru. Je to součást Windows, ne launcheru, a může Microsoftu posílat
diagnostická data a hlášení o vlastních pádech. Co odešle nad rámec povinných dat, určuje v systému Windows
**Nastavení → Soukromí a zabezpečení → Diagnostika a zpětná vazba**; platí prohlášení Microsoftu o ochraně osobních údajů
([podrobnosti](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy), anglicky). Launcher
tato data nedostává.

## Právní základ a vaše práva

Protože launcher pro své autory nezpracovává osobní údaje, nevzniká tok údajů mezi správcem a uživatelem
podle GDPR (nařízení (EU) 2016/679) ani zákona č. 110/2019 Sb. Návrh vychází z principu ochrany údajů
již od návrhu a standardně (čl. 25 GDPR). Nástroje spouštěné z launcheru jsou samostatné programy s vlastní
dokumentací; zejména TrackDesignUtility může zpracovávat údaje o vlastnících pozemků — viz jeho příručku.

Dotazy k těmto zásadám: založte issue v [repozitáři COYPU_Launcher](https://github.com/surovskyjk/COYPU_Launcher/issues).
Dozorovým úřadem v ČR je Úřad pro ochranu osobních údajů (www.uoou.gov.cz).
