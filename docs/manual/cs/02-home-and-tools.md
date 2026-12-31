# 2 Úvod a nástroje

[Obsah](index.md) · Předchozí: [Instalace](01-installation.md) · Další: [Soubory](03-files.md)

Záložky nahoře vedou na všechny obrazovky: **Úvod**, **Nástroje**, **Projekty**, **Soubory**, **Návody**,
**Akademie** a **Data a složky**, vpravo **Nastavení** a **O aplikaci**. Pod záložkami má každá obrazovka lištu se
svým názvem a svými příkazy.

Stavový řádek dole ukazuje pracovní složku (kliknutím ji otevřete), kdy launcher naposledy ověřil aktualizace a které
nástroje běží. Vpravo v něm je přepínač jazyka **CS / EN / DE** a verze launcheru.

## Úvodní obrazovka

![Úvodní obrazovka](../img/cs/01-home.png)

Příkazy vpravo nahoře vedou k nejčastějším úkolům:

- **Instalovat nástroje** otevře obrazovku **Nástroje**,
- **Náhled souboru** otevře obrazovku **Soubory**,
- **Projít návod** otevře návod *Z OpenStreetMap do mapy jízdních dob*.

### Nástroje

Tabulka vypisuje nástroje. Sloupec **Verze** ukazuje nainstalovanou verzi a **Stav** říká, co lze s nástrojem dělat:

| Stav | Význam |
|---|---|
| **Připraven** | Nainstalováno a připraveno ke spuštění. |
| **Aktualizace &lt;verze&gt;** | Je k dispozici novější vydání. |
| **Spuštěno** | Nástroj běží (spuštěný z launcheru). |
| **Nenainstalováno** | Vydání existuje; klikněte na **Nainstalovat**. |
| **Neověřeno** | Launcher se GitHubu ještě nezeptal; klikněte na **Zkontrolovat aktualizace**. |
| **Limit GitHubu vyčerpán** | Příliš mnoho anonymních dotazů z vaší sítě za poslední hodinu; zkuste to později. |
| **Kontrola selhala** | GitHub nebyl dostupný; viz [Řešení potíží](07-troubleshooting.md). |
| **Zatím neveřejné** | Repozitář je zatím soukromý; launcher ho nemůže stáhnout. |
| **Zatím bez vydání** | Repozitář nemá zveřejněné vydání. |
| **Ve vývoji** | Bez instalovatelného vydání; vývojáři ho spouštějí ze zdrojového kódu (COYPU Builder). |
| **Ze zdrojového kódu** | COYPU Builder se spouští ze zvolené složky se zdrojovým kódem. |
| **Připravujeme** | Ohlášeno, zatím není k dispozici (COYPU Designer). |

**Spustit** nástroj spustí; **Nainstalovat** i kliknutí na řádek otevřou obrazovku **Nástroje**.

### Železniční síť

![Co dělá COYPU Karto se sítí](../img/cs/02-home-network.png)

Mapa ukazuje hlavní tratě české železniční sítě s jedoucími vlaky. Najeďte ukazatelem na nástroj, v tabulce nebo
v řetězci pod ní, a mapa ukáže, co nástroj s tratí udělá: COYPU Karto například vykreslí jízdní doby z Prahy. Přejeďte
ukazatelem po mapě a uvidíte názvy stanic; kliknutím na stanici z ní vypravíte vlak.

Pokud vás animace ruší, zvolte **Omezené** nebo **Vypnuté** v **Nastavení → Animace**. Při volbě **Podle
nastavení systému** je launcher omezí, když mají Windows vypnuté *Efekty animace*
(**Nastavení → Přístupnost → Vizuální efekty**).

### Řetězec

**Od OpenStreetMap k mapě a 3D modelu** ukazuje, jak si nástroje předávají data: data OSM → COYPU Feeder → LandXML →
COYPU → `.coypu` → COYPU Karto → mapa, s odbočkami COYPU Builder (3D model), COYPU Designer (spodek)
a TrackDesignUtility (pozemky). Kliknutím na nástroj v řetězci otevřete obrazovku **Nástroje**.

Je-li automatická kontrola aktualizací vypnutá a launcher ještě nemá informace o vydáních, ukáže úvodní
obrazovka **Automatická kontrola aktualizací je vypnutá.** s tlačítkem **Zkontrolovat aktualizace**.

## Obrazovka Nástroje

![Obrazovka Nástroje](../img/cs/03-tools.png)

Obrazovka **Nástroje** vypisuje všechny nástroje, ve dvou skupinách: **Řetězec COYPU** a **Doprovodné
nástroje**. **Zkontrolovat aktualizace** vpravo nahoře se zeptá GitHubu na nejnovější vydání všech nástrojů
(i launcheru); stavový řádek ukazuje kdy.

U každého nástroje je vlevo popis, uprostřed stav s nainstalovanou verzí (**Nainstalováno 1.3.0, kontrolní součet
ověřen**) a nejnovějším vydáním (**Nejnovější 1.3.0, vydáno 10. 10. 2026**) a vpravo tlačítko pro to, co lze právě
udělat. Pod popisem jsou odkazy: **Příručka** (příručka nástroje na GitHubu, česky nebo anglicky podle jazyka
rozhraní), **Zdrojový kód**, **Stránka vydání**, **Nainstalovat ze staženého souboru…**, **Instalační složka**
a **Odinstalovat**. **Poznámky k vydání** rozbalí poznámky k nejnovějšímu vydání.

### Instalace nástroje

1. Klikněte na **Zkontrolovat aktualizace** (jednou; se zapnutou automatickou kontrolou to launcher udělá při
   spuštění).
2. U nástroje klikněte na **Nainstalovat**.
3. Ukazatel průběhu ukáže **Stahuji**, **Ověřuji kontrolní součet…** a **Rozbaluji…**, nakonec
   **Nainstalováno**.

Před rozbalením launcher porovná kontrolní součet SHA-256 staženého balíčku se součtem, který GitHub pro daný
soubor vydání zveřejňuje. Pokud se liší nebo GitHub součet nezveřejňuje, balíček se nenainstaluje. Archivy
se navíc kontrolují na položky, které by zapisovaly mimo instalační složku.

Každá verze má vlastní složku (`Tools\<nástroj>\<verze>`), aktualizace proto nikdy nepřepisuje běžící verzi.

### Spuštění nástroje

Klikněte na **Spustit**. Dokud nástroj běží, má stav **Spuštěno** a launcher ho neaktualizuje ani
neodinstaluje — nejprve ho ukončete.

- **COYPU Karto** a **TrackDesignUtility** běží v okně konzole: *Nástroj běží v okně konzole; zavřením okna
  jej ukončíte.* COYPU Karto pak otevře své rozhraní v okně aplikace vašeho prohlížeče.
- Launcher spouští COYPU Karto s datovou a exportní složkou uvnitř vaší pracovní složky a TrackDesignUtility
  s jeho datovou složkou uvnitř pracovní složky (viz [Data a složky](05-data-and-folders.md)).

### Aktualizace nástroje

Existuje-li novější vydání, ukáže úvodní obrazovka i obrazovka **Nástroje** stav **Aktualizace &lt;verze&gt;**. Klikněte na
**Aktualizovat na &lt;verze&gt;**. Nová verze se nainstaluje vedle staré a stane se aktivní. Vlastní složky
`config` a `vehicles` programu COYPU a místní konfigurace a data COYPU Karto se do nové verze přenesou.

### Návrat k předchozí verzi

Se zapnutou volbou **Nastavení → Ponechat předchozí verzi každého nástroje pro návrat** (výchozí) launcher
ponechá verzi, ze které jste aktualizovali. Obrazovka **Nástroje** pak ukazuje **Nainstalované verze**; u požadované klikněte
na **Používat tuto verzi**. Starší verze se odstraňují automaticky.

### Instalace ze staženého souboru

![Doprovodné nástroje a nástroje bez veřejného vydání](../img/cs/04-tools-companions.png)

**Nainstalovat ze staženého souboru…** nainstaluje balíček, který už máte — třeba nástroj, jehož repozitář
zatím není veřejný, nebo do počítače bez internetu.

1. Klikněte na **Nainstalovat ze staženého souboru…** a vyberte balíček (`.zip`, u COYPU soubor `COYPU.exe`).
2. Launcher spočítá kontrolní součet SHA-256 souboru a ukáže jeden ze tří výsledků:
   - *Soubor odpovídá kontrolnímu součtu, který GitHub zveřejňuje pro …* — balíček je pravý; klikněte na
     **Nainstalovat**.
   - *Launcher nemůže soubor porovnat se zveřejněným kontrolním součtem* — chybí informace o vydání nebo
     repozitář není veřejný. Instalujte jej, jen pokud důvěřujete jeho původu: **Nainstalovat neověřený
     balíček**. Obrazovka **Nástroje** pak uvádí **nainstalováno bez zveřejněného kontrolního součtu**.
   - *Soubor NEODPOVÍDÁ zveřejněnému kontrolnímu součtu.* — soubor byl změněn nebo poškozen. Nainstalovat ho
     nelze.
3. Launcher také ověří, že jde o balíček daného nástroje.

Ze souboru `COYPU.exe` není poznat jeho verze. Pokud ji launcher nezjistí jinak, ukáže označení
z kontrolního součtu, například `file-1a2b3c4d`.

### Odinstalace nástroje

Pod nástrojem klikněte na **Odinstalovat** a potvrďte. Programové soubory se smažou; *vaše projekty v pracovní
složce zůstanou, kde jsou*. Zůstane i nastavení, které si nástroj ukládá sám (například nastavení COYPU Feeder
v `%APPDATA%\COYPU Feeder`); najdete ho na obrazovce **Data a složky**.

COYPU má předvolby, klávesové zkratky a katalog vozidel ve své instalační složce, proto se **smažou s ním**.
Dialog tyto složky vypíše. Chcete-li je zachovat, nejprve si je zkopírujte (**Instalační složka**).

### COYPU Builder ze zdrojového kódu

COYPU Builder zatím nemá instalovatelné vydání. Vývojáři ho spouštějí z git repozitáře (viz jeho příručka).
Aby ho mohl spouštět launcher:

1. Připravte si repozitář podle jeho příručky, včetně editoru Godot ve složce `tools\godot`.
2. U nástroje COYPU Builder klikněte na **Použít složku se zdrojovým kódem…** (nebo v **Nastavení → Zdrojový
   kód COYPU Builder → Změnit…**) a vyberte složku repozitáře. Musí obsahovat `client\project.godot` a editor
   Godot (`tools\godot\Godot_v…_win64.exe`); jinak **Spustit** ohlásí, že použitelná složka není nastavena.
3. **Spustit** teď spustí klienta Builderu z této složky a **Otevřít v COYPU Builder** na obrazovce
   **Soubory** v něm otevře soubory LandXML, `.coypu` a `.coypub`.

**Zobrazit verzi** se Builderu zeptá, které je to sestavení, a ukáže například **Verze 0.1.424, commit 1a2b3c4d**. Číslo
roste s každou změnou Builderu. Launcher k tomu spustí vlastní program Builderu, bez sítě, proto se ptá, jen když
kliknete; po aktualizaci zdrojového kódu klikněte znovu. *Verze není známa* znamená, že Builder své sestavení nezjistí,
například v kopii bez gitu. *Backend v této složce ještě není připravený…* znamená, že chybí krok z jeho příručky.

**Zapomenout složku** vazbu zruší; samotné složky se nedotkne.

### COYPU Designer

COYPU Designer, nástroj pro návrh a posouzení železničního spodku, připravujeme. V seznamu má stav
**Připravujeme**; jakmile vyjde, objeví se jako běžný nástroj.

### TrackDesignUtility

TrackDesignUtility je doprovodný nástroj pro projektanty železnic, tramvají a silnic: najde pozemky katastru
nemovitostí, kterých se stavba dotýká. Jeho repozitář zatím není veřejný, proto má stav **Zatím
neveřejné**; balíček, který jste dostali, nainstalujete přes **Nainstalovat ze staženého souboru…**. Jakmile
bude repozitář veřejný, bude ho launcher instalovat a aktualizovat jako ostatní nástroje.
