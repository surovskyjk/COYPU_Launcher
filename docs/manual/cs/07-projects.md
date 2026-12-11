# 7 Projekty (CDE)

[Obsah](index.md) · Předchozí: [Nastavení a soukromí](06-settings-and-privacy.md) · Další: [Řešení potíží](08-troubleshooting.md)

**Projekty** jsou malé společné datové prostředí (CDE) na vašem počítači. Vedou informace projektu tak, jak
je popisuje ISO 19650: každý výstup je *informační kontejner* s dohodnutým názvem, prochází stavy
**Rozpracováno → Sdíleno → Publikováno → Archivováno** a každý přechod se zaznamená. Připomínky se vedou
a vyměňují ve formátu **BCF** (BIM Collaboration Format), který čtou a zapisují nástroje pro kontrolu modelů
i prohlížeče BIM.

Vše zůstává ve složce projektu, kterou zvolíte: launcher do ní přidá skrytou složku `.coypu-cde` se svými
záznamy a vaše soubory nikdy nepřesouvá. Nic se neodesílá přes internet.

> Projekty jsou *v souladu s postupy* ISO 19650, nejde o certifikované CDE. U zakázky mají před šablonami
> přednost BIM protokol, požadavky na výměnu informací (EIR) a plán realizace BIM (BEP) objednatele.
> Záznamy projektu má spravovat jeden člověk; ostatní si vyměňují soubory BCF a CSV (viz
> [Spolupráce s ostatními](#spolupráce-s-ostatními)).

## Seznam projektů

![Seznam projektů](../img/cs/20-projects.png)

**Vaše jméno v záznamech** — než založíte projekt, zadejte jméno, kterým budete podepisovat změny. Zapisuje se
do záznamu každé změny, připomínky a komentáře a do exportovaných souborů BCF a CSV. Pokud to vaše organizace
preferuje, poslouží i iniciály, osobní číslo nebo kód role. **Změnit…** ho později upraví.

**Nový projekt…** se zeptá na:

- **Složka projektu** — prázdná složka nebo existující složka projektu; vyberete ji tlačítkem **Vybrat složku…**.
- **Kód projektu** — 2–16 písmen nebo číslic, první pole identifikátorů kontejnerů (např. `TR092`).
- **Název** a **Popis**.
- **Konvence (šablona)** — pravidla pojmenování, kódy stavu a revizí, složky, vzorový plán předávání a hodnoty
  pro připomínky. Pod seznamem se ukáže, z čeho šablona vychází.
- **Vytvořit strukturu složek podle šablony** a **Začít plán předávání ze vzoru v šabloně** — obojí je
  zapnuté.

**Otevřít složku projektu…** otevře složku, ve které už projekt je, např. tu, kterou s vámi sdílí kolega.
Projekt, jehož složka chybí (na odpojeném disku), je šedý; **×** ho odebere ze seznamu, aniž by se dotkl
složky.

## Šablony

![Šablony](../img/cs/21-projects-presets.png)

Šablony jsou konvence, na kterých se tým dohodne před zahájením prací. Vestavěné jsou tři:

| Šablona | Identifikátor kontejneru | Vychází z |
|---|---|---|
| **ISO 19650 (ID kontejneru podle britské národní přílohy)** | Projekt–Zhotovitel–Objem–Podlaží–Typ–Role–Číslo | ČSN EN ISO 19650-1 a -2; pořadí polí a kódy stavu S0–S4, A1, CR podle britské národní přílohy k BS EN ISO 19650-2 (2021); revize P01.01 / P01 / C01 |
| **Železniční projekt v ČR (vzor)** | Stavba_Zhotovitel_Objekt_Část_Typ_Číslo | stavy podle ISO 19650; části A–E podle vyhlášky č. 131/2024 Sb.; objekt (SO/PS) v ID; české hodnoty připomínek |
| **Jednoduchý (projekt–typ–číslo)** | Projekt-Typ-Číslo | stavy podle ISO 19650 bez národní přílohy; pro menší studie a studentské projekty |

U každé šablony můžete **Exportovat…** soubor JSON, **Uložit jako šablonu…** kopii pod novým ID a u vlastních
šablon také **Upravit jako JSON…** a **Smazat**. **Importovat šablonu…** načte soubor JSON od kolegy.
**Šablona ze struktury složek…** zkopíruje šablonu a převezme strukturu existující složky (do čtyř úrovní;
soubory se nečtou) — hodí se, pokud má vaše kancelář standardní strom složek.

Launcher každou šablonu před uložením zkontroluje: odmítne neznámá pole, vyhrazené názvy polí, seznamy bez
kódů a nepoužitelné masky; soubor šablony může mít nejvýše 1 MB.

Projekt si uchovává vlastní kopii konvencí, se kterými byl založen; pozdější změny šablony ho nezmění.

## Plán předávání

![Plán předávání](../img/cs/22-projects-plan.png)

Plán předávání je seznam výstupů, které projekt dluží — dílčí plán předávání informací (TIDP) podle
ISO 19650-2. Každý řádek ukazuje **identifikátor kontejneru**, název, milník, termín, odpovědnou osobu,
**stav** a **kód stavu a revizi**. Souhrn nad tabulkou počítá výstupy v jednotlivých stavech, hotové a **po
termínu** (termín uplynul a výstup není hotový; označené červeným pruhem).

- Zaškrtnutím políčka na začátku řádku označíte výstup jako **hotový**.
- Hledat lze podle ID, názvu, milníku nebo osoby, případně zobrazit jen jeden stav.
- **Importovat tabulku…** a **Exportovat tabulku…** vyměňují plán jako CSV (oddělovač středník, UTF-8 s BOM,
  otevře se rovnou v Excelu). Řádky se párují podle sloupce `id`; řádek s prázdným nebo neznámým `id` je nový
  výstup. Odmítnuté řádky se vypíšou i s důvodem. Při exportu dostanou buňky začínající `=`, `+`, `-` nebo `@`
  předponu `'`, aby je tabulkový procesor nespustil jako vzorec.

Čtyři stavy se liší značkou i barvou: prázdný čtvereček pro **Rozprac.**, modrá pro **Sdíleno**, zelená pro
**Publikováno** a šrafování pro **Archiv**.

### Úprava výstupu

![Úprava výstupu](../img/cs/23-projects-deliverable.png)

**Nový výstup** nebo klepnutí na název otevře formulář. **Identifikátor kontejneru** se skládá z polí už při
psaní a případné problémy se vypíšou pod ním (kód mimo seznam, číslo ve špatném tvaru, zakázaný znak).
U nového výstupu launcher předvyplní výchozí hodnoty šablony, další volné číslo a kód zhotovitele, který
používá většina výstupů.

**Pracovní soubor** připojí soubor ve složce projektu, ze kterého se při sdílení stane tento kontejner.
Připojit lze jen soubory uvnitř složky projektu.

Jakmile byl výstup sdílen, je jeho **identifikátor pevný**: pole jsou uzamčená, protože se na něj už
odkazují ostatní. Sdílený výstup nelze ani smazat; místo toho ho archivujte. **Historie** vypisuje každý
přechod s datem, autorem, kódy a vytvořenou kopií.

### Změna stavu

![Změna stavu](../img/cs/24-projects-move.png)

Tlačítko se šipkou v řádku otevře dialog **Změna stavu**. Nabízí se jen přechody, které popisuje ISO 19650:

| Ze stavu | Do stavu |
|---|---|
| Rozpracováno | Sdíleno, Archivováno, nebo nová pracovní revize |
| Sdíleno | Publikováno, zpět do rozpracování (např. po připomínkách), Archivováno |
| Publikováno | Nová pracovní revize, Archivováno |
| Archivováno | Rozpracováno |

Každý přechod potřebuje **kód stavu** cílového stavu (např. S1–S4 pro sdílení, A1 nebo CR pro publikaci)
a **revizi** dohodnutého tvaru; launcher navrhne další (P01 → P02, C01 → C02, P02.01 pro novou práci).
Rámeček dole přesně popisuje, co se stane:

- **Sdíleno** — pracovní soubor se zkopíruje do složky sdílených jako `<identifikátor>-<revize>.<přípona>`.
  Kopie se vždy vytvoří nová a nikdy se nepřepisuje; zaznamená se její kontrolní součet SHA-256.
- **Publikováno** — launcher nejprve ověří sdílenou kopii proti kontrolnímu součtu (pokud ji někdo po sdílení
  změnil, publikace se zastaví), pak ji zkopíruje do složky publikovaných a nastaví jen pro čtení. Nahrazená
  publikovaná kopie se přesune do archivu.
- **Archivováno** — platná publikovaná kopie, pokud existuje, se přesune do archivu; výstup zůstane v plánu
  jako archivovaný.

## Připomínky (BCF)

![Připomínky](../img/cs/25-projects-issues.png)

Připomínky jsou poznámky z kontroly, kolize, dotazy nebo požadavky — v BCF *témata*. Každá má typ, stav,
prioritu, štítky, řešitele, termín a stupeň; hodnoty pocházejí ze šablony, ale každá hodnota z importovaného
souboru se zachová. Seznam ukazuje nejnovější nahoře; značka stavu je oranžová pro otevřené, modrá pro
řešené a zelený čtvereček pro vyřešené či uzavřené.

- **Přidat obrázek…** připojí PNG nebo JPEG o nejvýše 1500 × 1500 px, jak vyžaduje BCF — snímek modelu,
  situace nebo profilu. Klepnutím na obrázek ho zobrazíte v plné velikosti.
- **Komentáře** se podepisují vaším jménem; upravit můžete jen vlastní. Komentář může odkazovat na některý
  z obrázků.
- **Exportovat BCF…** zapíše zobrazené připomínky (všechny, nebo ty, které ponechá hledání a filtr) jako
  **BCF 3.0**. Soubor byl ověřen proti oficiálním schématům buildingSMART.
- **Importovat BCF…** načte BCF 2.0, 2.1 i 3.0. Připomínky se párují podle GUID: novější verze nahradí
  starší a komentáře se sloučí. Zpráva uvede, kolik připomínek přibylo a kolik se aktualizovalo a které
  části se vynechaly.

Každý importovaný soubor launcher považuje za nedůvěryhodný: odmítne archivy s nebezpečnými cestami,
odkazy, příliš mnoha nebo příliš velkými položkami či extrémní kompresí a nečte XML s deklaracemi entit.

> Soubory pohledů BCF 2.1 (3D kamera připomínky) se při exportu do BCF 3.0 předávají beze změny; prohlížeč
> BCF 3.0 je nemusí zobrazit. Obrázky se zachovají vždy.

## Složky

![Složky](../img/cs/28-projects-folders.png)

Složky, které konvence vyžadují, s počtem souborů v každé. Do čtyř složek stavů (např. `01_ROZPRACOVANE`,
`02_SDILENE`, `03_PUBLIKOVANE`, `04_ARCHIV`) ukládá plán předávání své kopie. **Vytvořit chybějící složky**
doplní chybějící; **Otevřít složku** otevře složku projektu v Průzkumníku.

## Záznam změn a integrita

![Záznam změn a kontrola integrity](../img/cs/26-projects-log.png)

Záznam změn vypisuje všechny změny, nejnovější nahoře: kdo, kdy, co a u kterého výstupu nebo připomínky.
Každý řádek nese kontrolní součet předchozího řádku, takže se pozná řádek změněný nebo smazaný mimo launcher.

**Ověřit integritu** zkontroluje celý záznam a každou sdílenou, publikovanou a archivovanou kopii proti
zaznamenanému kontrolnímu součtu a vypíše, co chybí nebo se změnilo.

Záznam změnu *odhalí*, ale *nezabrání* tomu, aby ho někdo s právem zápisu do složky celý přepsal. Pro důkazní
účely uchovávejte projekt ve verzovaném úložišti (Git, systém správy dokumentů) nebo opatřete publikované
kopie kvalifikovaným časovým razítkem.

## Konvence

![Konvence projektu](../img/cs/27-projects-conventions.png)

Konvence otevřeného projektu: pole identifikátoru kontejneru s povolenými kódy nebo maskami, kódy stavu
jednotlivých stavů, tvar revizí, složky stavů a hodnoty pro připomínky. **Upravit jako JSON…** je změní pro
tento projekt (už sdílené kontejnery si ponechají svá ID), **Uložit jako šablonu…** je použije pro nové
projekty, **Exportovat…** je uloží do souboru.

## Spolupráce s ostatními

- **Jeden správce projektu.** Záznamy jsou soubory ve složce projektu. Pokud by dva lidé současně zapisovali
  do stejného projektu na síťové složce, mohli by si změny přepsat: launcher zamyká zápis jen v rámci jednoho
  počítače.
- **Připomínky si vyměňujte jako BCF** a plán předávání jako CSV. Kolega váš soubor naimportuje do své kopie
  projektu nebo do prohlížeče BIM a pošle vám svůj.
- **Pro důvěrné informace použijte oprávnění ke složkám** (nebo šifrovaný disk); launcher nemá vlastní
  uživatelské účty ani přístupová práva.
- **U zakázky více stran** použijte CDE, které předepisuje objednatel; Projekty vám i tak pomohou udržet
  rozpracované výstupy vlastního týmu a vyměňovat si s ním připomínky v BCF.

## Soukromí

Jména v projektu (vaše, odpovědných osob, řešitelů a autorů komentářů) se ukládají do složky projektu
a do exportovaných souborů, nikam jinam. Používáte-li Projekty v práci, o době uchovávání záznamů rozhoduje
vaše organizace. **Nastavení → Odstranit data launcheru** smaže seznam projektů a vaše šablony, ne však
složky projektů. Viz [PRIVACY.md](../../../PRIVACY.md).
