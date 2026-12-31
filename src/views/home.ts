// Home: the tools with their state, the railway network, and the way of the data from OSM to the 3D model.
import { api, type Tool } from '../api';
import { clear, h, icon, toast } from '../dom';
import { fmt, t } from '../i18n';
import { NetworkMap } from '../network';
import { builderVersion, checkUpdates, errorText, launcherUpdate, reducedMotion, statusLabel, store, toolState } from '../state';
import { navigate, type View } from './view';

export function homeView(): View {
  const d = t();
  const err = (e: unknown) => toast(errorText(e), 'error');
  const tools = store.info.catalog.tools;
  const chain = tools.filter((x) => x.group === 'chain').sort((a, b) => a.stage - b.stage);
  const companions = tools.filter((x) => x.group === 'companion');
  const role = (tl: Tool) => (d.tool as Record<string, { role: string }>)[tl.id].role;

  // ---- the map; pointing at a tool shows what it does to a line
  const canvas = h('canvas', { 'aria-hidden': 'true' });
  const caption = h('p', { class: 'hint' }, d.home.mapHint);
  let network: NetworkMap | null = null;
  requestAnimationFrame(() => {
    if (!canvas.isConnected) return;
    network = new NetworkMap(canvas, { reducedMotion: reducedMotion(), accent: (id) => tools.find((x) => x.id === id)!.accent });
  });
  const show = (tl: Tool | null) => {
    network?.setMode(tl?.id ?? null);
    caption.textContent = tl ? `${tl.name}: ${role(tl)}` : d.home.mapHint;
  };
  const showing = (tl: Tool) => ({ onmouseenter: () => show(tl), onmouseleave: () => show(null), onfocus: () => show(tl), onblur: () => show(null) });

  // ---- banners
  const banners = h('div', { class: 'banners' });
  const renderBanners = () => {
    clear(banners);
    const lu = launcherUpdate();
    if (lu) {
      banners.append(h('div', { class: 'banner news' }, icon('download', 16),
        h('span', null, fmt(d.home.launcherUpdate, { v: lu.version })),
        h('button', { class: 'btn small', type: 'button', onclick: () => api.openUrl(lu.htmlUrl).catch(err) }, d.common.releasePage)));
    }
    if (!store.info.settings.autoCheckUpdates && Object.keys(store.releases).length === 0) {
      banners.append(h('div', { class: 'banner' }, icon('info', 16), h('span', null, d.home.updatesOff),
        h('button', { class: 'btn small', type: 'button', disabled: store.checking, onclick: () => checkUpdates().catch(err) },
          store.checking ? d.tools.checking : d.home.checkNow)));
    }
  };

  // ---- the tools
  const body = h('tbody');
  const row = (tl: Tool) => {
    const s = toolState(tl);
    const build = builderVersion();
    const known = build?.state === 'known' ? build.version : '';
    const action = s.canLaunch
      ? h('button', { class: 'btn small', type: 'button', onclick: (e: Event) => { e.stopPropagation(); launch(tl); } }, icon('play', 14), d.tools.launch)
      : s.canInstall
        ? h('a', { class: 'btn small', href: '#/tools' }, icon('download', 14), d.tools.install)
        : null;
    return h('tr', {
      class: `s-${s.key}${s.running ? ' running' : ''}`,
      tabindex: '0',
      ...showing(tl),
      onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && e.target === e.currentTarget) navigate('tools'); },
      onclick: () => navigate('tools'),
    },
      h('td', null, h('div', { class: 'name' }, icon(tl.id, 20), h('span', null, h('strong', null, tl.name), h('small', null, role(tl))))),
      h('td', null, s.installed?.version ?? (tl.id === 'builder' ? known : '')),
      h('td', { class: 'status' }, statusLabel(s)),
      h('td', { class: 'act' }, action));
  };
  const renderTools = () => {
    clear(body);
    body.append(...[...chain, ...companions].map(row));
  };

  async function launch(tl: Tool) {
    try {
      await api.launchTool(tl.id);
      toast(fmt(d.tools.launched, { name: tl.name }), 'ok');
    } catch (e) {
      err(e);
    }
  }

  // ---- the chain: one line of the grid for the way to the map, one below it for every other use of an alignment
  const o = d.home.outputs;
  const node = (id: string) => {
    const tl = tools.find((x) => x.id === id)!;
    return h('a', { class: 'btn', href: '#/tools', ...showing(tl) }, icon(tl.id, 16), tl.name.replace('COYPU ', ''));
  };
  const data = (label: string, cls: string | null = null) => h('span', { class: cls }, label);
  const arrow = () => {
    const a = icon('arrow', 16);
    a.classList.add('arrow');
    return a;
  };
  const branch = (from: string, id: string, to: string) => [data(from, 'branch'), arrow(), node(id), arrow(), data(to, 'last')];
  const flow = h('div', { class: 'flow' },
    data(o.osm, 'first'), arrow(), node('feeder'), arrow(), data(o.landxml), arrow(), node('coypu'), arrow(), data(o.coypu), arrow(), node('karto'), arrow(), data(o.map, 'last'),
    branch(`${o.landxml}, ${o.coypu}`, 'builder', o.model),
    branch(o.landxml, 'designer', o.substructure),
    branch(o.landxml, 'tdu', o.parcels));

  renderBanners();
  renderTools();
  const el = h('div', { class: 'view home' },
    h('header', { class: 'view-head' },
      h('div', null, h('h1', null, d.app.name), h('p', { class: 'lead' }, d.home.lead)),
      h('div', { class: 'head-actions' },
        h('a', { class: 'btn', href: '#/tools' }, icon('download'), d.home.ctaTools),
        h('a', { class: 'btn', href: '#/files' }, icon('files'), d.home.ctaFiles),
        h('a', { class: 'btn', href: '#/guides/osm-to-map' }, icon('guides'), d.home.ctaGuide))),
    banners,
    h('div', { class: 'home-grid' },
      h('section', { class: 'dock' },
        h('h2', { class: 'section-title' }, d.tools.title),
        h('table', null,
          h('thead', null, h('tr', null, h('th', { scope: 'col' }, d.home.colTool), h('th', { scope: 'col' }, d.home.colVersion), h('th', { scope: 'col' }, d.home.colState), h('th', null, ''))),
          body)),
      h('section', { class: 'dock' }, h('h2', { class: 'section-title' }, d.home.mapTitle), h('div', { class: 'network' }, canvas), caption),
      h('section', { class: 'dock chain' }, h('h2', { class: 'section-title' }, d.home.chainTitle), flow)));

  return {
    el,
    update() {
      renderBanners();
      renderTools();
      network?.setReducedMotion(reducedMotion());
    },
    destroy() {
      network?.destroy();
    },
  };
}
