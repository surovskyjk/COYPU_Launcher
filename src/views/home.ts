// Home: the network, the departure board of the tools and the chain from OSM to the 3D model.
import { api, type Tool } from '../api';
import { clear, h, icon, toast } from '../dom';
import { NetworkHero } from '../hero/network';
import { fmt, t } from '../i18n';
import { checkUpdates, errorText, launcherUpdate, reducedMotion, statusLabel, store, toolState } from '../state';
import { navigate, type View } from './view';

const TRAIN_NO: Record<string, string> = { feeder: '2101', coypu: '1022', karto: '503', builder: '1844', designer: '4105', tdu: '8130' };

export function homeView(): View {
  const d = t();
  const tools = store.info.catalog.tools;
  const chain = tools.filter((x) => x.group === 'chain').sort((a, b) => a.stage - b.stage);
  const companions = tools.filter((x) => x.group === 'companion');

  // ---- hero
  const canvas = h('canvas', { class: 'hero-canvas', 'aria-hidden': 'true' });
  const hero = h('section', { class: 'hero' },
    canvas,
    h('div', { class: 'hero-copy' },
      h('span', { class: 'eyebrow' }, d.home.eyebrow),
      h('h1', null, d.home.title),
      h('p', { class: 'lead' }, d.home.lead),
      h('div', { class: 'cta' },
        h('a', { class: 'btn primary', href: '#/tools' }, icon('download', 16), d.home.ctaTools),
        h('a', { class: 'btn ghost', href: '#/guides/osm-to-map' }, icon('guides', 16), d.home.ctaGuide),
        h('a', { class: 'btn ghost', href: '#/files' }, icon('files', 16), d.home.ctaFiles)),
      h('p', { class: 'hint' }, d.home.mapHint)),
    stationClock(),
  );
  let network: NetworkHero | null = null;
  requestAnimationFrame(() => {
    if (!canvas.isConnected) return;
    network = new NetworkHero(canvas, {
      reducedMotion: reducedMotion(),
      accent: (id) => tools.find((x) => x.id === id)?.accent ?? '#fff',
      frame: () => (canvas.clientWidth < 900 ? { x: 0.05, y: 0.42, w: 0.9, h: 0.55 } : { x: 0.4, y: 0.08, w: 0.57, h: 0.84 }),
    });
  });
  const setMode = (id: string | null) => {
    network?.setMode(id);
    hero.dataset.mode = id ?? '';
  };

  // ---- banners
  const banners = h('div', { class: 'banners' });
  const renderBanners = () => {
    clear(banners);
    const lu = launcherUpdate();
    if (lu) {
      banners.append(h('div', { class: 'banner accent' }, icon('download', 16),
        h('span', null, fmt(d.home.launcherUpdate, { v: lu.version })),
        h('button', { class: 'btn small', type: 'button', onclick: () => api.openUrl(lu.htmlUrl).catch((e) => toast(errorText(e), 'error')) }, d.common.releasePage)));
    }
    if (!store.info.settings.autoCheckUpdates && Object.keys(store.releases).length === 0) {
      banners.append(h('div', { class: 'banner' }, icon('info', 16), h('span', null, d.home.updatesOff),
        h('button', { class: 'btn small', type: 'button', disabled: store.checking, onclick: () => checkUpdates().catch((e) => toast(errorText(e), 'error')) },
          store.checking ? d.tools.checking : d.home.checkNow)));
    }
  };

  // ---- chain
  const chainEl = h('section', { class: 'chain', 'aria-label': d.home.chainTitle });
  const outputs = d.home.outputs;
  const node = (tl: Tool) => {
    const s = toolState(tl);
    return h('a', {
      class: `chain-tool s-${s.key}${tl.status === 'planned' ? ' planned' : ''}`,
      href: '#/tools',
      style: `--accent:${tl.accent}`,
      onmouseenter: () => setMode(tl.id),
      onmouseleave: () => setMode(null),
      onfocus: () => setMode(tl.id),
      onblur: () => setMode(null),
    }, h('span', { class: 'cat' }, tl.trainCategory), h('strong', null, tl.name.replace('COYPU ', '')), h('small', null, (d.tool as Record<string, { role: string }>)[tl.id].role));
  };
  const data = (label: string, cls = '') => h('span', { class: `chain-data ${cls}` }, label);
  const arrow = () => h('span', { class: 'chain-arrow', 'aria-hidden': 'true' });
  const byId = (id: string) => tools.find((x) => x.id === id)!;
  const renderChain = () => {
    clear(chainEl);
    chainEl.append(
      h('h2', { class: 'section-title' }, d.home.chainTitle, h('small', null, d.home.modeHint)),
      h('div', { class: 'chain-main' },
        data(outputs.osm), arrow(), node(byId('feeder')), arrow(), data(outputs.landxml), arrow(), node(byId('coypu')), arrow(), data(outputs.coypu), arrow(), node(byId('karto')), arrow(), data(outputs.map, 'end')),
      h('div', { class: 'chain-branches' },
        h('div', { class: 'branch' }, data(outputs.landxml + ' · ' + outputs.coypu), arrow(), node(byId('builder')), arrow(), data(outputs.model, 'end')),
        h('div', { class: 'branch' }, data(outputs.landxml), arrow(), node(byId('designer')), arrow(), data(outputs.substructure, 'end muted')),
        ...companions.map((c) => h('div', { class: 'branch' }, data(outputs.landxml), arrow(), node(c), arrow(), data(outputs.parcels, 'end')))),
    );
  };

  // ---- departure board
  const board = h('section', { class: 'board', 'aria-label': d.home.boardTitle });
  const renderBoard = () => {
    clear(board);
    const now = new Date();
    const rows = [...chain, ...companions].map((tl, i) => {
      const s = toolState(tl);
      const dep = new Date(now.getTime() + (i * 7 + 3) * 60000);
      const time = `${String(dep.getHours()).padStart(2, '0')}:${String(dep.getMinutes()).padStart(2, '0')}`;
      const action = s.canLaunch
        ? h('button', { class: 'btn small primary', type: 'button', onclick: (e: Event) => { e.stopPropagation(); launch(tl); } }, icon('play', 14), d.tools.launch)
        : s.canInstall
          ? h('a', { class: 'btn small', href: '#/tools' }, icon('download', 14), d.tools.install)
          : null;
      return h('tr', {
        class: `s-${s.key}${s.running ? ' running' : ''}${tl.status === 'planned' ? ' planned' : ''}`,
        style: `--accent:${tl.accent}`,
        tabindex: '0',
        onmouseenter: () => setMode(tl.id),
        onmouseleave: () => setMode(null),
        onfocus: () => setMode(tl.id),
        onblur: () => setMode(null),
        onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') navigate('tools'); },
        onclick: () => navigate('tools'),
      },
        h('td', { class: 'time' }, time),
        h('td', { class: 'train' }, h('span', { class: 'cat' }, tl.trainCategory), ' ', TRAIN_NO[tl.id] ?? ''),
        h('td', { class: 'dest' }, h('strong', null, tl.name), h('small', null, (d.tool as Record<string, { role: string }>)[tl.id].role)),
        h('td', { class: 'ver' }, s.installed?.version ?? '—'),
        h('td', { class: 'remark' }, h('span', { class: 'pill' }, statusLabel(s))),
        h('td', { class: 'act' }, action));
    });
    board.append(
      h('div', { class: 'board-head' },
        h('h2', null, d.home.boardTitle, h('span', null, d.home.boardSub)),
        h('span', { class: 'board-logo', 'aria-hidden': 'true' }, 'COYPU')),
      h('table', null,
        h('thead', null, h('tr', null,
          h('th', null, d.home.colTime), h('th', null, d.home.colTrain), h('th', null, d.home.colDestination),
          h('th', null, d.home.colPlatform), h('th', null, d.home.colRemark), h('th', null, ''))),
        h('tbody', null, ...rows)),
    );
  };

  async function launch(tl: Tool) {
    try {
      await api.launchTool(tl.id);
      toast(fmt(d.tools.launched, { name: tl.name }), 'ok');
    } catch (e) {
      toast(errorText(e), 'error');
    }
  }

  renderBanners();
  renderChain();
  renderBoard();
  const lower = h('div', { class: 'home-lower' }, board, chainEl);
  const el = h('div', { class: 'view home' }, hero, banners, lower);
  const tick = setInterval(renderBoard, 60_000);

  return {
    el,
    update() {
      renderBanners();
      renderChain();
      renderBoard();
      network?.setReducedMotion(reducedMotion());
    },
    destroy() {
      clearInterval(tick);
      network?.destroy();
    },
  };
}

/** An analogue station clock: white face, black bars and hands, a thin second hand. */
function stationClock(): HTMLElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  svg.setAttribute('role', 'img');
  const mk = (tag: string, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    svg.append(e);
    return e;
  };
  mk('circle', { r: 48, class: 'face' });
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    mk('rect', { x: big ? -1.8 : -0.6, y: -45, width: big ? 3.6 : 1.2, height: big ? 10 : 3.5, transform: `rotate(${i * 6})`, class: 'tick' });
  }
  const hour = mk('rect', { x: -2.6, y: -24, width: 5.2, height: 30, class: 'hand' });
  const minute = mk('rect', { x: -2, y: -38, width: 4, height: 44, class: 'hand' });
  const second = mk('g', { class: 'second' });
  const sl = document.createElementNS(ns, 'rect');
  for (const [k, v] of Object.entries({ x: -0.6, y: -36, width: 1.2, height: 48 })) sl.setAttribute(k, String(v));
  second.append(sl);
  mk('circle', { r: 2.2, class: 'pin' });
  const wrap = h('div', { class: 'station-clock' });
  wrap.append(svg);
  const set = () => {
    const n = new Date();
    const s = n.getSeconds(), m = n.getMinutes() + s / 60, hr = (n.getHours() % 12) + m / 60;
    hour.setAttribute('transform', `rotate(${hr * 30})`);
    minute.setAttribute('transform', `rotate(${Math.floor(n.getMinutes()) * 6})`);
    second.setAttribute('transform', `rotate(${s * 6})`);
    svg.setAttribute('aria-label', `${t().home.clock} ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`);
  };
  set();
  const id = setInterval(() => {
    if (!wrap.isConnected) clearInterval(id);
    else set();
  }, 1000);
  return wrap;
}
