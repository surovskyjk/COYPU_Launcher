# 3 Soubory

[Obsah](index.md) · Předchozí: [Úvod a nástroje](02-home-and-tools.md) · Další: [Návody a Akademie](04-guides-and-academy.md)

Obrazovka **Soubory** ukáže, co obsahují soubory, které si nástroje COYPU předávají, aniž byste nástroje
spouštěli, a pošle soubor dalšímu nástroji.

![Osa v LandXML na obrazovce Soubory](../img/cs/05-files-landxml.png)

## Výběr souboru

Soubor otevřete třemi způsoby:

- přetáhněte ho z Průzkumníka Windows kamkoli na obrazovku **Soubory** (**Pusťte soubor pro náhled**);
- klikněte na **Otevřít soubor…** a vyberte ho;
- vyberte ho v seznamu **Soubory v pracovní složce**.

**Soubory v pracovní složce** vypisuje soubory v pracovní složce a jejích podsložkách, nejnovější nahoře.
Tlačítka nad seznamem ho filtrují podle typu (**Vše**, **Projekt COYPU Speed**, **Tabulka CSV**,
**Osa v LandXML** atd.); každé ukazuje počet souborů daného typu. Šipky v záhlaví panelu
(**Načíst znovu**) projdou pracovní složku znovu, například když nástroj uložil nový soubor.

Složky projektů tu nejsou; viz [Projekty](08-projects.md).

Má-li COYPU Builder seznam nedávných projektů, je mezi tlačítky i **Nedávné v Builderu**. Ukáže projekty, které jste
v něm naposledy otevřeli nebo uložili, nejnovější nahoře, i ty mimo pracovní složku. Projekt, jehož soubor už neexistuje
nebo je na disku, který neodpovídá, se vynechá. Patří-li soubor do některého z vašich [Projektů](08-projects.md), kliknutí
vede tam. Co bylo otevřeno jen pro čtení, v seznamu není. Launcher seznam jen čte; změníte ho v Builderu.

Launcher soubory jen čte. Nikdy je nemění.

## Co náhled ukazuje

| Soubor | Náhled |
|---|---|
| Osa v LandXML (`.xml`) | Program, který soubor vytvořil, souřadnicový systém; pro každou osu délka, počáteční staničení, počet přímých, přechodnic a oblouků, nejmenší poloměr, **situace** a **podélný profil** |
| Projekt COYPU Speed (`.coypu`) | Verze COYPU Speed, verze formátu, kdy byl uložen, vlastnosti projektu (název, datum, norma, souřadnicový systém…), zda obsahuje data pro COYPU Karto, a trať s délkou, zastávkami a schematickou mapou |
| Projekt COYPU Feeder (`.coypuf`) | Název projektu, verze Feederu, verze formátu, pracovní souřadnicový systém, krok, ve kterém byl uložen, referenční linie z OSM s tečnovým polygonem |
| Tabulka CSV (například zastávky z COYPU Feeder) | První řádky jako tabulka a počet řádků |
| JSON, text | Shrnutí a začátek textu |
| Obrázek (PNG, JPEG, WebP) | Obrázek; soubory SVG se zobrazí jako text |
| Jiné typy (IFC, PDF, DXF, Excel, Word…) | Název, velikost, datum; otevřete je v jejich vlastním programu |

Dole pod každým náhledem rozbalíte název souboru na velikost, datum a úplnou cestu.

### Osa v LandXML

![Situace a podélný profil osy](../img/cs/06-files-landxml-profile.png)

**Situace** kreslí přímé tenkou tmavou čarou, přechodnice čárkovaně a směrové oblouky silnou modrou čarou;
plná tečka značí začátek osy, prázdná její konec. Přechodnice jsou kresleny schematicky přes svůj vrchol — situace slouží k orientaci, ne
k měření. **Podélný profil** ukazuje polygon lomových bodů nivelety s výškou a staničením na osách.

### Projekt COYPU Speed

![Projekt COYPU Speed](../img/cs/07-files-coypu.png)

Projekt COYPU Speed uložený ve formátu 2 nese data pro COYPU Karto. Náhled pak uvádí **Obsahuje data pro COYPU
Karto**, jinak radí projekt otevřít v COYPU Speed a po výpočtu ho znovu uložit.

![Trať projektu COYPU Speed](../img/cs/08-files-coypu-map.png)

Mapa trati je schematická (WGS 84, bez podkladové mapy) a ukazuje zastávky; **Zastávky** rozbalí jejich seznam
s kilometry.

## Předání souboru dál

Tlačítka nad náhledem závisejí na typu souboru.

| Tlačítko | Co udělá |
|---|---|
| **Přidat do COYPU Karto** (`.coypu`) | Zkopíruje projekt do datové složky COYPU Karto (výchozí `Karto\Data\CZ` v pracovní složce). Soubor stejného jména v ní nahradí. Trať na mapě uvidíte po spuštění COYPU Karto nebo po novém načtení jeho dat. |
| **Otevřít v COYPU Builder** (LandXML, `.coypu`, `.coypub`) | Spustí COYPU Builder z jeho zdrojového kódu s tímto souborem. Dostupné, jakmile je složka se zdrojovým kódem nastavena (viz [Úvod a nástroje](02-home-and-tools.md#coypu-builder-ze-zdrojového-kódu)). |
| **Otevřít jen pro čtení** (`.coypub`) | Spustí COYPU Builder s tímto projektem pro čtení. Builder soubor nezamkne, někdo jiný ho tedy může zároveň upravovat, a změny odmítne. **Save As…** vytvoří kopii, kterou upravovat lze. Platí to, dokud v okně neotevřete jiný soubor. Builder, který to ještě neumí, se nespustí. |
| **Zobrazit ve složce** | Otevře složku v Průzkumníku Windows s vybraným souborem. |
| **Otevřít ve výchozí aplikaci** | Otevře soubor v programu, který Windows pro daný typ používají. |

Z bezpečnostních důvodů je **Otevřít ve výchozí aplikaci** nabízeno jen pro dokumenty a data — PDF, obrázky,
CSV, text, Markdown, HTML, JSON, GeoJSON, XML, LandXML, Excel, Word a DXF. Programy, skripty a zástupce
Launcher tímto způsobem nikdy neotevírá.

## Omezení

Velké soubory Launcher čte jen v rozsahu, který náhled potřebuje: LandXML do 512 MB, obrázky do 20 MB, prvních
256 kB textového souboru. Grafy se prořeďují na 20 000 bodů; tvar zůstává stejný.
