# 6 Settings and privacy

[Contents](index.md) · Previous: [Data and folders](05-data-and-folders.md) · Next: [Troubleshooting](07-troubleshooting.md)

## Settings

![The Settings screen](../img/en/17-settings.png)

Every change is saved at once.

**Language** — Čeština, English or Deutsch. The same as the **CS / EN / DE** switch in the status bar. The
manuals of the tools exist in English and Czech; with German, the launcher opens the English manuals.

**Updates**

- **Check for new releases when the launcher starts** — off by default. When it is on, the launcher asks
  GitHub for the newest releases at every start. When it is off, it asks only when you click **Check for
  updates**.
- **Keep the previous version of each tool for rollback** — on by default. After an update, the version you
  updated from stays installed and you can switch back to it on the **Tools** screen (**Use this version**).

**Theme** — **System default (auto)**, **Always light** or **Always dark**, as in COYPU. The default follows the
app mode of Windows (**Settings → Personalisation → Colours**).

![The home screen in the dark theme](../img/en/01-home-dark.png)

**Animations** — **Follow the system setting** (default), **Reduced** or **Off**. Affects the trains and the
drawing of the network map.

**COYPU Builder source checkout** — the folder of a COYPU Builder git checkout the launcher starts Builder
from (see [Home and tools](02-home-and-tools.md#coypu-builder-from-a-source-checkout)). **Change…** chooses
it, **Forget checkout** removes the link.

**Privacy** — **Read the privacy notice** opens the **About** screen.

**Remove launcher data**

1. Click **Remove launcher data…**.
2. In the dialog, tick **Also uninstall every tool installed by the launcher** if you want the tools gone as
   well.
3. Confirm with **Remove launcher data**.

The launcher deletes its settings, the list of recent projects, the cached release information and the download
cache (and, if you ticked it, the installed tools and their list), then starts like the first time. Your workspace
and your projects are never touched, and neither is the data the tools keep themselves. The one exception is
described in [Data and folders](05-data-and-folders.md#tool-data): what COYPU and COYPU Karto keep in their
installation goes with the tools. If the tools stay, the launcher also remembers the tools folder you chose.

## Privacy

![The About screen with the privacy notice](../img/en/18-about.png)

The **About** screen holds the full privacy notice. In short:

- The authors of the launcher receive no personal data. It has no accounts, analytics, tracking or advertising.
- If you use [Projects](08-projects.md), the names you type are written into the project folder, where everyone who
  can read the folder can read them. They stay in the history. The launcher does not write the name of your Windows
  account or your computer there.
- It goes online only to check for releases and to download them: anonymous HTTPS requests to GitHub
  (`api.github.com`, `github.com` and GitHub's download storage). Like any web server, GitHub receives your IP
  address; GitHub's own privacy statement applies to that. The launcher sends no token, no key and no
  identifier.
- Update checks are off until you turn them on.
- Settings, the list of installed tools and the caches are stored only on this computer, in your user
  profile. **Remove launcher data** deletes them.
- The interface of the launcher loads nothing from the internet: pictures and texts are part of the application,
  and the fonts are those of Windows. A strict Content Security Policy enforces that.
- Links open in your web browser, and only to the addresses on the launcher's list of allowed sites.
- Windows draws the launcher's window with Microsoft Edge WebView2. That component can send diagnostic data and crash
  reports to Microsoft on its own; see the privacy notice.

The launcher's privacy notice is also in [PRIVACY.md](../../../PRIVACY.md) in its repository.

### The tools

The tools the launcher installs are separate programs with their own network access, described in their own
manuals. Two examples: COYPU Feeder downloads OpenStreetMap data from public Overpass servers, and
TrackDesignUtility processes data of the Czech cadastre, which can include owners' personal data — its manual
explains how to handle that data under the GDPR.

## Compliance

- **Data protection** — designed for data minimisation and privacy by default under the GDPR (Regulation (EU)
  2016/679, Art. 25) and the Czech Act No. 110/2019 Coll., on personal data processing. The authors
  of the launcher process no personal data; what you enter stays in your folders. If you keep names of other people in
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

The launcher is provided "as is", without warranty of any kind, under the MIT License. Engineering results of
the COYPU tools must be checked by a qualified person.

## Using the launcher with the keyboard

- **Tab** and **Shift+Tab** move between controls; the focused control is outlined.
- The first **Tab** on a screen offers **Skip to content**, which jumps past the tabs.
- **Enter** or **Space** activates buttons and check boxes; **Enter** follows links and opens the **Tools**
  screen from a row of the table on the home screen.
- **Esc** closes a dialog.
