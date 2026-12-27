# 1 Instalace

[Obsah](index.md) · Další: [Úvod a nástroje](02-home-and-tools.md)

## Požadavky

- Windows 10 nebo Windows 11, 64bitové.
- Microsoft Edge WebView2 Runtime. Je součástí aktuálních Windows; pokud chybí, instalátor ho stáhne od
  Microsoftu.
- Připojení k internetu pro stažení nástrojů a kontrolu aktualizací. Bez něj launcher dál spouští už
  nainstalované nástroje, zobrazuje náhledy souborů, návody i Akademii a umí nainstalovat balíček nástroje,
  který jste do počítače zkopírovali.
- Žádná práva správce. Launcher i nástroje, které instaluje, se instalují jen pro váš uživatelský účet.

## Stažení a kontrola instalátoru

1. Otevřete [vydání COYPU Launcheru](https://github.com/surovskyjk/COYPU_Launcher/releases) a stáhněte dva
   soubory nejnovějšího vydání:
   - `COYPU-Launcher-<verze>-setup-x64.exe` — instalátor,
   - `SHA256SUMS` — kontrolní součty vydání.
2. Doporučeno: ověřte, že instalátor je opravdu zveřejněný soubor. Ve složce se staženými soubory otevřete
   PowerShell a spusťte

   ```powershell
   Get-FileHash .\COYPU-Launcher-<verze>-setup-x64.exe -Algorithm SHA256
   ```

   Vypsaný součet porovnejte s řádkem instalátoru v `SHA256SUMS` (na velikosti písmen nezáleží). Pokud se
   liší, soubor smažte a nespouštějte ho.

## Instalace

1. Spusťte instalátor a zvolte jeho jazyk (čeština, angličtina nebo němčina).
2. Potvrďte instalační složku. Výchozí je `%LOCALAPPDATA%\COYPU Launcher`.
3. Instalátor zatím není digitálně podepsaný, Windows SmartScreen proto může zobrazit **Systém Windows
   ochránil váš počítač**. Klikněte na **Další informace**, zkontrolujte, že název souboru odpovídá staženému,
   a klikněte na **Přesto spustit**.
4. Po dokončení instalace spusťte **COYPU Launcher** z nabídky Start.

## První spuštění

Při prvním spuštění launcher zobrazí uvítací okno. Dokud jej nepotvrdíte, nic se nikam neodesílá.

![Uvítací okno při prvním spuštění](../img/cs/00-first-start.png)

1. **Zvolte jazyk** — čeština, angličtina nebo němčina. Launcher navrhne jazyk Windows. Jazyk kdykoli
   přepnete přepínačem **CS / EN / DE** dole v postranním panelu.
2. **Vaše data zůstávají u vás** — krátké shrnutí ochrany soukromí. **Informace o ochraně soukromí** otevře
   celý text.
3. **Při spuštění launcheru automaticky kontrolovat nová vydání** — ve výchozím stavu vypnuto. Necháte-li
   volbu vypnutou, launcher kontaktuje GitHub jen po kliknutí na **Zkontrolovat aktualizace**; zapnutá volba
   kontroluje při každém spuštění. Kontrola je anonymní dotaz HTTPS na GitHub; viz
   [Nastavení a soukromí](06-settings-and-privacy.md).
4. **Vaše pracovní složka COYPU** — složka, kde se potkávají vstupy a výstupy všech nástrojů. Výchozí je
   `Dokumenty\COYPU`. **Změnit…** vybere jinou složku; změnit ji můžete i později v **Data a složky**.
5. Klikněte na **Začít**. Launcher vytvoří podsložky pracovní složky (viz [Data a složky](05-data-and-folders.md))
   a otevře úvodní obrazovku.

## Kde launcher ukládá svá data

| Co | Kde (výchozí) |
|---|---|
| Program (instaluje instalátor) | `%LOCALAPPDATA%\COYPU Launcher` |
| Nastavení (`settings.json`) | `%APPDATA%\COYPU Launcher` |
| Nainstalované nástroje, jedna složka pro každý nástroj a verzi | `%LOCALAPPDATA%\COYPU Launcher\Tools` |
| Seznam nainstalovaných nástrojů (`installed.json`), uložené informace o vydáních (`releases.json`) | `%LOCALAPPDATA%\COYPU Launcher` |
| Mezipaměť stahování | `%LOCALAPPDATA%\COYPU Launcher\Downloads` |
| Data okna vestavěného webového zobrazení | `%LOCALAPPDATA%\io.github.surovskyjk.coypu-launcher` |
| Vaše práce | pracovní složka, výchozí `Dokumenty\COYPU` |

Pracovní složku, nainstalované nástroje a mezipaměť stahování najdete i s velikostí na obrazovce **Data a složky**.

## Aktualizace launcheru

Když je kontrola aktualizací zapnutá (nebo po kliknutí na **Zkontrolovat aktualizace**), ukáže úvodní
obrazovka **Je k dispozici COYPU Launcher &lt;verze&gt;.** s tlačítkem **Stránka vydání**. Z této stránky
stáhněte nový instalátor, ověřte jej postupem výše a spusťte. Nahradí program; nastavení, nainstalované
nástroje i pracovní složka zůstanou, jak jsou.

## Odebrání launcheru

Odinstalátor Windows odebere jen programové soubory. Nainstalované nástroje, nastavení a mezipaměti launcheru
i vaše pracovní složka zůstanou na disku. Chcete-li odstranit vše, co launcher uložil:

1. V launcheru otevřete **Nastavení** a klikněte na **Odstranit data launcheru…**. V dialogu zaškrtněte
   **Odinstalovat také všechny nástroje nainstalované launcherem** a potvrďte tlačítkem **Odstranit data
   launcheru**. Pracovní složky se launcher nikdy nedotkne.
2. Odinstalujte **COYPU Launcher** v **Nastavení Windows → Aplikace → Nainstalované aplikace**.
   V odinstalátoru zaškrtněte **Smazat data aplikace**, aby se odstranila i data webového zobrazení.
3. Pokud chcete, smažte pracovní složku sami — obsahuje vaše vlastní projekty.
