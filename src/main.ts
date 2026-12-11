import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-ext-400.css';
import '@fontsource/barlow/latin-400-italic.css';
import '@fontsource/barlow/latin-ext-400-italic.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-ext-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-ext-600.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-ext-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-ext-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import '@fontsource/barlow-semi-condensed/latin-ext-700.css';
import '@fontsource-variable/jetbrains-mono';
import './styles/main.css';

import { api } from './api';
import { clear, h, icon, toast } from './dom';
import { lang, LANGS, onLangChange, setLang, suggestLang, t, dictFor, type Lang } from './i18n';
import { checkUpdates, errorText, notify, pollRunning, reducedMotion, refreshInfo, store, subscribe } from './state';
import { showConsent } from './views/consent';
import type { View, ViewFactory } from './views/view';
import { homeView } from './views/home';
import { toolsView } from './views/tools';
import { filesView } from './views/files';
import { guidesView } from './views/guides';
import { academyView } from './views/academy';
import { referencesView } from './views/references';
import { foldersView } from './views/folders';
import { settingsView } from './views/settings';
import { aboutView } from './views/about';

const routes: Record<string, { factory: ViewFactory; icon: string }> = {
  home: { factory: homeView, icon: 'home' },
  tools: { factory: toolsView, icon: 'tools' },
  files: { factory: filesView, icon: 'files' },
  guides: { factory: guidesView, icon: 'guides' },
  academy: { factory: academyView, icon: 'academy' },
  references: { factory: referencesView, icon: 'references' },
  folders: { factory: foldersView, icon: 'folders' },
  settings: { factory: settingsView, icon: 'settings' },
  about: { factory: aboutView, icon: 'about' },
};
type RouteId = keyof typeof routes;

const app = document.getElementById('app')!;
let current: View | null = null;
let main: HTMLElement;
let nav: HTMLElement;

function parseHash(): { id: RouteId; params: string[] } {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const id = (parts[0] && parts[0] in routes ? parts[0] : 'home') as RouteId;
  return { id, params: parts.slice(1) };
}

function renderRoute() {
  const { id, params } = parseHash();
  current?.destroy?.();
  current = routes[id].factory(params);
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
    ...Object.entries(routes).map(([id, r]) =>
      h('a', { href: `#/${id}`, 'data-route': id, class: id === 'settings' ? 'nav-sep' : null },
        icon(r.icon, 19), h('span', null, (d.nav as Record<string, string>)[id]))),
  );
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
  const brand = h('a', { class: 'brand', href: '#/home', 'aria-label': d.app.name },
    logo(),
    h('span', { class: 'brand-text' }, h('strong', null, 'COYPU'), h('small', null, 'Launcher')),
  );
  main = h('main', { id: 'main', class: 'main', tabindex: '-1' });
  app.append(
    h('a', { class: 'skip', href: '#main', onclick: (e: Event) => { e.preventDefault(); main.focus(); } }, d.nav.skip),
    h('aside', { class: 'sidebar' }, brand, nav, h('div', { class: 'sidebar-foot' }, langSwitch, h('span', { class: 'version' }, `v${store.info.version}`))),
    main,
  );
  renderRoute();
}

/** The COYPU mark on the dark sidebar: a line ending in a station (the app icon without its tile). */
function logo(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '9 9 46 46');
  svg.setAttribute('width', '32');
  svg.setAttribute('height', '32');
  svg.setAttribute('aria-hidden', 'true');
  const parts: [string, Record<string, string>][] = [
    ['path', { d: 'M44.1 20.3A16.25 16.25 0 1 0 44.1 43.7', fill: 'none', stroke: '#ffffff', 'stroke-width': '7.4' }],
    ['circle', { cx: '44.1', cy: '20.3', r: '6.5', fill: '#e4a21b', stroke: '#1b2330', 'stroke-width': '2.1' }],
  ];
  for (const [tag, attrs] of parts) {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.append(el);
  }
  return svg;
}

async function changeLang(l: Lang) {
  setLang(l);
  try {
    store.info = await api.saveSettings({ ...store.info.settings, language: l });
  } catch (e) {
    toast(errorText(e), 'error');
  }
}

function applyMotion() {
  document.documentElement.classList.toggle('reduced-motion', reducedMotion());
}

function showFatal(e: unknown) {
  clear(app);
  app.append(h('div', { class: 'fatal' }, h('h1', null, 'COYPU Launcher'), h('p', null, errorText(e))));
}

async function boot() {
  try {
    await refreshInfo();
  } catch (e) {
    showFatal(e);
    return;
  }
  setLang((store.info.settings.language || suggestLang()) as Lang);
  applyMotion();
  try {
    store.releases = await api.cachedReleases();
  } catch {
    /* no cache yet */
  }

  renderShell();
  onLangChange(renderShell);
  subscribe(() => {
    applyMotion();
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
