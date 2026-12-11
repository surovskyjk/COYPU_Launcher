# 4 Návody a Akademie

[Obsah](index.md) · Předchozí: [Soubory](03-files.md) · Další: [Data a složky](05-data-and-folders.md)

## Návody

![Seznam návodů](../img/cs/09-guides.png)

Obrazovka **Návody** vás krok za krokem provede řetězcem COYPU. Každá karta ukazuje, které nástroje návod
používá a kolik jeho kroků máte hotových.

| Návod | Co uděláte |
|---|---|
| **První kroky** | Připravíte launcher, pracovní složku, nástroje a příručky. |
| **Z OpenStreetMap do mapy jízdních dob** | Hlavní řetězec: najdete trať v COYPU Feeder, proložíte a exportujete její osu, v COYPU navrhnete převýšení, spočítáte rychlosti a jízdní doby a v COYPU Karto trať vykreslíte do mapy jízdních dob. |
| **Trať v COYPU Builder** | Otevřete osu nebo projekt COYPU v COYPU Builder a prohlédnete si trať ve 3D. |
| **Dotčené pozemky v TrackDesignUtility** | Najdete pozemky katastru, kterých se stavba dotýká, a exportujete výsledky; správně naložíte s osobními údaji vlastníků. |
| **COYPU Designer — připravujeme** | Co bude plánovaný nástroj pro železniční spodek umět. |

![Návod krok za krokem](../img/cs/10-guide-osm-to-map.png)

Návod otevřete kliknutím na jeho kartu. Každý krok říká, co udělat ve kterém nástroji, s popisky jeho
rozhraní, a nabízí tlačítka pro daný krok:

- **Spustit …** nebo **Nainstalovat …** — spustí nebo nainstaluje nástroj, který krok potřebuje;
- **Otevřít …** — otevře podsložku pracovní složky v Průzkumníku Windows;
- **Příručka: …** — otevře odpovídající kapitolu příručky nástroje na GitHubu;
- **Otevřít Soubory**, **Otevřít Nástroje**, **Otevřít Nastavení** — přepnou na danou obrazovku launcheru.

Po dokončení kroku zaškrtněte **Označit jako hotové**. Postup se ukládá v tomto počítači (v nastavení
launcheru), launcher tedy můžete zavřít a pokračovat později. **Začít znovu** zruší zaškrtnutí celého návodu.

Návody popisují nástroje ve stavu, v jakém byly vydány v době vydání launcheru. Pokud se rozhraní nástroje
liší, platí jeho vlastní příručka.

## Akademie

![Akademie](../img/cs/11-academy.png)

**Akademie** vysvětluje železniční inženýrství, na kterém nástroje COYPU stojí. Má čtyři karty.

### Články

Osm krátkých článků, u každého doba čtení:

1. Geometrie osy koleje: přímé, oblouky a přechodnice
2. Převýšení a rychlost v obloucích
3. Jak funguje výpočet jízdní doby
4. Výškové řešení a terén
5. Souřadnice, staničení a LandXML
6. Železniční data z OpenStreetMap
7. Železniční síť Česka
8. Železniční spodek a pozemky

![Článek](../img/cs/12-academy-article.png)

Články vysvětlují principy na řešených příkladech a vzorcích a končí svými zdroji.

![Vzorce a řešený příklad](../img/cs/13-academy-article-formula.png)

Články Akademie vysvětlují principy. Návrhové hodnoty a limity určují platné normy a předpisy, ne tyto
články.

### Slovník

![Slovník](../img/cs/14-academy-glossary.png)

Železniční pojmy česky, anglicky a německy, s krátkou poznámkou tam, kde si pojmy přesně neodpovídají. Pole
**Hledat ve slovníku…** hledá ve všech třech jazycích najednou; na diakritice nezáleží.

### Příručky

![Příručky všech nástrojů](../img/cs/15-academy-manuals.png)

Každý nástroj COYPU má ve svém repozitáři podrobnou příručku v češtině a angličtině. Tlačítka **česky**
a **anglicky** ji otevřou na GitHubu ve vašem prohlížeči. U repozitáře, který zatím není veřejný, karta uvádí
**Repozitář zatím není veřejný** a příručku nelze otevřít, dokud veřejný nebude.

### Zdroje

Oficiální a otevřené zdroje v pěti skupinách: **Otevřená data a mapy**, **Česká infrastruktura a katastr**,
**Evropský železniční rámec**, **Datové formáty a souřadnice** a **Ochrana osobních údajů**. Technické normy
(ČSN, EN) jsou chráněné texty; Akademie je pouze jmenuje — používejte platné vydání z oprávněného zdroje.
Zákony, nařízení EU a TSI jsou volně dostupné; odkazy na ně najdete v části **Předpisy a normy**.

Launcher otevírá odkazy jen na adresy ze svého seznamu povolených stránek.

## Předpisy a normy

![Předpisy a normy](../img/cs/19-references.png)

Obrazovka **Předpisy a normy** uvádí nejdůležitější právní předpisy, normy a předpisy pro projektování
železnic a drážní dopravu v pěti skupinách. Odkazy nahoře přeskočí na skupinu.

| Skupina | Obsah | Odkazuje na |
|---|---|---|
| **Právní předpisy ČR** | zákon o dráhách, vyhláška o stavebním a technickém řádu drah, dopravní řád drah, interoperabilita, stavební zákon, liniový zákon, vyvlastnění, katastr | e-Sbírku (elektronickou Sbírku zákonů) |
| **Evropské předpisy a TSI** | směrnice o interoperabilitě a bezpečnosti, jednotný evropský železniční prostor, TEN-T, TSI (infrastruktura, energie, řízení a zabezpečení, provoz, osoby s omezenou schopností pohybu, tunely), RINF, CSM | EUR-Lex v jazyce rozhraní |
| **Technické normy** | ČSN 73 6360, 73 6320, 73 6380, 73 6201 a hlavní normy EN (prostorová poloha koleje, kvalita geometrie koleje, průjezdné průřezy, zatížení od železniční dopravy, vibrace, trolejové vedení, RAMS) | vyhledávání ČAS a službu ČSN online (normy se prodávají, proto bez přímého odkazu) |
| **Předpisy Správy železnic** | S3, S3/2, S4, S4/4, D1, SM011 a TKP | seznam předpisů na Portálu provozování dráhy |
| **Úřady, registry a přehledy** | prohlášení o dráze, Drážní úřad, ministerstvo dopravy, ERA (TSI, RINF), TEN-T | oficiální stránky |

**Otevřít** otevře položku v prohlížeči. Přehled slouží k orientaci, nejde o právní radu: vždy vycházejte ze
znění, které zveřejňuje vydavatel, protože zákony i evropské předpisy se mění a normy vycházejí v nových
vydáních.
