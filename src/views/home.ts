// Home: the railway network, the departure board of the tools and the chain from OSM to the 3D model.
import { api, type Tool } from '../api';
import { mascot, toolIcon } from '../content/art';
import { clear, h, icon, toast } from '../dom';
import { NetworkMap, networkSource, type MapMode } from '../hero/network';
import { fmt, t } from '../i18n';
import { checkUpdates, errorText, launcherUpdate, reducedMotion, statusLabel, store, toolState } from '../state';
import { navigate, type View } from './view';

const TRAIN_NO: Record<string, string> = { feeder: '2101', coypu: '1022', karto: '503', builder: '1844', designer: '4105', tdu: '8130' };
const MODES: MapMode[] = ['feeder', 'coypu', 'karto', 'builder', 'designer', 'tdu'];
const SVG = 'http://www.w3.org/2000/svg';

export function homeView(): View {
  const d = t();
  const tools = store.info.catalog.tools;
  const chain = tools.filter((x) => x.group === 'chain').sort((a, b) => a.stage - b.stage);
  const companions = tools.filter((x) => x.group === 'companion');
  const byId = (id: string) => tools.find((x) => x.id === id)!;
  const shortName = (tl: Tool) => tl.name.replace(/^COYPU /, '');
  const role = (tl: Tool) => (d.tool as Record<string, { role: string }>)[tl.id].role;

  // ---- the map: a view picker, the network, and beside it the key: what the view shows and its legend
  let picked: MapMode | null = null;
  let shown: MapMode | null = null;
  let network: NetworkMap | null = null;
  const frame = h('div', { class: 'map-frame' });
  const caption = h('div', { class: 'map-caption', 'aria-live': 'polite' });
  const legend = h('ul', { class: 'map-legend' });
  const figure = h('div', { class: 'map-key-figure' });
  const key = h('section', { class: 'map-key', 'aria-label': d.home.map.views }, caption, h('div', { class: 'map-key-row' }, legend, figure));
  const picker = h('div', { class: 'map-views', role: 'radiogroup', 'aria-label': d.home.map.views });
  const renderPicker = () => {
    clear(picker);
    const opt = (mode: MapMode | null, label: string, planned = false) => {
      const on = picked === mode;
      return h('button', {
        type: 'button',
        role: 'radio',
        'aria-checked': on ? 'true' : 'false',
        class: `${on ? 'active' : ''}${planned ? ' planned' : ''}`,
        onclick: () => { picked = mode; renderPicker(); show(mode); },
      }, label);
    };
    picker.append(opt(null, d.home.map.network), ...MODES.map((m) => opt(m, shortName(byId(m)), byId(m).status === 'planned')));
  };
  const show = (mode: MapMode | null) => {
    shown = mode;
    network?.setMode(mode);
    renderCaption();
  };
  const preview = (mode: string | null) => show(mode && (MODES as string[]).includes(mode) ? (mode as MapMode) : picked);
  const renderCaption = () => {
    clear(caption);
    clear(legend);
    clear(figure);
    const m = d.home.map;
    const item = (cls: string, label: string) => h('li', null, swatch(cls), label);
    if (!shown) {
      caption.append(h('strong', null, m.title), h('span', null, m.hint));
      legend.append(item('main', m.legend.main), item('branch', m.legend.branch), item('electric', m.legend.electric),
        item('narrow', m.legend.narrow), item('number', m.legend.number), item('train', m.legend.train));
      return;
    }
    caption.append(h('strong', null, byId(shown).name), h('span', null, m.modes[shown]));
    const fig = mascot(shown, 150);
    if (fig) figure.append(fig);
    if (shown === 'coypu' || shown === 'karto') {
      const bands = shown === 'coypu' ? m.tractionBands : m.distanceBands;
      const prefix = shown === 'coypu' ? 't' : 'b';
      legend.append(h('li', { class: 'legend-title' }, shown === 'coypu' ? m.traction : m.distance),
        ...bands.map((label, i) => item(`band ${prefix}${i}`, label)));
    } else if (shown === 'feeder') {
      legend.append(item('featured', m.feederLegend[0]), item('vertex', m.feederLegend[1]));
    } else if (shown === 'builder') {
      legend.append(item('track', m.builderLegend));
    } else if (shown === 'designer') {
      legend.append(item('grid', m.designerLegend));
    } else {
      legend.append(item('corridor', m.tduLegend));
    }
  };
  const credit = h('button', {
    class: 'map-credit',
    type: 'button',
    title: d.home.map.creditTitle,
    onclick: () => api.openUrl(networkSource.terms).catch((e) => toast(errorText(e), 'error')),
  }, fmt(d.home.map.credit, { source: networkSource.data }));
  renderPicker();
  renderCaption();

  const hero = h('section', { class: 'hero' },
    h('div', { class: 'hero-copy' },
      h('h1', null, d.home.title),
      h('p', { class: 'lead' }, d.home.lead),
      h('div', { class: 'cta' },
        h('a', { class: 'btn primary', href: '#/tools' }, icon('download', 16), d.home.ctaTools),
        h('div', { class: 'cta-links' },
          h('a', { href: '#/guides/osm-to-map' }, icon('guides', 16), d.home.ctaGuide),
          h('a', { href: '#/files' }, icon('files', 16), d.home.ctaFiles)))),
    key,
    h('div', { class: 'hero-map' }, picker, frame, credit),
  );
  requestAnimationFrame(() => {
    if (!frame.isConnected) return;
    network = new NetworkMap(frame, { reducedMotion: reducedMotion() });
    network.setMode(shown);
  });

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
  };

  // ---- the chain, drawn as a line diagram: data formats are the stations, tools the sections between them
  const hover = (tl: Tool) => ({
    onmouseenter: () => preview(tl.id),
    onmouseleave: () => preview(null),
    onfocus: () => preview(tl.id),
    onblur: () => preview(null),
  });
  const chainEl = h('section', { class: 'chain', 'aria-label': d.home.chainTitle });
  const outputs = d.home.outputs;
  const stop = (label: string, cls = '') => h('span', { class: `stop ${cls}` }, label);
  const leg = (tl: Tool) => h('a', { class: `leg${tl.status === 'planned' ? ' planned' : ''}`, href: '#/tools', ...hover(tl) },
    h('strong', null, shortName(tl)), h('small', null, role(tl)));
  const renderChain = () => {
    clear(chainEl);
    chainEl.append(
      h('h2', { class: 'section-title' }, d.home.chainTitle, h('small', null, d.home.chainHint)),
      h('div', { class: 'route' },
        h('div', { class: 'route-row route-main' },
          stop(outputs.osm, 'end'), leg(byId('feeder')), stop(outputs.landxml), leg(byId('coypu')), stop(outputs.coypu), leg(byId('karto')), stop(outputs.map, 'end')),
        h('div', { class: 'route-branches' },
          h('div', { class: 'route-row' }, leg(byId('builder')), stop(outputs.model, 'end')),
          ...companions.map((c) => h('div', { class: 'route-row' }, leg(c), stop(outputs.parcels, 'end'))),
          h('div', { class: 'route-row' }, leg(byId('designer')), stop(outputs.substructure, 'end muted')))),
    );
  };

  // ---- departure board
  const board = h('section', { class: 'board', 'aria-label': d.home.boardTitle });
  const clock = stationClock();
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
          ? h('a', { class: 'btn small', href: '#/tools', onclick: (e: Event) => e.stopPropagation() }, icon('download', 14), d.tools.install)
          : null;
      return h('tr', {
        class: `s-${s.key}${s.running ? ' running' : ''}${tl.status === 'planned' ? ' planned' : ''}`,
        tabindex: '0',
        ...hover(tl),
        onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') navigate('tools'); },
        onclick: () => navigate('tools'),
      },
        h('td', { class: 'time' }, time),
        h('td', { class: 'train' }, h('span', { class: 'cat' }, tl.trainCategory), TRAIN_NO[tl.id] ?? ''),
        h('td', { class: 'dest' }, toolIcon(tl.id, 34, tl.id === 'tdu' ? 'TDU' : ''), h('div', null, h('strong', null, tl.name), h('small', null, role(tl)))),
        h('td', { class: 'ver' }, s.installed?.version ?? '—'),
        h('td', { class: 'remark' }, h('span', { class: 'pill' }, statusLabel(s))),
        h('td', { class: 'act' }, action));
    });
    const checksOff = !store.info.settings.autoCheckUpdates && Object.keys(store.releases).length === 0;
    board.append(
      h('div', { class: 'board-head' },
        h('h2', null, d.home.boardTitle, h('span', null, d.home.boardSub)),
        checksOff ? h('div', { class: 'board-note' }, h('span', null, d.home.updatesOff),
          h('button', { class: 'btn small on-dark', type: 'button', disabled: store.checking, onclick: () => checkUpdates().catch((e) => toast(errorText(e), 'error')) },
            store.checking ? d.tools.checking : d.home.checkNow)) : null,
        clock),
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
  const el = h('div', { class: 'view home' }, hero, banners, h('div', { class: 'home-lower' }, board, chainEl));
  const tick = setInterval(renderBoard, 60_000);

  return {
    el,
    update() {
      renderBanners();
      renderBoard();
      network?.setReducedMotion(reducedMotion());
    },
    destroy() {
      clearInterval(tick);
      network?.destroy();
    },
  };
}

/** A legend sample, drawn like the map. */
function swatch(cls: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 30 12');
  svg.setAttribute('aria-hidden', 'true');
  const add = (tag: string, attrs: Record<string, string>) => {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.append(e);
  };
  const line = (part: string, d = 'M1 6H29') => add('path', { d, class: `sw ${part}` });
  if (cls === 'number') {
    add('text', { x: '15', y: '10', 'text-anchor': 'middle', class: 'sw-number' });
    svg.lastChild!.textContent = '010';
  } else if (cls === 'train') { line('branch'); line('train-case', 'M9 6H21'); line('train-body', 'M9 6H21'); }
  else if (cls === 'electric') { line('electric'); line('branch'); }
  else if (cls === 'vertex') { line('featured', 'M1 9L15 3L29 8'); for (const [x, y] of [[1, 9], [15, 3], [29, 8]]) add('circle', { cx: String(x), cy: String(y), r: '2.4', class: 'sw vertex' }); }
  else if (cls === 'track') { line('sleepers'); line('rails'); line('rails-gap'); }
  else if (cls === 'grid') { line('grid', 'M1 2H29M1 10H29M6 0V12M24 0V12'); }
  else if (cls === 'corridor') { line('corridor'); line('featured'); }
  else line(cls);
  return svg;
}

/** A station clock: white face, black bars and hands, a thin second hand. */
function stationClock(): HTMLElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  svg.setAttribute('role', 'img');
  const mk = (tag: string, attrs: Record<string, string | number>, parent: Element = svg) => {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    parent.append(e);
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
  mk('rect', { x: -0.6, y: -36, width: 1.2, height: 48 }, second);
  mk('circle', { r: 2.2, class: 'pin' });
  const wrap = h('div', { class: 'station-clock' });
  wrap.append(svg);
  const set = () => {
    const n = new Date();
    const s = n.getSeconds(), m = n.getMinutes() + s / 60, hr = (n.getHours() % 12) + m / 60;
    hour.setAttribute('transform', `rotate(${hr * 30})`);
    minute.setAttribute('transform', `rotate(${n.getMinutes() * 6})`);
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
