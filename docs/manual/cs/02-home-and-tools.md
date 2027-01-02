# 2 Úvod a nástroje

[Obsah](index.md) · Předchozí: [Instalace](01-installation.md) · Další: [Soubory](03-files.md)

Nabídka vlevo vede na všechny obrazovky: **Úvod**, **Nástroje**, **Projekty**, **Soubory**, **Návody**, **Akademie**
a **Data a složky**, na jejím dolním konci jsou **Nastavení**, **O aplikaci** a **Jazyk**. V okně užším než 1000 pixelů
zůstanou jen kresby; najeďte na kresbu a ukáže svůj název.

Stavový řádek dole ukazuje, kdy Launcher naposledy ověřil aktualizace, pracovní složku (kliknutím ji otevřete), které
nástroje běží, a vpravo verzi Launcheru s označením **Ve vývoji**; co to znamená, ukáže nápověda po najetí myší.

## Úvodní obrazovka

![Úvodní obrazovka](../img/cs/01-home.png)

### Železniční mapa

Mapa ukazuje železniční tratě v Česku, které jsou v provozu, a modře tratě projektů na tomto počítači. Je součástí
Launcheru a funguje i bez internetu.

- **Všechny tratě** a **Moje tratě** nad mapou volí, co vynikne: celá síť, nebo jen tratě vašich projektů, i těch
  v zahraničí.
- **Hledat trať, stanici nebo projekt** najde trať podle čísla nebo názvu, stanici nebo zastávku a projekt. Diakritika
  není nutná. Vyberte šipkami a klávesou **Enter**, nebo kliknutím.
- **Kliknutí na modrou trať otevře její projekt.** Leží-li na tom místě více projektů, vypíše je panel vpravo.
- Kliknutí na jinou trať ji vyznačí a ukáže její číslo, název a délku v mapě. **Nový projekt…** pak založí projekt
  s názvem této trati. Nic nevznikne dřív, než okno potvrdíte.
- Kolečko myši a tlačítka vpravo nahoře mění měřítko; tažením mapu posunete. Názvy stanic a zastávek se objeví
  po přiblížení.

![Trať bez projektu](../img/cs/02-home-line.png)

Trať projektu se bere z jeho souborů: z osy v LandXML, jinak z projektu COYPU Feeder nebo COYPU Speed. Launcher je jen
čte. Chybí-li trať, panel vpravo řekne proč, například že projekt ještě nemá osu koleje, nebo že souřadnicový systém
souboru Launcher nezná. Zná S-JTSK / Krovak East North (EPSG:5514), UTM na ETRS89 nebo WGS 84 a zeměpisné souřadnice.

Tratě, jejich čísla a stanice pocházejí od © přispěvatelů OpenStreetMap a jsou zjednodušené. Číslo nebo název se může
lišit od nejnovějšího jízdního řádu. **Z této mapy neberte délky ani polohy pro návrh.**

### Naposledy otevřený projekt

Panel vpravo ukazuje projekt, který jste otevřeli naposledy:

- **pás osy**: křivost koleje, pravé oblouky nad čarou a levé pod ní, stanice jako kroužky,
- **cestu od osy k modelu**: **Osa koleje**, **Převýšení, rychlost a jízdní doba** a **3D model**, každý krok s nejnovější
  revizí. Krok, jehož zdroj má novější revizi, je **Neaktuální**. Kliknutím na krok otevřete jeho soubor v projektu,
- **Kontroly vedle modelu**: **Dotčené pozemky** (COYPU Cadastre) a **Spodek a svršek** (COYPU Designer, který zatím
  nevyšel).

**Otevřít projekt** ho otevře, **Jiný projekt…** vede na seznam [projektů](08-projects.md). Níže je návod, který jste
začali. Bez projektu panel nabízí **Nový projekt…**, **Otevřít projekt…** a návod *První kroky*.

### Nástroje

Lišta pod mapou obsahuje nástroje v pořadí, v jakém si předávají data, **Od mapy k modelu**: COYPU Feeder, COYPU Speed,
COYPU Karto a COYPU Builder. **Kontroly vedle modelu** jsou COYPU Cadastre a COYPU Designer. **Spustit** nástroj spustí;
název nástroje, **Nainstalovat** a **Aktualizovat na &lt;verze&gt;** vedou k němu na obrazovku **Nástroje**.
Každý nástroj je označen **Ve vývoji**: jeho funkce, soubory i výsledky se ještě mohou změnit.

Je-li automatická kontrola aktualizací vypnutá a Launcher ještě nemá informace o vydáních, ukáže úvodní
obrazovka **Automatická kontrola aktualizací je vypnutá.** s tlačítkem **Zkontrolovat aktualizace**.

## Obrazovka Nástroje

![Obrazovka Nástroje](../img/cs/03-tools.png)

Obrazovka **Nástroje** vypisuje všechny nástroje, v pořadí práce: **Od mapy k modelu** a
**Kontroly vedle modelu**. **Zkontrolovat aktualizace** vpravo nahoře se zeptá GitHubu na nejnovější vydání všech nástrojů
(i Launcheru); stavový řádek ukazuje kdy.

Každý nástroj má jeden řádek: název s označením **Ve vývoji**, k čemu slouží, stav a tlačítko pro to, co lze
právě udělat. Stavem nainstalovaného nástroje je jeho verze. Existuje-li novější vydání, je pod ní
**Aktualizovat na &lt;verze&gt;**; nástroj lze spustit i bez aktualizace. Stavy jsou tyto:

| Stav | Význam |
|---|---|
| **Verze &lt;verze&gt;** | Nainstalováno a připraveno ke spuštění. |
| **Bez zveřejněného kontrolního součtu** | Nainstalováno ze souboru, který Launcher nemohl porovnat se zveřejněným součtem. |
| **Spuštěno** | Nástroj běží (spuštěný z Launcheru). |
| **Nenainstalováno** | Vydání existuje; klikněte na **Nainstalovat**. |
| **Neověřeno** | Launcher se GitHubu ještě nezeptal; klikněte na **Zkontrolovat**. |
| **Teď nelze ověřit** | Příliš mnoho dotazů na GitHub z vaší sítě za poslední hodinu; zkuste to později. |
| **Kontrola selhala** | GitHub nebyl dostupný; klikněte na **Zkontrolovat** a zkuste to znovu, nebo viz [Řešení potíží](07-troubleshooting.md). |
| **Zatím neveřejné** | Program je zatím soukromý; Launcher ho nemůže stáhnout. |
| **Zatím bez vydání** | Nástroj nemá zveřejněné vydání. COYPU Builder spouštějí vývojáři ze zdrojového kódu. |
| **Ze zdrojového kódu** | COYPU Builder se spouští ze zvolené složky se zdrojovým kódem. |
| **Zatím nevydán** | Ohlášeno, zatím není k dispozici (COYPU Designer). |

Šipka na konci řádku rozbalí podrobnosti: co nástroj dělá, nainstalovanou verzi a nejnovější vydání s datem
a kontrolním součtem a méně časté příkazy: **Příručka** (příručka nástroje na GitHubu, česky nebo anglicky podle jazyka
rozhraní), **Zdrojový kód**, **Stránka vydání**, **Nainstalovat ze staženého souboru…**, **Instalační složka**
a **Odinstalovat**. **Poznámky k vydání** rozbalí poznámky k nejnovějšímu vydání. Podrobnosti
mohou být rozbalené u více nástrojů najednou.

Příkaz, který teď není k dispozici, je šedý; důvod ukáže nápověda po najetí myší.

### Instalace nástroje

1. Klikněte na **Zkontrolovat aktualizace** (jednou; se zapnutou automatickou kontrolou to Launcher udělá při
   spuštění).
2. U nástroje klikněte na **Nainstalovat**.
3. Ukazatel průběhu ukáže **Stahuji**, **Ověřuji kontrolní součet…** a **Rozbaluji…**, nakonec
   **Nainstalováno**.

Před rozbalením Launcher porovná kontrolní součet SHA-256 staženého balíčku se součtem, který GitHub pro daný
soubor vydání zveřejňuje. Pokud se liší nebo GitHub součet nezveřejňuje, balíček se nenainstaluje. Archivy
se navíc kontrolují na položky, které by zapisovaly mimo instalační složku.

Každá verze má vlastní složku (`Tools\<nástroj>\<verze>`), aktualizace proto nikdy nepřepisuje běžící verzi.

### Spuštění nástroje

Klikněte na **Spustit**. Dokud nástroj běží, má stav **Spuštěno** a Launcher ho neaktualizuje ani
neodinstaluje — nejprve ho ukončete.

- **COYPU Karto** a **COYPU Cadastre** běží v okně konzole: *Nástroj běží v okně konzole; zavřením okna
  jej ukončíte.* COYPU Karto pak otevře své rozhraní v okně aplikace vašeho prohlížeče.
- Launcher spouští COYPU Karto s datovou a exportní složkou uvnitř vaší pracovní složky a COYPU Cadastre
  s jeho datovou složkou uvnitř pracovní složky (viz [Data a složky](05-data-and-folders.md)).

### Aktualizace nástroje

Existuje-li novější vydání, ukáže ho úvodní obrazovka i obrazovka **Nástroje**. Na obrazovce **Nástroje** klikněte
pod verzí na **Aktualizovat na &lt;verze&gt;**. Nová verze se nainstaluje vedle staré a stane se aktivní. Vlastní složky
`config` a `vehicles` programu COYPU Speed a místní konfigurace a data COYPU Karto se do nové verze přenesou.

### Návrat k předchozí verzi

Se zapnutou volbou **Nastavení → Ponechat předchozí verzi každého nástroje pro návrat** (výchozí) Launcher
ponechá verzi, ze které jste aktualizovali. Podrobnosti nástroje pak ukazují **Nainstalované verze**; u požadované klikněte
na **Používat tuto verzi**. Starší verze se odstraňují automaticky.

### Instalace ze staženého souboru

![Rozbalené podrobnosti nástroje](../img/cs/04-tool-details.png)

**Nainstalovat ze staženého souboru…** nainstaluje balíček, který už máte — třeba nástroj, který zatím není veřejný, nebo do počítače bez internetu.

1. Rozbalte podrobnosti nástroje, klikněte na **Nainstalovat ze staženého souboru…** a vyberte balíček (`.zip`, u COYPU Speed soubor `COYPU.exe`).
2. Launcher spočítá kontrolní součet SHA-256 souboru a ukáže jeden ze tří výsledků:
   - *Soubor odpovídá kontrolnímu součtu, který GitHub zveřejňuje pro …* — balíček je pravý; klikněte na
     **Nainstalovat**.
   - *Launcher nemůže soubor porovnat se zveřejněným kontrolním součtem* — chybí informace o vydání nebo
     repozitář není veřejný. Instalujte jej, jen pokud důvěřujete jeho původu: **Nainstalovat neověřený
     balíček**. Řádek nástroje pak uvádí **Bez zveřejněného kontrolního součtu**.
   - *Soubor neodpovídá zveřejněnému kontrolnímu součtu.* — soubor byl změněn nebo poškozen. Nainstalovat ho
     nelze.
3. Launcher také ověří, že jde o balíček daného nástroje.

Ze souboru `COYPU.exe` není poznat jeho verze. Pokud ji Launcher nezjistí jinak, ukáže označení
z kontrolního součtu, například `file-1a2b3c4d`.

### Odinstalace nástroje

Rozbalte podrobnosti nástroje, klikněte na **Odinstalovat** a potvrďte. Programové soubory se smažou; *vaše projekty v pracovní
složce zůstanou, kde jsou*. Zůstane i nastavení, které si nástroj ukládá sám (například nastavení COYPU Feeder
v `%APPDATA%\COYPU Feeder`); najdete ho na obrazovce **Data a složky**.

COYPU Speed má předvolby, klávesové zkratky a katalog vozidel ve své instalační složce, proto se **smažou s ním**.
Dialog tyto složky vypíše. Chcete-li je zachovat, nejprve si je zkopírujte (**Instalační složka**).

### COYPU Builder ze zdrojového kódu

COYPU Builder zatím nemá instalovatelné vydání. Vývojáři ho spouštějí z git repozitáře (viz jeho příručka).
Aby ho mohl spouštět Launcher:

1. Připravte si repozitář podle jeho příručky, včetně editoru Godot ve složce `tools\godot`.
2. V řádku COYPU Builder klikněte na **Vybrat složku…** (nebo v **Nastavení → Zdrojový
   kód COYPU Builder → Změnit…**) a vyberte složku repozitáře. Musí obsahovat `client\project.godot` a editor
   Godot (`tools\godot\Godot_v…_win64.exe`); jinak **Spustit** ohlásí, že použitelná složka není nastavena.
3. **Spustit** teď spustí klienta Builderu z této složky a **Otevřít v COYPU Builder** na obrazovce
   **Soubory** v něm otevře soubory LandXML, `.coypu` a `.coypub`.

**Zobrazit verzi** v podrobnostech se Builderu zeptá, které je to sestavení. V jeho řádku a na úvodní obrazovce pak stojí
například **Verze 0.1.424** a v podrobnostech i commit. Číslo roste s každou změnou Builderu. Launcher k tomu spustí vlastní
program Builderu, bez sítě, proto se ptá, jen když kliknete, a může to trvat až minutu. Po aktualizaci zdrojového kódu
klikněte znovu. *Verze není známa* znamená, že Builder své sestavení nezjistí, například v kopii bez gitu. *Backend v této
složce ještě není připravený…* znamená, že chybí krok z jeho příručky.

**Zapomenout složku** v podrobnostech vazbu zruší; samotné složky se nedotkne.

### COYPU Designer

COYPU Designer, nástroj pro návrh a posouzení železničního spodku a svršku, připravujeme. V seznamu má stav
**Zatím nevydán**; jakmile vyjde, objeví se jako běžný nástroj.

### COYPU Cadastre

COYPU Cadastre je nástroj pro projektanty železnic, tramvají a silnic: najde pozemky katastru
nemovitostí, kterých se stavba dotýká. Program zatím není veřejný, proto má stav **Zatím
neveřejné**; balíček, který jste dostali, nainstalujete přes **Nainstalovat ze staženého souboru…**. Jakmile
veřejný bude, bude ho Launcher instalovat a aktualizovat jako ostatní nástroje.
