# 8 Projekty

[Obsah](index.md) · Předchozí: [Řešení potíží](07-troubleshooting.md)

Obrazovka **Projekty** uchovává soubory projektu v jedné složce, se stavem, revizí a historií. Podporuje práci
podle ISO 19650. Složka může ležet ve vašem počítači i na sdíleném disku. Není potřeba server ani účet
a Launcher nikam nic neposílá.

Launcher jen vede záznam. Neposuzuje, zda vaše organizace nebo projekt normu splňuje.

![Seznam projektů](../img/cs/19-projects.png)

## Vaše jméno v historii

Před první změnou se Launcher zeptá na vaše jméno a zapisuje ho do historie každého projektu, který měníte. Změníte
ho na obrazovce **Projekty** v části **Vaše jméno v historii**; dřívější záznamy si nechají dřívější jméno.

- Jméno si přečte každý, kdo má přístup ke složce projektu, a **později ho nelze odstranit**. Stačí iniciály nebo
  role, například `AB, projektant`.
- Launcher nemá účty. Jméno je prohlášení, **ne důkaz totožnosti**. Potřebujete-li doložit, kdo co schválil,
  použijte elektronický podpis mimo Launcher.

## Založení a otevření projektu

**Nový projekt…** se zeptá na:

- **Název projektu** — stane se i názvem složky;
- **Kód projektu** — krátký kód, první část názvů, pokud ho vzor používá;
- **Popis** — nepovinný;
- **Vzor názvů** — jak se soubory pojmenují, viz níže;
- **Vytvořit ve složce** — složka, ve které vznikne složka projektu. Výchozí je `Projects` v pracovní složce;
  pracujete-li s dalšími lidmi, zvolte sdílený disk.

**Otevřít projekt…** otevře složku existujícího projektu, například od kolegy. Seznam ukazuje naposledy otevřené
projekty. **Odebrat ze seznamu** odebere jen řádek; složka zůstane.

### Vzor názvů

Výchozí vzor je `{project}-{discipline}-{type}-{number:4}` a dává názvy jako `KRN-TRK-ALI-0001`.

- Pole ve složených závorkách přijme písmena bez diakritiky a číslice; `{pole:4}` přesně čtyři znaky. Názvy polí
  pište malými písmeny bez diakritiky.
- `{project}` je kód projektu. `{number}` přijme číslice a Launcher nabídne další volné číslo.
- Mezi poli stojí `-`, `_` nebo `.`.

Vzor později změníte v **Údaje o projektu…**. Platí pak pro nové soubory; dosavadní názvy zůstanou.

## Přidání souboru

1. Klikněte na **Přidat soubor…** a vyberte soubor: LandXML, `.coypu`, `.coypuf`, `.coypub`, IFC, CSV, JSON, PDF,
   DXF, obrázky, Excel, Word a další typy, které Launcher zná. Programy a skripty odmítne.
2. Vyplňte pole názvu, **Titulek** a **Autor** (osoba odpovědná za obsah).
3. V části **Vzniklo z** zaškrtněte, z čeho soubor vznikl. U dokumentu COYPU Builder najde Launcher podklady, jejichž
   obsah zná, a zaškrtne je za vás.
4. Klikněte na **Přidat do projektu**.

**Původní soubor zůstane na svém místě a nikdy se nezmění.** Projekt dostane kopii, **pracovní soubor**, a druhou
kopii jako záznam verze `P01.01`. Pokud Windows označily soubor jako stažený z internetu, mají toto označení i kopie,
takže je Word nebo Excel může otevřít v chráněném zobrazení.

![Soubor projektu](../img/cs/20-project-file.png)

## Stavy a revize

| Stav | Revize | Význam |
|---|---|---|
| **Rozpracováno** | `P01.01`, `P01.02`… | jen pro autora |
| **Sdíleno** | `P01`, `P02`… | zkontrolováno a sdíleno s projektovým týmem |
| **Publikováno** | `C01`, `C02`… | schváleno k použití |
| **Archivováno** | zůstává původní | nahrazeno novější sdílenou nebo publikovanou revizí |

Soubor může být ve více stavech najednou: pracujete na `P02.01` a publikovaná je `C01`.

- **Otevřít v COYPU Builder** (LandXML, `.coypu`, `.coypub`) spustí COYPU Builder s pracovním souborem. Potřebuje
  složku se zdrojovým kódem (viz [Úvod a nástroje](02-home-and-tools.md#coypu-builder-ze-zdrojového-kódu)). Pro ostatní
  nástroje soubor najdete přes **Zobrazit ve složce**. Pracujte vždy na pracovním souboru, ve složce `wip`.
- **Zaznamenat verzi…** uloží současný obsah pracovního souboru jako další rozpracovanou verzi. Přes **Jiný
  soubor…** místo něj vezmete nový export; dosavadní pracovní soubor zůstane ve složce `earlier`.
- **Sdílet…** vytvoří sdílenou revizi z nejnovější rozpracované verze.
- **Publikovat…** vytvoří publikovanou revizi z nejnovější sdílené.
- **Upravit údaje…** změní titulek, autora a popis.
- **Přejmenovat…** dá souboru jiný název. Lze to, dokud soubor není sdílený; potom se na název mohou odkazovat ostatní.

### Kontrola a schválení

![Sdílení souboru](../img/cs/21-project-share.png)

Před sdílením a publikováním Launcher soubor zkontroluje. Chyba vás zastaví, například když zaznamenaný soubor
neodpovídá svému SHA-256. Upozornění musíte zaškrtnout, pokud ho přijímáte, a uloží se do historie: podklad má novější
revizi nebo nebyl nikdy sdílen, pracovní soubor má nezaznamenané změny nebo je otevřený v COYPU Builder, nebo projekt
COYPU Builder odkazuje na soubory mimo sebe. Takové soubory nejprve v COYPU Builder vložte do projektu (**Embed** nebo
**Pack project…**), protože se zaznamenává jen samotný `.coypub`.

**Vhodnost** je krátký kód, který říká, k čemu se revize smí použít. Launcher nabízí obvyklé (`S1` až `S4`, `A1`, `B1`)
a přijme i jiný, na kterém se projekt dohodl. **Kontrolu provedl(a)** a **Schválil(a)** je jméno osoby, která to
udělala.

## Co není aktuální

**Neaktuální** označuje soubor, jehož podklad má novější revizi, například 3D model vytvořený z osy `P01` poté, co byla
sdílena `P02`. **Neaktuální podklad** znamená, že změna je v řetězci ještě dál. Rozpracovaná verze kolegy neoznačí
soubor, který vznikl ze sdílené revize. Nad údaji o souboru stojí, který podklad se změnil. Launcher to jen ukazuje; co
vytvořit znovu, rozhodnete vy.

## Verze, historie a kontrolní součty

Tabulka **Verze** vypisuje každou zaznamenanou verzi se stavem, datem, lidmi, poznámkou a SHA-256; kliknutím
kontrolní součet zkopírujete. Ikona složky ukáže soubor. U projektu COYPU Builder ikona modelu otevře danou verzi v Builderu
jen pro čtení: Launcher nejprve porovná soubor s jeho SHA-256 a zajistí, že je označen jen pro čtení. **Historie** vypisuje
každou změnu. V Launcheru v ní nelze
nic změnit ani smazat.

**Zkontrolovat soubory** porovná každý zaznamenaný soubor s jeho SHA-256 v historii. Když soubor chybí nebo je
změněný, vraťte ho ze zálohy. Když ho nelze přečíst, zavřete program, který ho má otevřený, a zkontrolujte znovu.

## Spolupráce v jedné složce

Uložte projekt na sdílený disk; každý si ho otevře přes **Otevřít projekt…**. Launcher nepoužívá zámek, který by mohl
zůstat viset, a nikdo nepřepíše záznam druhého:

- Změnil-li někdo soubor od chvíle, kdy jste ho načetli, vaše změna se odmítne a ukáže se nejnovější stav. Zkuste to
  znovu.
- Přijdou-li dvě změny ve stejnou chvíli nebo ze dvou počítačů, které nebyly propojené, soubor se označí
  **Konflikt**. Ukážou se obě změny a oba soubory zůstanou. Zvolte **Použít tuto změnu**; verze z druhé změny se označí jako
  **odložená**.

![Konflikt](../img/cs/22-project-conflict.png)

Přidají-li dva lidé soubory ve chvíli, kdy nejsou propojení, mohou oba soubory dostat stejný název. Launcher to ohlásí
a žádný z nich nepůjde sdílet, dokud jeden neotevřete a nekliknete na **Přejmenovat…**.

Po vyřešení konfliktu se podívejte na **pracovní soubor**: může v něm být ještě obsah druhé osoby.

Samotný pracovní soubor je obyčejný soubor. Launcher ukáže, když ho má otevřený COYPU Builder, a dokud ho Builder
nezavře, nenahradí ho. U ostatních nástrojů se domluvte, kdo na něm pracuje. Builder označuje otevřený soubor malým
souborem s příponou `.lock` vedle něj. Zůstane-li tam z jiného počítače a nikdo tam projekt otevřený nemá, smažte ho.

Složku může synchronizovat i cloudový klient. Změny pak přicházejí později a konflikty jsou pravděpodobnější. Hlásí-li
Launcher, že historie není úplná, počkejte na dokončení synchronizace.

## Předání souborů

![Předání](../img/cs/23-project-transmittal.png)

Předání zaznamená, co jste komu dali a proč. Launcher ho připraví a **nic neodesílá**.

1. V části **Předání** klikněte na **Nové předání…**.
2. Zaškrtněte soubory. Nabízejí se nejnovější sdílené a publikované revize. Vyplňte **Komu** a **Účel**.
3. Launcher uloží kopie do nové složky se seznamem ke čtení nebo tisku (`transmittal.html`), seznamem pro programy
   (`transmittal.json`) a, pokud volbu necháte zaškrtnutou, se ZIPem. Seznam je v jazyce, který má Launcher právě
   nastavený.
4. **Zobrazit ve složce** vás dovede k ZIPu. Předejte ho sami, například e-mailem.
5. Až druhá strana převzetí potvrdí, klikněte na **Zapsat potvrzení…**.

Bude-li později sdílena novější revize některého souboru, předání ji u něj ukáže, takže víte, koho informovat.

### Soubory, které jste dostali

1. ZIP nejprve rozbalte.
2. Otevřete svůj projekt, klikněte na **Zkontrolovat přijaté soubory…** a vyberte složku se souborem `transmittal.json`.
3. Launcher porovná každý soubor s kontrolním součtem v seznamu. Změněný nebo chybějící soubor si vyžádejte znovu.
   Když soubor nelze přečíst, zavřete program, který ho má otevřený, a zkontrolujte znovu. Odmítnutý název vede do jiné
   složky, skrývá znaky nebo je v seznamu dvakrát; takový soubor nepoužívejte, dokud se nezeptáte odesílatele.
4. **Přidat…** zkopíruje soubor do vašeho projektu podle vašeho vzoru názvů. Odkud pochází, se zapíše do poznámky.
   Má-li váš projekt starší revizi téhož souboru, použijte raději u ní **Zaznamenat verzi…** a **Jiný soubor…**.

Kontrolní součty ukazují, že soubory dorazily celé. Nedokazují, kdo je poslal.

## Složka projektu

| Složka nebo soubor | Obsah |
|---|---|
| `coypu-project.json`, `README.txt` | co je tato složka |
| `history\` | historie, jeden malý soubor pro každou změnu. **Nic v ní neměňte ani nemažte.** |
| `wip\` | pracovní soubory a rozpracované verze |
| `shared\`, `published\` | revize, například `KRN-TRK-ALI-0001\P01_5a40e9\`; čitelné i bez Launcheru |
| `transmittals\` | co jste předali |

Šest znaků na konci názvu složky odděluje kopie dvou lidí. Zaznamenané soubory jsou označené jen pro čtení. Každá verze
je celá kopie, projekt s velkými soubory proto potřebuje místo. Složku zálohujte jako každou jinou práci; Launcher zálohu
nedělá.

## Co zatím není k dispozici

Ruční archivace, rezervace pracovního souboru a oddělená žádost a schválení jsou
v plánu. Popisuje je [návrh](../../design/project-cde.md) (anglicky).
