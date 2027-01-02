# 6 Nastavení a soukromí

[Obsah](index.md) · Předchozí: [Data a složky](05-data-and-folders.md) · Další: [Řešení potíží](07-troubleshooting.md)

## Nastavení

![Obrazovka Nastavení](../img/cs/17-settings.png)

Každá změna se uloží okamžitě.

**Vzhled**

- **Jazyk** — Čeština, English nebo Deutsch. Totéž jako **Jazyk** na dolním konci nabídky. Příručky
  nástrojů existují česky a anglicky; při němčině Launcher otevírá anglické příručky.
- **Motiv** — **Podle systému** (výchozí), **Světlý**, **Papír** (teplejší a měkčí), **Tmavý** nebo **Kontrast**.
  Volba podle systému se řídí režimem aplikací ve Windows (**Nastavení → Přizpůsobení → Barvy**) a přepíná mezi
  světlým a tmavým motivem.
- **Barva ovládání** — **Modrá** (výchozí), **Tyrkysová**, **Fialová** nebo **Grafitová**. Označuje, co je vybrané a co
  se dá udělat. Barvy upozornění a chyb se nemění.
- **Barvy grafů** — **Klidné** (výchozí), **Barevné** nebo **Černobílé**. Platí pro situaci a podélný profil na obrazovce
  **Soubory**. Vedle volby jsou čáry pro přímou, přechodnici a oblouk; liší se i tvarem, ne jen barvou.
- **Animace** — **Podle systému** (výchozí), **Omezené** nebo **Vypnuté**. Týká se drobných pohybů rozhraní.

![Úvodní obrazovka v tmavém motivu](../img/cs/01-home-dark.png)

**Aktualizace**

- **Při spuštění Launcheru kontrolovat nová vydání** — ve výchozím stavu vypnuto. Je-li zapnuto, Launcher se
  při každém spuštění zeptá GitHubu na nejnovější vydání. Je-li vypnuto, ptá se jen po kliknutí na
  **Zkontrolovat aktualizace**.
- **Ponechat předchozí verzi každého nástroje pro návrat** — ve výchozím stavu zapnuto. Po aktualizaci zůstane
  verze, ze které jste aktualizovali, nainstalovaná a na obrazovce **Nástroje** se k ní můžete vrátit (**Používat tuto
  verzi**).

**Zdrojový kód COYPU Builder** — složka git repozitáře COYPU Builder, ze které ho Launcher spouští (viz
[Úvod a nástroje](02-home-and-tools.md#coypu-builder-ze-zdrojového-kódu)). **Změnit…** ji vybere, **Zapomenout
složku** vazbu zruší.

**Soukromí** — **Přečíst informace o ochraně soukromí** otevře obrazovku **O aplikaci**.

**Odstranit data Launcheru**

1. Klikněte na **Odstranit data Launcheru…**.
2. Chcete-li odebrat i nástroje, zaškrtněte v dialogu **Odinstalovat také všechny nástroje nainstalované
   Launcherem**.
3. Potvrďte tlačítkem **Odstranit data Launcheru**.

Launcher smaže své nastavení, seznam posledních projektů, uložené informace o vydáních a stažené balíčky
(a pokud jste to zaškrtli, i nainstalované nástroje a jejich seznam) a spustí se jako poprvé. Vaší pracovní složky
ani projektů se nikdy nedotkne, stejně jako dat, která si nástroje ukládají samy. Jedinou výjimku popisují
[Data a složky](05-data-and-folders.md#data-nástrojů): co mají COYPU Speed a COYPU Karto ve své instalaci, odejde
s nástroji. Pokud nástroje zůstanou, Launcher si ponechá i zvolenou složku nástrojů.

## Ochrana soukromí

![Obrazovka O aplikaci s informacemi o ochraně soukromí](../img/cs/18-about.png)

Obrazovka **O aplikaci** nahoře uvádí, že Launcher je stále ve vývoji, a obsahuje úplné informace
o ochraně soukromí. Stručně:

- Autoři Launcheru žádné osobní údaje nedostávají. Launcher nemá účty, analytiku, sledování ani reklamu.
- Používáte-li [Projekty](08-projects.md), zapisují se jména, která zadáte, do složky projektu, kde si je přečte
  každý, kdo k ní má přístup. V historii zůstanou. Jméno účtu Windows ani počítače tam Launcher nezapisuje.
- Na internet se připojuje jen kvůli kontrole a stažení vydání: anonymní dotazy HTTPS na GitHub
  (`api.github.com`, `github.com` a úložiště stahování GitHubu). Jako každý webový server dostává GitHub vaši
  IP adresu; na to se vztahují jeho vlastní zásady ochrany osobních údajů. Launcher neposílá žádný token, klíč
  ani identifikátor.
- Kontrola aktualizací je vypnutá, dokud ji nezapnete.
- Nastavení, seznam nainstalovaných nástrojů a dočasná data se ukládají jen v tomto počítači, ve vašem
  uživatelském profilu. **Odstranit data Launcheru** je smaže.
- Rozhraní Launcheru nic nenačítá z internetu: obrázky, texty i písmo jsou součástí aplikace.
  Vynucuje to přísná Content Security Policy.
- Odkazy se otevírají ve vašem webovém prohlížeči, a to jen na adresy ze seznamu povolených stránek Launcheru.
- Okno Launcheru vykresluje součást Windows Microsoft Edge WebView2. Ta může sama posílat Microsoftu diagnostická
  data a hlášení o pádech; viz informace o ochraně soukromí.

Informace o ochraně soukromí Launcheru jsou také v souboru [PRIVACY.md](../../../PRIVACY.md) v jeho
repozitáři.

### Nástroje

Nástroje, které Launcher instaluje, jsou samostatné programy s vlastním přístupem k síti, popsaným v jejich
příručkách. Dva příklady: COYPU Feeder stahuje data OpenStreetMap z veřejných serverů Overpass
a COYPU Cadastre zpracovává data katastru nemovitostí, která mohou obsahovat osobní údaje vlastníků — jeho
příručka vysvětluje, jak s nimi podle GDPR zacházet.

## Soulad s předpisy

- **Ochrana osobních údajů** — navrženo s minimalizací údajů a ochranou soukromí jako výchozím nastavením podle
  GDPR (nařízení (EU) 2016/679, čl. 25) a zákona č. 110/2019 Sb., o zpracování osobních údajů. Autoři
  Launcheru žádné osobní údaje nezpracovávají; co zadáte, zůstává ve vašich složkách. Za jména dalších lidí
  v projektu odpovídáte vy.
- **Elektronické komunikace** — v zařízení se neukládají cookies ani podobné identifikátory nad rámec toho, co
  aplikace nezbytně potřebuje ke svému chodu (směrnice 2002/58/ES, zákon č. 127/2005 Sb., o elektronických
  komunikacích).
- **Integrita softwaru** — stahuje se jen přes HTTPS; každý stažený balíček se před instalací ověří proti zveřejněnému
  kontrolnímu součtu SHA-256; archivy se kontrolují na nebezpečné cesty; programy se instalují pro
  uživatele, bez práv správce.
- **Přístupnost** — ovládání klávesnicí, viditelné zaměření, dostatečný kontrast a režim omezených animací,
  podle WCAG 2.1 AA v rozsahu, v jakém je to proveditelné.
- **Obsah třetích stran** — licence open-source a uvedení zdrojů mapových dat jsou na obrazovce **O aplikaci**
  a v souboru `THIRD_PARTY_NOTICES.md`. Technické normy jsou pouze citovány, nikdy reprodukovány.

Launcher se poskytuje „tak, jak je“, bez jakékoli záruky, pod licencí MIT. Inženýrské výsledky nástrojů COYPU
musí zkontrolovat kvalifikovaná osoba.

## Ovládání klávesnicí

- **Tab** a **Shift+Tab** přecházejí mezi ovládacími prvky; prvek se zaměřením je orámován.
- První **Tab** na obrazovce nabídne **Přeskočit na obsah**, které přeskočí nabídku.
- **Enter** nebo **mezerník** aktivuje tlačítka a zaškrtávací políčka; **Enter** otevírá odkazy.
- V železniční mapě šipky posouvají mapu, **+** a **−** mění měřítko a **0** ukáže celou síť. **Tab** přejde na tratě
  vašich projektů a **Enter** projekt otevře. Každou jinou trať a stanici najde vyhledávací pole.
- V seznamu souborů a předání **Tab** zastaví jen jednou. Uvnitř se pohybují šipky, **Home** a **End** nebo první
  písmena názvu; **Enter** řádek otevře.
- Příkaz, který teď není k dispozici, je šedý. Lze na něj přejít klávesou **Tab** a nápověda řekne, proč.
- V dialogu, který něco maže, je zaměřené tlačítko **Ponechat**, takže **Enter** nic nesmaže.
- **Esc** zavře dialog a seznam hledání a opustí trať vybranou v mapě.
