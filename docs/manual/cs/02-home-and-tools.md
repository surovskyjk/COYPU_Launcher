# 2 Úvod a nástroje

[Obsah](index.md) · Předchozí: [Instalace](01-installation.md) · Další: [Soubory](03-files.md)

Postranní panel vlevo vede na všechny obrazovky: **Úvod**, **Nástroje**, **Soubory**, **Návody**,
**Akademie**, **Předpisy a normy**, **Data a složky** a dole **Nastavení** a **O aplikaci**. Pod nimi je přepínač jazyka
**CS / EN / DE** a verze launcheru.

## Úvodní obrazovka

![Úvodní obrazovka](../img/cs/01-home.png)

Horní část úvodní obrazovky tvoří mapa české železniční sítě z otevřených dat ČÚZK Data200: hlavní tratě
silně, vedlejší tence, se značkami pro dvou- a vícekolejné, elektrizované a úzkorozchodné tratě (viz legenda
pod mapou). Přejeďte po mapě ukazatelem a uvidíte názvy stanic; kliknutím na stanici z ní vypravíte vlak.
**Mapové podklady** pod mapou otevřou podmínky poskytování dat ČÚZK.

Tlačítka nad mapou přepínají její zobrazení. **Síť** ukazuje tratě, jak je popsáno výše; tlačítko každého
nástroje ukáže, co nástroj s tratí dělá:

| Zobrazení | Co mapa ukazuje |
|---|---|
| **Feeder** | Vrcholy lomených čar tratí, kterými COYPU Feeder prokládá osu |
| **COYPU** | Trakci: elektrizované a neelektrizované tratě |
| **Karto** | Přibližnou vzdálenost po kolejích od Praha hl. n. v pěti pásmech |
| **Builder** | Pražce podél hlavních tratí |
| **Designer** | Mřížku zaměření 20 km (COYPU Designer se připravuje) |
| **TrackDesignUtility** | Koridor podél trati, jehož pozemky nástroj najde |

Tlačítka vedle mapy vedou k nejčastějším úkolům:

- **Získat nástroje** otevře obrazovku **Nástroje**,
- **Projít návod** otevře návod *Z OpenStreetMap do mapy jízdních dob*,
- **Náhled souboru** otevře obrazovku **Soubory**.

Pokud vás animace ruší, zvolte **Omezené** nebo **Vypnuté** v **Nastavení → Animace**. Při volbě **Podle
nastavení systému** je launcher omezí, když mají Windows vypnuté *Efekty animace*
(**Nastavení → Přístupnost → Vizuální efekty**).

### Odjezdy

![Tabule odjezdů a řetězec](../img/cs/02-home-board.png)

Pod mapou ukazuje tabule **Odjezdy** nástroje jako vlaky na nádražní tabuli. Sloupec **Vlak** dává každému
nástroji jen pro orientaci druh a číslo vlaku (Os, R, Ex, Sp, Nex, Mn), sloupec **Verze** ukazuje
nainstalovanou verzi a **Poznámka** jeho stav:

| Poznámka | Význam |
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

**Spustit** na tabuli nástroj spustí; **Nainstalovat** i kliknutí na řádek otevřou obrazovku **Nástroje**.

### Řetězec

**Řetězec** ukazuje, jak si nástroje předávají data: data OSM → COYPU Feeder → LandXML → COYPU → `.coypu` →
COYPU Karto → mapa, s odbočkami LandXML a `.coypu` → COYPU Builder → 3D model, LandXML → COYPU Designer →
spodek a LandXML → TrackDesignUtility → pozemky. Najeďte ukazatelem na nástroj, na tabuli nebo v řetězci,
a mapa nahoře se přepne na zobrazení toho nástroje, dokud ukazatel neodsunete. Kliknutím na nástroj v řetězci otevřete obrazovku **Nástroje**.

Je-li automatická kontrola aktualizací vypnutá a launcher ještě nemá informace o vydáních, ukáže záhlaví
tabule **Odjezdy** text **Automatická kontrola aktualizací je vypnutá.** a tlačítko **Zkontrolovat aktualizace**.

## Obrazovka Nástroje

![Obrazovka Nástroje](../img/cs/03-tools.png)

Obrazovka **Nástroje** má kartu pro každý nástroj, ve dvou skupinách: **Řetězec COYPU** a **Doprovodné
nástroje**. **Zkontrolovat aktualizace** vpravo nahoře se zeptá GitHubu na nejnovější vydání všech nástrojů
(i launcheru); **Naposledy ověřeno** ukazuje kdy.

Karta ukazuje, co nástroj dělá, nainstalovanou verzi (**Nainstalováno 1.3.0 · kontrolní součet ověřen**),
nejnovější vydání (**Nejnovější 1.3.0 · vydáno 10. 10. 2026**) a tlačítka pro to, co lze právě udělat. Pod
nimi jsou odkazy: **Příručka** (příručka nástroje na GitHubu, česky nebo anglicky podle jazyka rozhraní),
**Zdrojový kód**, **Stránka vydání**, **Instalační složka** a **Odinstalovat**. **Poznámky k vydání** rozbalí
poznámky k nejnovějšímu vydání.

### Instalace nástroje

1. Klikněte na **Zkontrolovat aktualizace** (jednou; se zapnutou automatickou kontrolou to launcher udělá při
   spuštění).
2. Na kartě nástroje klikněte na **Nainstalovat**.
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

Existuje-li novější vydání, ukáže karta i tabule odjezdů **Aktualizace &lt;verze&gt;**. Klikněte na
**Aktualizovat na &lt;verze&gt;**. Nová verze se nainstaluje vedle staré a stane se aktivní. Vlastní složky
`config` a `vehicles` programu COYPU a místní konfigurace a data COYPU Karto se do nové verze přenesou.

### Návrat k předchozí verzi

Se zapnutou volbou **Nastavení → Ponechat předchozí verzi každého nástroje pro návrat** (výchozí) launcher
ponechá verzi, ze které jste aktualizovali. Karta pak ukazuje **Nainstalované verze**; u požadované klikněte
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
     balíček**. Karta pak uvádí **nainstalováno bez zveřejněného kontrolního součtu**.
   - *Soubor NEODPOVÍDÁ zveřejněnému kontrolnímu součtu.* — soubor byl změněn nebo poškozen. Nainstalovat ho
     nelze.
3. Launcher také ověří, že jde o balíček daného nástroje.

### Odinstalace nástroje

Na kartě klikněte na **Odinstalovat** a potvrďte. Programové soubory se smažou; *vaše projekty v pracovní
složce zůstanou, kde jsou*. Zůstane i nastavení, které si nástroj ukládá sám (například nastavení COYPU Feeder
v `%APPDATA%\COYPU Feeder`); najdete ho na obrazovce **Data a složky**.

### COYPU Builder ze zdrojového kódu

COYPU Builder zatím nemá instalovatelné vydání. Vývojáři ho spouštějí z git repozitáře (viz jeho příručka).
Aby ho mohl spouštět launcher:

1. Připravte si repozitář podle jeho příručky, včetně editoru Godot ve složce `tools\godot`.
2. Na kartě COYPU Builder klikněte na **Použít složku se zdrojovým kódem…** (nebo v **Nastavení → Zdrojový
   kód COYPU Builder → Změnit…**) a vyberte složku repozitáře. Musí obsahovat `client\project.godot` a editor
   Godot (`tools\godot\Godot_v…_win64.exe`); jinak **Spustit** ohlásí, že použitelná složka není nastavena.
3. **Spustit** teď spustí klienta Builderu z této složky a **Otevřít v COYPU Builder** na obrazovce
   **Soubory** v něm otevře soubory LandXML, `.coypu` a `.coypub`.

**Zapomenout složku** vazbu zruší; samotné složky se nedotkne.

### COYPU Designer

COYPU Designer, nástroj pro návrh a posouzení železničního spodku, připravujeme. Jeho karta je šedá se stavem
**Připravujeme**; jakmile vyjde, objeví se jako běžný nástroj.

### TrackDesignUtility

TrackDesignUtility je doprovodný nástroj pro projektanty železnic, tramvají a silnic: najde pozemky katastru
nemovitostí, kterých se stavba dotýká. Jeho repozitář zatím není veřejný, karta proto ukazuje **Zatím
neveřejné**; balíček, který jste dostali, nainstalujete přes **Nainstalovat ze staženého souboru…**. Jakmile
bude repozitář veřejný, bude ho launcher instalovat a aktualizovat jako ostatní nástroje.
