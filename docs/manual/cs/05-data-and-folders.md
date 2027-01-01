# 5 Data a složky

[Obsah](index.md) · Předchozí: [Návody a Akademie](04-guides-and-academy.md) · Další: [Nastavení a soukromí](06-settings-and-privacy.md)

![Obrazovka Data a složky](../img/cs/16-folders.png)

Obrazovka **Data a složky** ukazuje, kde nástroje uchovávají vaši práci, své programy a vlastní data, u každé
složky s velikostí a počtem souborů. Tlačítka vedle složky — **Otevřít složku** (otevře ji v Průzkumníku
Windows) a **Kopírovat cestu** (zkopíruje cestu do schránky) — vám ji pomohou najít.

## Pracovní složka

Pracovní složka je jediná složka, kde se potkávají vstupy a výstupy všech nástrojů. Výchozí je
`Dokumenty\COYPU`. Launcher v ní vytvoří tyto podsložky:

| Složka | Obsah |
|---|---|
| `Feeder\` | osy v LandXML, projekty `.coypuf` a soubory CSV se zastávkami z COYPU Feeder |
| `COYPU\` | projekty `.coypu` a protokoly z COYPU Speed |
| `Karto\Data\CZ\` | projekty `.coypu`, které COYPU Karto kreslí do mapy |
| `Karto\Exports\` | mapy PDF, PNG a HTML exportované z COYPU Karto |
| `Builder\` | dokumenty COYPU Builder |
| `TrackDesignUtility\` | datová složka COYPU Cadastre |

Zapíše také krátký `README.txt` s popisem těchto složek a `Karto\karto.local.json`, místní konfiguraci, podle
které COYPU Karto používá `Karto\Data\CZ` a `Karto\Exports`. Tento soubor launcher zapíše jen tehdy, když
ještě neexistuje; změníte-li složky přímo v COYPU Karto, launcher se řídí vaší volbou (například u **Přidat do
COYPU Karto**).

Nástroje nemusejí ukládat do pracovní složky, launcher však na obrazovce **Soubory** vypisuje jen soubory
z ní a návody se na tyto složky odkazují. V každém nástroji proto při ukládání a exportu volte odpovídající
podsložku pracovní složky.

Launcher pracovní složku jen čte. Zapisuje do ní pouze na váš pokyn: když vytváří výše uvedené složky, když
přidáváte projekt do COYPU Karto a když pracujete s [projektem](08-projects.md), který v ní leží (ve výchozím stavu
v `Projects\`). Vaše soubory v ní zůstanou při aktualizaci i odinstalaci nástroje, a dokonce
i po odstranění dat launcheru.

- **Vytvořit pracovní složky** vytvoří ty z výše uvedených složek, které chybějí.
- **Změnit pracovní složku…** zvolí jinou složku. Soubory se nepřesouvají; chcete-li je mít na novém místě,
  přesuňte je sami a klikněte na **Vytvořit pracovní složky**.

## Nainstalované nástroje

| Složka | Obsah |
|---|---|
| **Složka nástrojů** | Všechny nástroje nainstalované launcherem, `Tools\<nástroj>\<verze>`. Výchozí `%LOCALAPPDATA%\COYPU Launcher\Tools`. |
| **Stažené balíčky** | Balíčky, které launcher právě stahuje. Ikona koše (**Smazat stažené balíčky**) je smaže. |
| řádek pro každý nástroj | Složka aktivní verze každého nainstalovaného nástroje. |

Jde o programové soubory, které launcher umí nainstalovat znovu. Místo ručního mazání použijte
**Odinstalovat** na obrazovce **Nástroje**, aby seznam launcheru zůstal správný. COYPU Speed a COYPU Karto tu mají
i vlastní soubory, viz [Data nástrojů](#data-nástrojů).

**Změnit složku nástrojů…** přesměruje budoucí instalace do jiné složky, například na jiný disk. Je dostupné
jen tehdy, když není nainstalován žádný nástroj; nejprve všechny nástroje odinstalujte. Zvolte prázdnou
složku. Složku, ve které leží pracovní složka, launcher odmítne, protože v ní při odinstalaci nástroje maže
soubory.

## Data nástrojů

Nastavení a dočasná data, která si nástroje zapisují samy, mimo pracovní složku:

| Složka | Obsah |
|---|---|
| **Feeder: seznam českých tratí a nastavení** | `%APPDATA%\COYPU Feeder` |
| **COYPU Speed: předvolby, klávesové zkratky, obnova** | složka `config` v instalaci COYPU Speed |
| **COYPU Speed: katalog vozidel** | složka `vehicles` v instalaci COYPU Speed |
| **Karto: profil okna aplikace** | `%LOCALAPPDATA%\COYPU Karto`, profil prohlížeče pro okno aplikace COYPU Karto |

COYPU Speed uchovává konfiguraci a vozidla ve své instalační složce; launcher obě složky při aktualizaci COYPU Speed
zkopíruje do každé nové verze, takže vaše předvolby a vozidla aktualizaci přežijí. Stejně se přenáší místní
konfigurace a data COYPU Karto uvnitř jeho instalace.

**Odinstalace COYPU Speed smaže jeho složky `config` a `vehicles`**, protože leží v instalaci. Totéž platí pro to, co má
v instalaci COYPU Karto. Chcete-li tyto soubory zachovat, nejprve si je zkopírujte: místo otevře **Instalační
složka** u nástroje na obrazovce **Nástroje**. Data nástrojů, která leží jinde, launcher nikdy nemaže. Chcete-li nástroj úplně
vynulovat, ukončete ho a jeho datovou složku smažte sami.
