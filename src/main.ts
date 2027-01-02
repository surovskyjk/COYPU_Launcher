import './styles/main.css';

import { api } from './api';
import { clear, h } from './dom';
import { fmt, fmtDate, lang, LANGS, onLangChange, setLang, suggestLang, t, dictFor, type Lang } from './i18n';
import { icon, logo, type IconName } from './icons';
import { clearFailures, failure, fail, messageParts, onStatus, statusText } from './messages';
import { checkUpdates, errorText, lastChecked, notify, pollRunning, reducedMotion, refreshInfo, store, subscribe, tool } from './state';
import { applyTheme } from './theme';
import { initTips } from './tip';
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
    if (a.dataset.route === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

const ICONS: Record<RouteId, IconName> = {
  home: 'home', tools: 'tools', projects: 'project', files: 'file', guides: 'guide', academy: 'academy', folders: 'layers', settings: 'settings', about: 'help',
};
/** These two stand at the lower end of the menu */
const LOWER: RouteId[] = ['settings', 'about'];

function renderShell() {
  clear(app);
  const d = t();
  const place = (id: RouteId) => {
    const name = (d.nav as Record<string, string>)[id];
    return h('a', { href: `#/${id}`, 'data-route': id, title: name }, icon(ICONS[id], 20), h('span', null, name));
  };
  const language = h('label', { class: 'language' }, h('span', { class: 'note' }, d.settings.language), h('span', { class: 'code', 'aria-hidden': 'true' }, lang().toUpperCase()),
    h('select', { class: 'input', onchange: (e: Event) => changeLang((e.target as HTMLSelectElement).value as Lang) },
      ...LANGS.map((l) => h('option', { value: l, lang: l, selected: l === lang() }, dictFor(l).langName))));
  nav = h('nav', { class: 'places', 'aria-label': d.nav.menu },
    h('div', { class: 'app-name' }, logo(28), h('span', null, h('b', null, 'COYPU'), ' Launcher')),
    ...Object.keys(routes).filter((id) => !LOWER.includes(id)).map(place),
    h('span', { class: 'push' }),
    ...LOWER.map(place),
    language);
  main = h('main', { id: 'main', class: 'main', tabindex: '-1' });
  status = h('div', { class: 'statusbar-items' });
  const { failures, spoken } = messageParts();
  app.append(
    h('a', { class: 'skip', href: '#main', onclick: (e: Event) => { e.preventDefault(); main.focus(); } }, d.nav.skip),
    nav,
    failures,
    main,
    h('footer', { class: 'statusbar' }, status, h('span', { class: 'version' }, fmt(d.about.version, { v: store.info.version }), h('span', { class: 'pill', title: d.unfinished.note }, d.unfinished.label)), spoken),
  );
  renderStatus();
  renderRoute();
}

/** The status bar: work that runs or what was just done, otherwise the last look for updates, the workspace and the tools that run. */
function renderStatus() {
  const d = t();
  const running = [...store.running].map((id) => tool(id)?.name ?? id).join(', ');
  const { workspace } = store.info.paths;
  const checked = lastChecked();
  const now = statusText();
  const text = [now ? now : store.checking ? d.tools.checking : checked ? fmt(d.statusbar.checked, { t: fmtDate(checked, true) }) : d.statusbar.never, running, workspace].join('|');
  // Asked every few seconds: a button somebody has the focus on is not made again for nothing
  if (status.dataset.text === text && status.childElementCount) return;
  status.dataset.text = text;
  clear(status);
  if (now) {
    status.append(h('b', null, now));
    return;
  }
  status.append(
    h('b', null, text.split('|')[0]),
    h('span', { class: 'place' }, `${d.folders.workspace}: `, h('button', { type: 'button', class: 'link', title: d.common.openFolder, onclick: () => api.openFolder(workspace).catch((e) => fail(errorText(e))) }, workspace)));
  if (running) status.append(h('span', { class: 'on' }, fmt(d.statusbar.running, { list: running })));
}

async function changeLang(l: Lang) {
  setLang(l);
  nav.querySelector('select')?.focus();
  try {
    store.info = await api.saveSettings({ ...store.info.settings, language: l });
  } catch (e) {
    fail(errorText(e));
  }
}

function applyAppearance() {
  document.documentElement.classList.toggle('reduced-motion', reducedMotion());
  applyTheme();
}

function showFatal(e: unknown) {
  clear(app);
  app.append(h('div', { class: 'fatal' }, h('h1', null, 'COYPU Launcher'),
    failure(errorText(e), h('button', { class: 'btn', type: 'button', onclick: () => location.reload() }, t().common.retry))));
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
  onStatus(renderStatus);
  window.addEventListener('hashchange', () => { clearFailures(); renderRoute(); });
  const root = document.documentElement;
  document.addEventListener('keydown', () => { root.dataset.keys = ''; }, true);
  document.addEventListener('pointerdown', () => { delete root.dataset.keys; }, true);
  initTips();
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => notify());

  api.onProgress((p) => {
    store.progress.set(p.tool, p);
    if (p.phase === 'done') setTimeout(() => { store.progress.delete(p.tool); notify(); }, 1200);
    notify();
  }).catch((e) => fail(errorText(e)));

  if (store.info.settings.consentVersion < store.info.consentVersion) {
    await showConsent();
  }
  if (store.info.settings.autoCheckUpdates) {
    checkUpdates().catch((e) => fail(errorText(e)));
  }
  setInterval(() => pollRunning().catch(() => undefined), 3000);
}

window.addEventListener('error', (e) => fail(errorText(e.error ?? e.message)));
window.addEventListener('unhandledrejection', (e) => fail(errorText(e.reason)));

boot().catch(showFatal);
