# Audit souladu s právem a normami — COYPU Launcher se sekcí Projekty (CDE)

*[English version](AUDIT.md)*

| | |
|---|---|
| Předmět | COYPU Launcher, verze po 0.1.0 (přidává sekci Projekty: místní společné datové prostředí s připomínkami BCF) |
| Datum | 11. prosince 2026 |
| Rozsah | Launcher a jeho modul Projekty (CDE) ve vztahu k právu EU a ČR a k mezinárodním a českým normám pro inženýrský software a pro správu informací ve stavebnictví. Nástroje COYPU, které launcher instaluje, jsou samostatné programy a nejsou předmětem auditu. |
| Povaha | Sebehodnocení projektu jako podklad pro rozhodování. **Nejde o právní radu ani o certifikaci.** |

## Jak se kontrolovalo a s jakými omezeními

Kontrola vychází ze zdrojového kódu, testů a publikovaných textů předpisů a norem. Relace, která audit
psala, neměla přímý přístup k většině primárních zdrojů (EUR-Lex, e-Sbírka, zakonyprolidi.cz, iso.org,
buildingsmart.org, agenturacas.gov.cz, spravazeleznic.cz). Údaje proto pocházejí z výtahů vyhledávačů
a ze sekundárních zdrojů. Výjimkou jsou schémata BCF, která byla stažena z repozitáře buildingSMART
na GitHubu a použita k ověření výstupu launcheru. Každé zjištění má úroveň jistoty:

- **Vysoká** — shoda více zdrojů, nebo ověřeno přímo (kód, schéma, testy).
- **Střední** — z katalogů norem nebo spolehlivých sekundárních zdrojů; před použitím ověřte v primárním textu.
- **Nízká** — jediný nebo nejistý zdroj; berte jako vodítko, ne jako fakt.

Než se o cokoli opřete ve smlouvě nebo v zadávacím řízení, přečtěte si citované ustanovení v úředním znění.

## Shrnutí

| Oblast | Týká se launcheru? | Výsledek |
|---|---|---|
| Akt o kybernetické odolnosti (EU) 2024/2847 | Ne, dokud je zdarma a bez monetizace | Postupy už odpovídají jeho duchu (soupis komponent, politika hlášení zranitelností, kontrolní součty) |
| Směrnice o odpovědnosti za vadné výrobky (EU) 2024/2853 | Ne, dokud se nedodává v rámci obchodní činnosti | — |
| Zákon o kybernetické bezpečnosti č. 264/2025 Sb. (NIS2) | Žádná přímá povinnost autora | Pomáhá regulovaným uživatelům při prověrce dodavatelů |
| GDPR a zákon č. 110/2019 Sb. | Autoři osobní údaje nezpracovávají; **organizace uživatelů ano**, v záznamech projektů | PRIVACY.md doplněn o CDE; doporučení k minimalizaci údajů |
| Zákon č. 127/2005 Sb., § 89 odst. 3 | Žádné cookies ani sledování | V souladu |
| Zákon č. 424/2023 Sb. (EAA) | Ne (B2B software pro počítače není vyjmenovaný výrobek) | WCAG 2.1 AA dobrovolně |
| Akt o umělé inteligenci (EU) 2024/1689, čl. 50 | Kreslení maskoti nevyžadují označení | Uvedení původu je dobrovolné |
| Autorský zákon č. 121/2000 Sb. | Ano | Kód pod licencí MIT; viz poznámka ke grafice |
| Ochranné známky (OSMF, buildingSMART) | Ano | **Z maskotů odstraněny dvě napodobeniny log**; doplněno prohlášení o nezávislosti |
| Stavební zákon č. 283/2021 Sb., vyhláška č. 131/2024 Sb. | Jen kontext | Česká železniční šablona sleduje členění dokumentace A–E |
| Zákon č. 330/2025 Sb. (BIM, účinnost 1. 1. 2027) | Jen kontext | Otevřené formáty (BCF, IFC, CSV) a postup podle ISO 19650 pomáhají uživatelům |
| ISO 19650-1/-2 (CDE, předávání) | Dobrovolné | **V souladu** se čtyřmi stavy informací a metadaty kontejnerů; mezery níže |
| ISO 19650-5, ISO/IEC 27001 | Dobrovolné | Opatření přiřazena; jen místní úložiště, bez vlastního řízení přístupu |
| BCF 3.0 (buildingSMART) | Dobrovolné | Export ověřen proti oficiálním XSD; import 2.1 a 3.0 |
| ČSN EN 50716:2023 (software pro železnici) | Ne (projekční pomůcka, ne železniční aplikační software) | — |

## 1. Právo EU a ČR

### 1.1 Akt o kybernetické odolnosti — nařízení (EU) 2024/2847

- Ohlašovací povinnosti podle čl. 14 platí od 11. 9. 2026, zbytek nařízení od 11. 12. 2027 (čl. 71). *Vysoká.*
- Svobodný a otevřený software spadá do působnosti jen tehdy, je-li dodáván v rámci obchodní činnosti;
  software bez monetizace ne (body odůvodnění 17–19; pokyny Komise z listopadu 2026). „Správce softwaru
  s otevřeným zdrojovým kódem“ (čl. 3 bod 14, čl. 24) je právnická osoba, jednotlivec jím není.
  *Vysoká u dat, střední u čísel bodů odůvodnění.*
- **Zjištění:** launcher je zdarma, bez placených funkcí a placené podpory, a proto mimo působnost.
  Zpoplatnění softwaru, podpory nebo funkcí či pravidelné sponzorství vázané na produkt by vyžadovalo nové
  posouzení.
- Už zavedeno: politika hlášení zranitelností (SECURITY.md, soukromé hlášení na GitHubu), generovaný soupis
  komponent třetích stran (THIRD_PARTY_NOTICES.md), kontrolní součty SHA-256 všech vydání, žádný přístup
  k síti bez souhlasu, žádná výchozí hesla.

### 1.2 Odpovědnost za vadné výrobky — směrnice (EU) 2024/2853

- Software je výrobek (čl. 4 bod 1). Svobodný a otevřený software vyvinutý nebo dodávaný mimo obchodní
  činnost je vyloučen (čl. 2 odst. 2, bod odůvodnění 14). *Vysoká.*
- Lhůta pro provedení uplynula 9. 12. 2026. Česká transpozice se připravuje novelou občanského zákoníku
  (89/2012 Sb., § 2939 a násl.); ke dni auditu nebylo nalezeno číslo ve Sbírce. *Střední až nízká.*
- **Zjištění:** netýká se, dokud je launcher zdarma a nesbírá osobní údaje. Licence MIT a stránka
  O aplikaci uvádějí, že software je poskytován bez záruky a výsledky musí ověřit kvalifikovaná osoba.

### 1.3 Kybernetická bezpečnost — NIS2 a zákon č. 264/2025 Sb.

- Zákon č. 264/2025 Sb., o kybernetické bezpečnosti, účinný od 1. 11. 2025, s vyhláškami č. 408/2025 Sb.
  (regulované služby), 409/2025 Sb. a 410/2025 Sb. (bezpečnostní opatření vyššího a nižšího režimu)
  a 334/2025 Sb. (portál NÚKIB). *Vysoká.*
- Povinnosti mají poskytovatelé regulovaných služeb, kteří řídí své dodavatele (vyhláška č. 409/2025 Sb.
  definuje „významného dodavatele“). Volně stažený nástroj není smluvní dodávka. *Střední.*
- **Zjištění:** autor nemá přímou povinnost. Regulovaná organizace (např. provozovatel dráhy) může při
  hodnocení dodavatelů využít kontrolní součty vydání, soupis komponent a SECURITY.md.

### 1.4 Osobní údaje a elektronické komunikace

- GDPR (nařízení (EU) 2016/679), zákon č. 110/2019 Sb. *Vysoká.* Zákon č. 127/2005 Sb., § 89 odst. 3
  (souhlas s ukládáním informací do koncového zařízení, s výjimkou nezbytně nutného). *Střední.*
- **Zjištění:**
  - Launcher autorům nic neposílá: žádné účty, telemetrie ani analytika. Kontrola vydání na GitHubu je
    vypnutá, dokud ji uživatel nezapne. *Vysoká (kontrola kódu).*
  - **Nově s CDE:** jméno uživatele („Vaše jméno v záznamech“) se zapisuje do záznamů projektu (`.coypu-cde`
    ve složce projektu) a do exportovaných souborů BCF a CSV, stejně jako jména osob, kterým jsou přiděleny
    výstupy a připomínky. Správcem je **organizace uživatele**, ne autoři. Launcher jméno ukládá jen do
    svého souboru nastavení a nikam ho neodesílá.
  - Záznam změn je jen pro připisování a řetězený kontrolními součty, takže jméno z něj nelze odstranit bez
    porušení kontroly integrity. Je to záměr (auditní stopa podle ISO 19650), ale je to v napětí s právem
    na výmaz. **Doporučení:** podepisujte iniciálami, osobním číslem nebo kódem role, pokud to organizace
    preferuje, a záznamy projektů uchovávejte podle jejích skartačních pravidel.
  - Žádné cookies ani podobné identifikátory; rozhraní nic nenačítá z internetu (přísná Content Security
    Policy). *Vysoká.*
- **Provedeno:** PRIVACY.md nově popisuje záznamy CDE, kde jsou a kdo je spravuje.

### 1.5 Přístupnost

- Směrnice (EU) 2019/882 a zákon č. 424/2023 Sb. (účinný od 28. 6. 2025) se vztahují jen na vyjmenované
  spotřebitelské výrobky a služby. *Vysoká.*
- Předpoklad shody dává stále EN 301 549 V3.2.1 (WCAG 2.1 AA); V4.1.1 vyšla v září 2026, ale v Úředním
  věstníku zatím citována není. WCAG 2.2 je ISO/IEC 40500:2025. *Vysoká.*
- **Zjištění:** pro B2B inženýrský software to není povinné. Launcher dobrovolně sleduje WCAG 2.1 AA
  (ovládání klávesnicí, viditelné zaměření, popsaná pole formulářů, kontrast, omezení animací). CDE
  rozlišuje stavy informací a stavy připomínek tvarem **i** barvou, ne jen barvou.
- **Neprovedeno:** test se čtečkou obrazovky a formální audit podle EN 301 549.

### 1.6 Umělá inteligence — nařízení (EU) 2024/1689

- Čl. 50 (transparentnost) platí od 2. 8. 2026. Označování syntetického obsahu je povinností *poskytovatele*
  generujícího systému (čl. 50 odst. 2); *zavádějící subjekt* musí upozornit jen na deep fakes (čl. 50
  odst. 4, čl. 3 bod 60). *Vysoká.*
- Launcher neobsahuje systém AI a kreslení maskoti nejsou deep fakes. **Povinnost označení nevzniká.**

### 1.7 Autorské právo a licence — zákon č. 121/2000 Sb.

- Počítačové programy jsou chráněny jako díla literární (§ 2 odst. 2, § 65); autorem je fyzická osoba (§ 5).
  Městský soud v Praze rozhodl, že obrázek vytvořený AI není dílem (rozsudek z 11. 10. 2023,
  č. j. 10 C 13/2023-16). *Vysoká.*
- **Zjištění:**
  - Kód je chráněn a licencován pod MIT; komponenty třetích stran a jejich licence jsou v THIRD_PARTY_NOTICES.md.
  - Výřez Data200 ČÚZK na mapě úvodní obrazovky se používá podle CC BY 4.0 s uvedením zdroje a popisem změn.
  - **Grafika:** byli-li maskoti a ikony vytvořeni generativním nástrojem, pravděpodobně nejsou chráněni
    autorským právem, pokud k nim člověk nepřidal podstatnou tvůrčí práci. **Doporučení:** nenárokujte k nim
    výlučná práva, ověřte podmínky použitého nástroje a originály do repozitáře neukládejte (ukládají se jen
    překódované soubory bez metadat).

### 1.8 Ochranné známky a nezávislost

- OpenStreetMap: samotné slovo lze použít k věcnému odkazu; logo vyžaduje svolení a nesmí se upravovat;
  OSMF doporučuje prohlášení o nezávislosti. *Střední až vysoká.*
- „IFC“ a loga IFC jsou ochranné známky buildingSMART International; certifikační loga patří jen
  certifikovanému softwaru. *Střední.*
- **Nalezeno a opraveno:**
  - na tabletu maskota Builder byly dvě **napodobeniny loga IFC**; byly přemalovány neutrálním příčným řezem
    a ikonou dokumentu, zůstal jen prostý text „IFC“;
  - na tabletu maskota Feeder byla **napodobenina loga OpenStreetMap**; nahradil ji neutrální špendlík na
    mapě, zůstalo jen samotné slovo.
- **Provedeno:** stránka O aplikaci a README uvádějí, že COYPU není spojeno s OpenStreetMap Foundation,
  buildingSMART International, ČÚZK ani Správou železnic a že názvy slouží jen k popisu kompatibility.
  Launcher si nikde nenárokuje certifikaci IFC ani BCF.

### 1.9 Stavební právo, BIM a zadávání veřejných zakázek (kontext)

- Stavební zákon č. 283/2021 Sb.: pro vyhrazené stavby včetně drah od 1. 1. 2024, pro ostatní od
  1. 7. 2024. Vyhláška č. 131/2024 Sb., o dokumentaci staveb, účinná od 1. 7. 2024; dokumenty se podávají
  elektronicky přes portál stavebníka (vyhláška č. 190/2024 Sb.). BIM je přípustný, ne povinný. *Střední.*
- Zákon č. 330/2025 Sb., o správě informací o stavbě a vystavěném prostředí: obecná účinnost 1. 1. 2027,
  další etapy později; zavádí povinný BIM u nadlimitních veřejných zakázek na stavební práce státu
  a obdobných zadavatelů. *Střední až vysoká.*
- Zákon č. 134/2016 Sb., § 103 odst. 3: zadavatel může požadovat elektronické nástroje pro modelování
  stavebních informací; nejsou-li obecně dostupné, musí zajistit náhradní přístup (směrnice 2014/24/EU,
  čl. 22 odst. 4). *Střední.*
- Správa železnic: směrnice SM011 „Dokumentace staveb Správy železnic“ (účinná od 8. 4. 2022) stanoví
  stupně dokumentace; pravidla BIM jsou ve smluvních dokumentech (BIM protokol, EIR, vzor BEP,
  klasifikace CCI, datový standard). *Střední.*
- **Zjištění:** nic z toho software nezavazuje. Mluví to pro otevřené formáty (BCF, IFC, CSV), stavy podle
  ISO 19650 a upravitelné šablony, které CDE nabízí. Česká železniční šablona sleduje členění A–E podle
  vyhlášky č. 131/2024 Sb. a uvádí, že přednost má BIM protokol a EIR objednatele.

## 2. Normy

### 2.1 ISO 19650 — správa informací pomocí BIM

Části a české převzetí: ČSN EN ISO 19650-1 (10/2019), -2 (12/2019), -3, -4, -5 (02/2021), -6 (07/2025).
Revize částí 1–2 jsou ve stadiu DIS; nové vydání zatím nevyšlo. *Vysoká u ISO, střední až vysoká u ČSN.*

| Požadavek | Řešení | Stav |
|---|---|---|
| Informační kontejnery s jednoznačným ID podle dohodnuté konvence | ID složené z polí šablony; kontrola při psaní; jedinečné v projektu; po sdílení uzamčené | Splněno |
| Čtyři stavy: rozpracováno, sdíleno, publikováno, archiv | Čtyři stavy se složkami; přechody podle normy (WIP → sdíleno → publikováno; cokoli → archiv; přepracování zpět do WIP) | Splněno |
| Metadata kontejneru: kód stavu, revize, klasifikace | Kód stavu a revize kontrolované podle šablony; klasifikace **zatím ne** | Částečně — mezera G1 |
| Kontrola, revize a schválení před sdílením a publikací | Každý přechod vyžaduje kód stavu cílového stavu a revizi dohodnutého tvaru; publikace ověří SHA-256 sdílené kopie | Splněno jako postup; identita schvalovatele není ověřena (G2) |
| Sdílené informace se po sdílení nemění | Kopie se vždy vytvářejí nové, nepřepisují se; publikované jsou jen pro čtení; nahrazené jdou do archivu; SHA-256 zaznamenán | Splněno |
| Auditní stopa | Záznam změn jen pro připisování, řetězený SHA-256; „Ověřit integritu“ kontroluje záznam i kopie | Splněno; prokazuje změnu, ale nezabrání jí (G3) |
| Plán předávání (TIDP/MIDP) s milníky a odpovědnostmi | Plán předávání: milník, termín, odpovědná osoba, hotovo, označení po termínu; import a export CSV | Splněno pro jeden tým; slučování plánů více týmů je ruční |
| Požadavky na informace (EIR), BEP | Nemodeluje se; šablony nesou pojmenování, kódy a složky dohodnuté v BEP | Mimo rozsah |
| Řízení přístupu podle rolí a bezpečnost (ISO 19650-5) | Spoléhá na oprávnění operačního systému ke složkám | Mezera G4 |

**Sekce Projekty je „v souladu s postupy ISO 19650“, není certifikovaná.** Je to místní CDE pro jednoho
uživatele: pomáhá dodržet konvenci, ale není řešením CDE pro projekt více stran ve smyslu ISO 19650-1,
kap. 12 (bez serveru, ověřování uživatelů a přístupových práv).

### 2.2 Pojmenování, kódy stavu a revize

- Šablona ISO 19650 sleduje britskou národní přílohu k BS EN ISO 19650-2 (vydání 2021): ID
  Projekt–Zhotovitel–Objem/Systém–Podlaží/Umístění–Typ–Role–Číslo; kódy stavu S0–S4, A1 a CR;
  revize P01.01, P01, C01. *Střední (text BSI nebyl otevřen).*
- Českou národní tabulku pojmenování ani kódů stavu se nalézt nepodařilo; Agentura ČAS vydává metodiky
  k CDE a k používání ČSN EN ISO 19650. Česká železniční šablona je proto vzor a přednost má BIM protokol
  každé zakázky. *Střední.*
- Šablony jsou soubory JSON, při importu se kontrolují (limit velikosti, odmítnutí neznámých polí,
  vyhrazené názvy polí, masky). Lze je importovat, exportovat, kopírovat a upravovat.

### 2.3 BCF — BIM Collaboration Format (buildingSMART)

- Export BCF 3.0 (`bcf.version`, `extensions.xml`, `project.bcfp`, `documents.xml`, `markup.bcf`, obrázky
  a pohledy). Každá část byla ověřena nástrojem `xmllint` proti oficiálním XSD BCF 3.0 (tag `v3.0`
  repozitáře buildingSMART/BCF-XML). GUID malými písmeny, časy v UTC. *Vysoká.*
- Import BCF 2.0/2.1 a 3.0, slučování podle GUID (novější téma vyhrává, komentáře se slučují podle GUID).
- **Omezení:** soubory pohledů BCF 2.1 (`.bcfv`) se při exportu do 3.0 předávají beze změny a čtečka 3.0
  je nemusí přijmout; obrázky se zachovají. Rozhraní BCF API (REST) není implementováno.

### 2.4 IFC 4.3 — ISO 16739-1:2024

Launcher IFC nečte ani nezapisuje; připomínky mohou odkazovat na soubory IFC a dokumenty. Export IFC 4.3
plánuje COYPU Builder. IFC 4.3 pokrývá železniční osu včetně přechodnic. *Vysoká.*

### 2.5 Klasifikace — ISO 12006-2 a CCI

ISO 12006-2:2015 (ČSN ISO 12006-2, 2017) je rámec; CCI je na něm založený klasifikační systém podporovaný
Agenturou ČAS a používaný ve smluvních dokumentech BIM Správy železnic. *Střední až vysoká.*
**Mezera G1:** šablony zatím nemají pole klasifikace.

### 2.6 Informační bezpečnost — ISO 19650-5:2020 a ISO/IEC 27001:2022 (+ Amd 1:2024)

Normy platí pro organizace, ne pro program; tabulka ukazuje, která opatření přílohy A software podporuje.

| Opatření (ISO/IEC 27001:2022, příloha A) | Podpora v launcheru |
|---|---|
| 5.33 Ochrana záznamů; 8.15 Logování | Řetězený záznam změn; ověření integrity |
| 8.24 Kryptografie | SHA-256 pro stahování, kopie i záznam |
| 8.25–8.28 Bezpečný vývoj a programování | Typované rozhraní, kontrola vstupů, limity, testy na nebezpečné vstupy, `clippy -D warnings`, audit závislostí |
| 8.7 Ochrana proti malwaru | Stahování jen přes HTTPS z GitHubu s ověřením kontrolních součtů; ze souborů projektu se nespouští kód |
| 8.12 Prevence úniku dat | CDE nepoužívá síť; nic neopustí počítač, dokud to uživatel sám neexportuje |
| 5.15–5.18 Řízení přístupu | **Není** — spoléhá na oprávnění ke složkám (G4) |

### 2.7 Kvalita a životní cyklus softwaru

ISO/IEC 25010:2023 (model kvality) a ISO/IEC/IEEE 12207:2026 (procesy životního cyklu; nahrazuje vydání
2017). *Vysoká / střední až vysoká.* Projekt je sleduje neformálně: požadavky v issues, revize před
sloučením, automatické testy (Rust a TypeScript), kontrolní součty vydání, historie v Gitu. Formální systém
řízení kvality nemá.

### 2.8 Software pro železnici — ČSN EN 50716:2023

EN 50716:2023 „Drážní zařízení — Požadavky na vývoj softwaru“ nahrazuje EN 50128 a EN 50657 a týká se
softwaru zabezpečovacích, řídicích a palubních systémů. *Střední až vysoká.* Kancelářská projekční pomůcka
není železniční aplikační software, a je tedy **mimo rozsah**. Klasifikace nástrojů by se uplatnila jen
tehdy, kdyby výstup COYPU vstupoval do bezpečnostně relevantního softwaru.

### 2.9 LandXML 1.2

Odvětvové schéma de facto (LandXML.org, 2008), ne norma ISO, CEN ani OGC; formální normou pro osy je
IFC 4.3. *Střední až vysoká.* Používají ho COYPU Feeder a COYPU; launcher ho jen zobrazuje.

## 3. Bezpečnostní posouzení modulu Projekty (CDE)

| Hrozba | Opatření | Ověřeno |
|---|---|---|
| Nebezpečný archiv BCF (zip bomba, únik z cesty, symbolické odkazy, obří položky) | Limity: soubor 300 MB, 20 000 položek, 50 MB na položku, celkem 1 GiB, kompresní poměr ≤ 200 u velkých položek; kontrola každé cesty; odkazy odmítnuty | Jednotkové testy s nebezpečnými archivy |
| Útoky přes XML (expanze entit, externí entity) | Vlastní omezený parser: bez DOCTYPE, bez neznámých entit, hloubka ≤ 32, ≤ 50 000 uzlů | Jednotkové testy (billion laughs, XXE) |
| Vložení vzorce do CSV při otevření plánu v tabulkovém procesoru | Buňky začínající `=`, `+`, `-`, `@`, tabulátorem nebo CR dostanou předponu `'` | Jednotkové testy |
| Příliš velké nebo vadné vstupy (CSV, šablony, obrázky) | Limity řádků, buněk a velikosti; JSON s neznámými poli odmítnut; obrázky podle hlavičky, ≤ 5 MB, ≤ 1500 px | Jednotkové testy |
| Zápis mimo projekt nebo do jeho záznamů | Každá cesta se vyhodnotí uvnitř kořene projektu; `.coypu-cde` jako cíl odmítnut; symbolické odkazy se nenásledují | Jednotkové testy |
| Změna sdílených či publikovaných informací | Kopie se vytvářejí jen jako nové soubory; publikované jen pro čtení; SHA-256 zaznamenán a před publikací znovu ověřen | Jednotkové testy |
| Neodhalená úprava záznamů | Řetězený záznam změn; kontrola integrity záznamu i kopií | Jednotkové testy |
| Přístup webového rozhraní k libovolným souborům | Projekty se oslovují identifikátorem z registru; cesty jen ze systémových dialogů s kontrolou v Rustu; jen oprávnění `dialog:allow-open` a `dialog:allow-save` | Kontrola kódu |
| Vložení skriptu do rozhraní | Text se vkládá jako textové uzly; přísná CSP bez vložených skriptů a stylů | Kontrola kódu |
| Souběžný zápis ze dvou oken | Jeden zámek zápisu v procesu | Kontrola kódu |

**Zbytková rizika:**

- **G3** — záznam změn odhalí úpravu, ale nezabrání jí: kdo má právo zápisu do složky, může přepsat celý
  řetězec. Pro důkazní účely uchovávejte projekt ve verzovaném úložišti (Git, systém správy dokumentů)
  nebo opatřete publikované kopie kvalifikovaným elektronickým časovým razítkem (eIDAS).
- **G4** — žádné vlastní řízení přístupu. Pro důvěrné informace (citlivé podle ISO 19650-5) použijte
  oprávnění ke složkám, šifrovaný disk nebo spravované CDE.
- **G5** — není určeno pro souběžný zápis více lidí do jednoho projektu na síťové složce: chybí zamykání
  souborů mezi počítači. Záznamy má spravovat jeden člověk, ostatní si vyměňují soubory BCF a CSV.
- **G2** — jméno autora zadává uživatel sám; identifikuje, ale neověřuje.

## 4. Opatření

Provedeno v tomto vydání:

1. Z maskotů odstraněny napodobeniny log (IFC, OpenStreetMap); originály grafiky nejsou v repozitáři.
2. Prohlášení o nezávislosti na stránce O aplikaci a v README.
3. PRIVACY.md doplněn o záznamy CDE.
4. Bezpečnostní opatření a testy CDE podle kapitoly 3.
5. Stránka O aplikaci cituje ISO/IEC/IEEE 12207:2026 a uvádí, že CDE je v souladu s postupy ISO 19650,
   ne certifikované.

Doporučeno dále:

| # | Opatření | Proč |
|---|---|---|
| G1 | Volitelné pole klasifikace (CCI / ISO 12006-2) v šablonách a metadatech | ISO 19650-1, 12.1; smlouvy Správy železnic |
| G2 | Volitelný krok kontroly druhou jmenovanou osobou před publikací | ISO 19650-2, kontrola–revize–schválení |
| G3 | Export podepsaného nebo časově razítkovaného přehledu publikovaných kopií | Důkazní hodnota |
| G4–G5 | Popsaný způsob použití se spravovaným CDE nebo Gitem | Projekty více stran, ISO 19650-5 |
| — | Strojově čitelný SBOM (CycloneDX) u vydání | Praxe podle CRA, prověrky dodavatelů |
| — | Podepisování instalačního programu | Integrita, méně varování SmartScreen |
| — | Test se čtečkou obrazovky podle EN 301 549 V3.2.1 | Přístupnost |
| — | Převod pohledů BCF 2.1 na 3.0 při exportu | Shoda s BCF 3.0 |
| — | Ověřit českou transpozici směrnice o odpovědnosti za výrobky po jejím vyhlášení | Odpovědnost |

## 5. Zdroje

Seznam primárních zdrojů je v [anglické verzi](AUDIT.md#5-sources).
