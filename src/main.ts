import '@fontsource-variable/inter';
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
import { projectsView } from './views/projects';
import { filesView } from './views/files';
import { guidesView } from './views/guides';
import { academyView } from './views/academy';
import { foldersView } from './views/folders';
import { settingsView } from './views/settings';
import { aboutView } from './views/about';

const routes: Record<string, { factory: ViewFactory; icon: string }> = {
  home: { factory: homeView, icon: 'home' },
  tools: { factory: toolsView, icon: 'tools' },
  projects: { factory: projectsView, icon: 'projects' },
  files: { factory: filesView, icon: 'files' },
  guides: { factory: guidesView, icon: 'guides' },
  academy: { factory: academyView, icon: 'academy' },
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

function logo(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('width', '34');
  svg.setAttribute('height', '34');
  svg.setAttribute('aria-hidden', 'true');
  const parts: [string, Record<string, string>][] = [
    ['rect', { x: '2', y: '2', width: '60', height: '60', rx: '16', fill: '#0e1a38' }],
    ['path', { d: 'M46 18a20 20 0 1 0 0 28', fill: 'none', stroke: '#3a5a92', 'stroke-width': '12', 'stroke-dasharray': '2 4' }],
    ['path', { d: 'M46 13a24 24 0 1 0 0 38', fill: 'none', stroke: '#f5c400', 'stroke-width': '2.6' }],
    ['path', { d: 'M46 23a14 14 0 1 0 0 18', fill: 'none', stroke: '#f5c400', 'stroke-width': '2.6' }],
    ['circle', { cx: '49', cy: '32', r: '4.5', fill: '#3fd28b' }],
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
