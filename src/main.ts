import './styles/main.css';

import { api } from './api';
import { clear, h, toast } from './dom';
import { fmt, fmtDate, lang, LANGS, onLangChange, setLang, suggestLang, t, dictFor, type Lang } from './i18n';
import { checkUpdates, errorText, lastChecked, notify, pollRunning, reducedMotion, refreshInfo, store, subscribe, tool } from './state';
import { applyTheme } from './theme';
import { showConsent } from './views/consent';
import type { View, ViewFactory } from './views/view';
import { homeView } from './views/home';
import { toolsView } from './views/tools';
import { projectsView } from './views/projects';
import { filesView } from './views/files';
import { guidesView } from './views/guides';
import { academyView } from './views/academy';
import { foldersView } from './views/folders';
import { settingsView } from './views/settings';
import { aboutView } from './views/about';

const routes: Record<string, ViewFactory> = {
  home: homeView,
  tools: toolsView,
  projects: projectsView,
  files: filesView,
  guides: guidesView,
  academy: academyView,
  folders: foldersView,
  settings: settingsView,
  about: aboutView,
};
type RouteId = keyof typeof routes;

const app = document.getElementById('app')!;
let current: View | null = null;
let main: HTMLElement;
let nav: HTMLElement;
let status: HTMLElement;

function parseHash(): { id: RouteId; params: string[] } {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const id = (parts[0] && parts[0] in routes ? parts[0] : 'home') as RouteId;
  return { id, params: parts.slice(1) };
}

function renderRoute() {
  const { id, params } = parseHash();
  current?.destroy?.();
  current = routes[id](params);
  clear(main);
  main.append(current.el);
  main.scrollTop = 0;
  main.dataset.route = id;
  for (const a of Array.from(nav.querySelectorAll('a'))) {
    const active = a.dataset.route === id;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

function renderShell() {
  clear(app);
  const d = t();
  nav = h('nav', { class: 'nav', 'aria-label': d.nav.menu },
    ...Object.keys(routes).map((id) =>
      h('a', { href: `#/${id}`, 'data-route': id, class: id === 'settings' ? 'nav-sep' : null }, (d.nav as Record<string, string>)[id])));
  const langSwitch = h('div', { class: 'lang-switch', role: 'group', 'aria-label': d.settings.language },
    ...LANGS.map((l) =>
      h('button', {
        type: 'button',
        class: l === lang() ? 'active' : null,
        'aria-pressed': l === lang() ? 'true' : 'false',
        title: dictFor(l).langName,
        onclick: () => changeLang(l),
      }, l.toUpperCase())),
  );
  main = h('main', { id: 'main', class: 'main', tabindex: '-1' });
  status = h('div', { class: 'statusbar-items' });
  app.append(
    h('a', { class: 'skip', href: '#main', onclick: (e: Event) => { e.preventDefault(); main.focus(); } }, d.nav.skip),
    nav,
    main,
    h('footer', { class: 'statusbar' }, status, langSwitch, h('span', null, fmt(d.about.version, { v: store.info.version }))),
  );
  renderStatus();
  renderRoute();
}

/** The status bar: the workspace, the last look for updates and the tools that run. */
function renderStatus() {
  const d = t();
  const running = [...store.running].map((id) => tool(id)?.name ?? id).join(', ');
  const { workspace } = store.info.paths;
  clear(status);
  status.append(
    h('button', { type: 'button', class: 'place', title: d.common.openFolder, onclick: () => api.openFolder(workspace).catch((e) => toast(errorText(e), 'error')) },
      `${d.folders.workspace}: ${workspace}`),
    h('span', null, store.checking ? d.tools.checking : fmt(d.statusbar.checked, { t: fmtDate(lastChecked(), true) })));
  if (running) status.append(h('span', { class: 'on' }, fmt(d.statusbar.running, { list: running })));
}

async function changeLang(l: Lang) {
  setLang(l);
  try {
    store.info = await api.saveSettings({ ...store.info.settings, language: l });
  } catch (e) {
    toast(errorText(e), 'error');
  }
}

function applyAppearance() {
  document.documentElement.classList.toggle('reduced-motion', reducedMotion());
  applyTheme();
}

function showFatal(e: unknown) {
  clear(app);
  app.append(h('div', { class: 'fatal' }, h('h1', null, 'COYPU Launcher'), h('p', null, errorText(e))));
}

async function boot() {
  try {
    // the font too: a canvas does not draw again when a font arrives later
    await Promise.all([refreshInfo(), ...Array.from(document.fonts, (f) => f.load().catch(() => undefined))]);
  } catch (e) {
    showFatal(e);
    return;
  }
  setLang((store.info.settings.language || suggestLang()) as Lang);
  applyAppearance();
  try {
    store.releases = await api.cachedReleases();
  } catch {
    /* no cache yet */
  }

  renderShell();
  onLangChange(renderShell);
  subscribe(() => {
    applyAppearance();
    renderStatus();
    current?.update?.();
  });
  window.addEventListener('hashchange', renderRoute);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => notify());

  api.onProgress((p) => {
    store.progress.set(p.tool, p);
    if (p.phase === 'done') setTimeout(() => { store.progress.delete(p.tool); notify(); }, 1200);
    notify();
  }).catch((e) => toast(errorText(e), 'error'));

  if (store.info.settings.consentVersion < store.info.consentVersion) {
    await showConsent();
  }
  if (store.info.settings.autoCheckUpdates) {
    checkUpdates().catch((e) => toast(errorText(e), 'error'));
  }
  setInterval(() => pollRunning().catch(() => undefined), 3000);
}

window.addEventListener('error', (e) => toast(errorText(e.error ?? e.message), 'error', 8000));
window.addEventListener('unhandledrejection', (e) => toast(errorText(e.reason), 'error', 8000));

boot().catch(showFatal);
