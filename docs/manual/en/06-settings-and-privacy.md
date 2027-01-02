# 6 Settings and privacy

[Contents](index.md) · Previous: [Data and folders](05-data-and-folders.md) · Next: [Troubleshooting](07-troubleshooting.md)

## Settings

![The Settings screen](../img/en/17-settings.png)

Every change is saved at once.

**Appearance**

- **Language** — Čeština, English or Deutsch. The same as **Language** at the lower end of the menu. The
  manuals of the tools exist in English and Czech; with German, the Launcher opens the English manuals.
- **Theme** — **Same as the system** (default), **Light**, **Paper** (warmer and softer), **Dark** or **Contrast**.
  The same as the system follows the app mode of Windows (**Settings → Personalisation → Colours**) and switches
  between the light and the dark theme.
- **Accent colour** — **Blue** (default), **Teal**, **Violet** or **Graphite**. It marks what is selected and what can be
  done. The colours of warnings and errors do not change.
- **Chart colours** — **Calm** (default), **Colourful** or **Black and white**. They apply to the plan view and the vertical
  profile on the **Files** screen. The lines beside the choice stand for a straight, a transition curve and a circular
  curve; they differ in form, not only in colour.
- **Animations** — **Same as the system** (default), **Reduced** or **Off**. Affects the small movements of the
  interface.

![The home screen in the dark theme](../img/en/01-home-dark.png)

**Updates**

- **Check for new releases when the Launcher starts** — off by default. When it is on, the Launcher asks
  GitHub for the newest releases at every start. When it is off, it asks only when you click **Check for
  updates**.
- **Keep the previous version of each tool, so that you can go back to it** — on by default. After an update, the version you
  updated from stays installed and you can switch back to it on the **Tools** screen (**Use this version**).

**Source code of COYPU Builder** — the folder of a COYPU Builder git checkout the Launcher starts Builder
from (see [Home and tools](02-home-and-tools.md#coypu-builder-from-a-source-checkout)). **Change…** chooses
it, **Forget the folder** removes the link.

**Privacy** — **Read the privacy notice** opens the **About** screen.

**Remove Launcher data**

1. Click **Remove Launcher data…**.
2. In the dialog, tick **Also uninstall every tool installed by the Launcher** if you want the tools gone as
   well.
3. Confirm with **Remove Launcher data**.

The Launcher deletes its settings, the list of recent projects, the cached release information and the downloaded packages (and, if you ticked it, the installed tools and their list), then starts like the first time. Your workspace
and your projects are never touched, and neither is the data the tools keep themselves. The one exception is
described in [Data and folders](05-data-and-folders.md#tool-data): what COYPU Speed and COYPU Karto keep in their
installation goes with the tools. If the tools stay, the Launcher also remembers the tools folder you chose.

## Privacy

![The About screen with the privacy notice](../img/en/18-about.png)

The **About** screen says at the top that the Launcher is still in development, and holds the full privacy
notice. In short:

- The authors of the Launcher receive no personal data. It has no accounts, analytics, tracking or advertising.
- If you use [Projects](08-projects.md), the names you type are written into the project folder, where everyone who
  can read the folder can read them. They stay in the history. The Launcher does not write the name of your Windows
  account or your computer there.
- It goes online only to check for releases and to download them: anonymous HTTPS requests to GitHub
  (`api.github.com`, `github.com` and GitHub's download storage). Like any web server, GitHub receives your IP
  address; GitHub's own privacy statement applies to that. The Launcher sends no token, no key and no
  identifier.
- Update checks are off until you turn them on.
- Settings, the list of installed tools and temporary data are stored only on this computer, in your user
  profile. **Remove Launcher data** deletes them.
- The interface of the Launcher loads nothing from the internet: pictures, texts and the font are part of the
  application. A strict Content Security Policy enforces that.
- Links open in your web browser, and only to the addresses on the Launcher's list of allowed sites.
- Windows draws the Launcher's window with Microsoft Edge WebView2. That component can send diagnostic data and crash
  reports to Microsoft on its own; see the privacy notice.

The Launcher's privacy notice is also in [PRIVACY.md](../../../PRIVACY.md) in its repository.

### The tools

The tools the Launcher installs are separate programs with their own network access, described in their own
manuals. Two examples: COYPU Feeder downloads OpenStreetMap data from public Overpass servers, and
COYPU Cadastre processes data of the Czech cadastre, which can include owners' personal data — its manual
explains how to handle that data under the GDPR.

## Compliance

- **Data protection** — designed for data minimisation and privacy by default under the GDPR (Regulation (EU)
  2016/679, Art. 25) and the Czech Act No. 110/2019 Coll., on personal data processing. The authors
  of the Launcher process no personal data; what you enter stays in your folders. If you keep names of other people in
  a project, you are responsible for them.
- **Electronic communications** — no cookies or similar identifiers are stored on your device beyond what is
  strictly needed for the app to work (Directive 2002/58/EC, Czech Act No. 127/2005 Coll., on electronic
  communications).
- **Software integrity** — downloads use HTTPS only; every downloaded package is verified against its published SHA-256
  checksum before installation; archives are checked for unsafe paths; programs are installed per user,
  without administrator rights.
- **Accessibility** — keyboard navigation, visible focus, sufficient contrast and a reduced-motion mode,
  following WCAG 2.1 AA as far as practicable.
- **Third-party content** — open-source licences and map data credits are listed on the **About** screen and
  in `THIRD_PARTY_NOTICES.md`. Technical standards are only referenced, never reproduced.

The Launcher is provided "as is", without warranty of any kind, under the MIT License. Engineering results of
the COYPU tools must be checked by a qualified person.

## Using the Launcher with the keyboard

- **Tab** and **Shift+Tab** move between controls; the focused control is outlined.
- The first **Tab** on a screen offers **Skip to content**, which jumps past the menu.
- **Enter** or **Space** activates buttons and check boxes; **Enter** follows links.
- On the railway map, the arrow keys move the map, **+** and **−** change the scale and **0** shows the whole network.
  **Tab** goes to the lines of your projects, **Enter** opens the project. The search field finds every other line and
  station.
- In the lists of files and transmittals, **Tab** stops only once. Inside, the arrow keys, **Home** and **End** or the
  first letters of a name move; **Enter** opens the row.
- A command that is not available now is grey. **Tab** still reaches it, and its tooltip says why.
- In a dialog that deletes something, the button **Keep** has the focus, so **Enter** deletes nothing.
- **Esc** closes a dialog and the list of the search, and leaves a line chosen on the map.
