// Home: the railway map with the lines of the projects on this computer, the last project beside it with its way to the
// model, and the tools below.
import { open } from '@tauri-apps/plugin-dialog';
import { api, type Tool } from '../api';
import { guides } from '../content/guides';
import type { Guide } from '../content/types';
import { clear, h, toast } from '../dom';
import { lineLength } from '../geo';
import { czechOf, fmt, fmtDate, fmtUnit, loc, plural, t } from '../i18n';
import { badge, icon, type IconName } from '../icons';
import { RailwayMap } from '../map';
import { lastLines, readOwnLines, type OwnLine } from '../own-lines';
import { lineName, linePieces, lines as railway, linesAlong, linesAt, pieces, type Place } from '../railway';
import { searchField } from '../search';
import { checkUpdates, errorText, launcherUpdate, openUrl, store, tool, toolState } from '../state';
import { stripView } from '../strip';
import { CHECKS, MAIN, step, type Step, type StepId } from '../workflow';
import { typeLabel } from './preview';
import { createProject } from './project-dialogs';
import { projectLink } from './projects';
import { navigate, type View } from './view';

/** What the right panel shows instead of the last project */
type Subject =
  | { kind: 'line'; line: number }
  | { kind: 'track'; piece: number; lines: number[] }
  | { kind: 'place'; place: Place; lines: number[] }
  | { kind: 'projects'; ids: string[] };

const SIGN: Record<Step['state'], IconName> = { done: 'done', outdated: 'outdated', conflict: 'error', waiting: 'waiting' };

/** The switch above the map keeps its place while the program runs */
let onlyOwn = false;

export function homeView(): View {
  const d = t().home;
  const err = (e: unknown) => toast(errorText(e), 'error');
  let own: OwnLine[] = lastLines() ?? [];
  let known = lastLines() !== null;
  let subject: Subject | null = null;
  let disposed = false;
  const id = (l: OwnLine) => l.project.path;
  const openLine = (path: string) => navigate(projectLink(path));

  // ---------------------------------------------------------------- the map

  const zoomIn = square('add', d.zoomIn, () => map.zoom(1.6));
  const zoomOut = square('remove', d.zoomOut, () => map.zoom(1 / 1.6));
  const map = new RailwayMap({
    onTrack: (piece, lines) => choose(lines.length === 1 ? { kind: 'line', line: lines[0] } : { kind: 'track', piece, lines }),
    onProjects: (ids) => (ids.length === 1 ? openLine(ids[0]) : choose({ kind: 'projects', ids })),
    onScale: (more, less) => {
      zoomIn.setAttribute('aria-disabled', String(!more));
      zoomOut.setAttribute('aria-disabled', String(!less));
    },
    labels: { map: d.map, help: d.mapHelp, project: (n) => fmt(d.openProject, { n }), unnamed: d.unnamed },
  });
  map.setOnlyOwn(onlyOwn);
  const noOwn = h('p', { class: 'message', hidden: true }, icon('info', 16), h('span', null, d.noOwnLines));
  map.el.append(noOwn,
    h('p', { class: 'credit' }, d.creditBefore, h('button', { class: 'link', type: 'button', onclick: () => openUrl('https://www.openstreetmap.org/copyright', (m) => toast(m, 'error')) }, d.creditLink), d.creditAfter));

  const modes = h('div', { class: 'segment', role: 'group', 'aria-label': d.map });
  const renderModes = () => {
    const n = own.filter((l) => l.axes.length).length;
    const button = (mine: boolean, label: string) => h('button', { type: 'button', 'aria-pressed': String(onlyOwn === mine), onclick: () => {
      onlyOwn = mine;
      map.setOnlyOwn(mine);
      renderModes();
      modes.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
    } }, label);
    clear(modes);
    modes.append(button(false, d.allLines), button(true, n ? `${d.myLines} ${n}` : d.myLines));
    noOwn.hidden = !(onlyOwn && known && n === 0);
  };

  const search = searchField({
    projects: () => own.map((l) => ({ id: id(l), name: l.project.name })),
    onProject: openLine,
    onLine: (line) => {
      map.show({ lines: [line] });
      choose({ kind: 'line', line }, true);
    },
    onPlace: (place) => {
      map.show({ place: [place[1], place[2]] });
      choose({ kind: 'place', place, lines: linesAt([place[1], place[2]]) }, true);
    },
  });

  // ---------------------------------------------------------------- the panel on the right

  const panel = h('aside', { class: 'side-panel', 'aria-label': d.lastProject });

  function choose(s: Subject | null, focus = false) {
    subject = s;
    map.select(!s || s.kind === 'projects' ? { lines: [] } : s.kind === 'line' ? { lines: [s.line] } : s.kind === 'track' ? { lines: [], piece: s.piece } : { lines: [], place: s.place });
    renderPanel();
    panel.scrollTop = 0;
    if (focus) panel.querySelector<HTMLElement>('h1')?.focus();
  }

  const heading = (note: string, title: string) => [h('span', { class: 'note' }, note), h('h1', { tabindex: '-1' }, title)];
  const back = () => h('button', { class: 'link', type: 'button', onclick: () => choose(null, true) }, `← ${own.length ? d.back : d.backFirst}`);
  const button = (label: string, act: () => void, main = false) => h('button', { class: `btn${main ? ' primary' : ''}`, type: 'button', onclick: act }, label);

  const stepRow = (s: Step, view: OwnLine) => {
    const v = s.version;
    const note = s.state === 'conflict' ? d.stepConflict
      : s.state === 'outdated' ? (s.newer?.newer ? fmt(['landxml', 'coypuf'].includes(s.newer.typeKey) ? d.stepAxisNewer : d.stepNewer, { n: s.newer.name, r: s.newer.newer }) : d.stepUpstream)
        : v ? fmt(d.stepDone[v.stage], { r: v.revision, d: fmtDate(v.time) })
          : waiting(s.id);
    const name = d.step[s.id];
    return h('li', { class: `is-${s.state}` }, icon(SIGN[s.state], 16),
      h('span', null, s.container ? h('a', { href: `#/${projectLink(id(view), s.container.id)}`, title: `${s.container.name}, ${s.container.title}` }, name) : h('strong', null, name), h('small', null, note)));
  };
  const waiting = (s: StepId) => {
    if (s === 'parcels') return d.stepUnchecked;
    if (s === 'structure') return fmt(d.stepNoTool, { name: tool('designer')?.name ?? '' });
    return d.stepWaiting;
  };

  const lastProject = (l: OwnLine) => {
    const p = l.view;
    const reading = !p && !l.error;
    return [
      h('section', null, ...heading(d.lastProject, l.project.name),
        l.axes.length ? stripView(l.axes[0]) : null,
        reading ? h('p', { class: 'note' }, d.reading) : null,
        l.error ? h('p', { class: 'message warning' }, icon('warning', 16), h('span', null, `${d.unreachable} ${errorText(l.error)}`)) : null,
        p && l.problem ? h('p', { class: 'note' }, d.noLine[l.problem]) : null,
        h('div', { class: 'actions' }, button(d.open, () => openLine(id(l)), true), button(d.other, () => navigate('projects')))),
      p ? h('section', null,
        h('ol', { class: 'way' }, ...MAIN.map((s) => stepRow(step(p, s), l))),
        h('h2', { class: 'note' }, d.checks),
        h('ul', { class: 'way apart' }, ...CHECKS.map((s) => stepRow(step(p, s), l)))) : null,
      guideInProgress(),
    ];
  };

  const guideInProgress = () => {
    const done = (g: Guide) => g.steps.filter((s) => store.info.settings.guideProgress[g.id]?.includes(s.id)).length;
    const g = guides.find((x) => done(x) > 0 && done(x) < x.steps.length);
    return g ? h('section', { class: 'tight' },
      h('p', null, h('strong', null, d.guide), ' ', h('span', { class: 'note' }, plural(t().guides.progress, g.steps.length, { d: done(g), z: czechOf(g.steps.length) }))),
      h('a', { href: `#/guides/${g.id}` }, loc(g.title))) : null;
  };

  const firstDay = () => [
    h('section', { class: 'first' }, h('h1', { tabindex: '-1' }, d.noProject), h('p', null, d.noProjectHelp),
      button(d.create, () => create(), true), button(d.openFolder, openFolder)),
    h('section', null, h('h2', null, d.start), h('p', null, plural(d.startHelp, guides[0].steps.length)), h('a', { class: 'btn', href: `#/guides/${guides[0].id}` }, d.openGuide)),
    h('section', null, h('p', { class: 'note' }, d.promise)),
  ];

  const choices = (rows: { label: string; note?: string; act: () => void }[]) =>
    h('ul', { class: 'choices' }, ...rows.map((r) => h('li', null, h('button', { type: 'button', onclick: r.act }, h('span', null, r.label), r.note ? h('small', null, r.note) : null))));
  const lineChoices = (list: number[]) => choices(list.map((line) => ({ label: lineName(line), act: () => choose({ kind: 'line', line }, true) })));
  const projectChoices = (list: OwnLine[]) => choices(list.map((l) => ({ label: l.project.name, note: fmt(t().projects.opened, { d: fmtDate(l.project.openedAt, true) }), act: () => openLine(id(l)) })));

  /** A line without a project: what it is, and how a project of it begins. Nothing is made by the click itself. */
  const newProject = (name: string | null) => {
    const feeder = tool('feeder');
    return h('section', null, h('p', null, d.lineFree),
      button(d.create, () => create(name ? fmt(d.projectName, { n: name }) : ''), true),
      feeder ? h('div', { class: 'beside' }, badge(feeder.id, 32), h('span', null, h('strong', null, feeder.name), h('small', null, versionOf(feeder)))) : null,
      feeder ? toolButton(feeder) : null);
  };

  const subjectView = (s: Subject): (HTMLElement | null)[] => {
    if (s.kind === 'projects') {
      return [h('section', null, back(), h('h1', { tabindex: '-1' }, d.moreProjects), projectChoices(own.filter((l) => s.ids.includes(id(l)))))];
    }
    if (s.kind === 'place') {
      return [h('section', null, back(), ...heading(d.placeLines, s.place[0]), s.lines.length ? lineChoices(s.lines) : h('p', null, d.noLines))];
    }
    if (s.kind === 'track' && s.lines.length) return [h('section', null, back(), h('h1', { tabindex: '-1' }, d.moreLines), lineChoices(s.lines))];
    const line = s.kind === 'line' ? s.line : null;
    const course = line === null ? [pieces[(s as { piece: number }).piece][1]] : linePieces(line);
    const here = line === null ? [] : own.filter((l) => l.axes.some((a) => linesAlong(a.course).includes(line)));
    return [
      h('section', null, back(), ...heading(d.lineNote, line === null ? d.unnamed : lineName(line)),
        h('p', { class: 'note' }, fmt(d.lineLength, { l: fmtUnit(course.reduce((sum, c) => sum + lineLength(c), 0), t().units.km) }))),
      here.length ? h('section', null, h('h2', { class: 'note' }, d.lineProjects), projectChoices(here)) : newProject(line === null ? null : railway[line].filter(Boolean).join(' ')),
    ];
  };

  const renderPanel = () => {
    clear(panel);
    const content = subject ? subjectView(subject) : own.length ? lastProject(own[0]) : known ? firstDay() : [h('section', null, h('p', { class: 'note' }, d.reading))];
    panel.append(...content.filter((x) => x !== null));
    panel.setAttribute('aria-label', panel.querySelector('h1')?.textContent ?? d.lastProject);
  };

  async function create(name = '') {
    try {
      const p = await createProject(name);
      if (!p) return;
      toast(fmt(t().projects.form.created, { p: p.path }), 'ok', 6000);
      openLine(p.path);
    } catch (e) {
      err(e);
    }
  }

  async function openFolder() {
    try {
      const dir = await open({ directory: true, multiple: false, title: t().projects.openTitle, defaultPath: store.info.paths.workspace });
      if (typeof dir === 'string') openLine((await api.projectOpen(dir)).path);
    } catch (e) {
      err(e);
    }
  }

  // ---------------------------------------------------------------- messages above the map

  const banners = h('div', { class: 'banners' });
  const renderBanners = () => {
    clear(banners);
    const lu = launcherUpdate();
    if (lu) {
      banners.append(h('div', { class: 'banner news' }, icon('import', 16),
        h('span', null, fmt(d.launcherUpdate, { v: lu.version })),
        h('button', { class: 'btn small', type: 'button', onclick: () => api.openUrl(lu.htmlUrl).catch(err) }, t().common.releasePage)));
    }
    if (!store.info.settings.autoCheckUpdates && Object.keys(store.releases).length === 0) {
      banners.append(h('div', { class: 'banner' }, icon('info', 16), h('span', null, d.updatesOff),
        h('button', { class: 'btn small', type: 'button', disabled: store.checking, onclick: () => checkUpdates().catch(err) },
          store.checking ? t().tools.checking : d.checkNow)));
    }
  };

  // ---------------------------------------------------------------- the tools

  const versionOf = (tl: Tool) => {
    const s = toolState(tl);
    const p = store.progress.get(tl.id);
    if (p && p.phase !== 'done') return t().home.toolWorking;
    if (s.running) return t().status.running;
    return s.installed ? fmt(d.toolVersion, { v: s.installed.version }) : t().status[s.key];
  };

  const toolButton = (tl: Tool) => {
    const s = toolState(tl);
    if (s.canLaunch) return h('button', { class: 'btn small', type: 'button', 'aria-label': `${t().tools.launch} ${tl.name}`, disabled: s.running && tl.id !== 'karto', onclick: () => launch(tl) }, t().tools.launch);
    const guide = guides.find((g) => g.id === (tl.id === 'builder' ? 'to-builder' : tl.id === 'designer' ? 'designer-preview' : ''));
    if (guide) return h('a', { class: 'btn small', href: `#/guides/${guide.id}` }, tl.status === 'planned' ? d.whatIsPlanned : d.howToStart);
    return h('a', { class: 'btn small', href: `#/tools/${tl.id}`, 'aria-label': `${t().tools.install} ${tl.name}` }, t().tools.install);
  };

  const cell = (tl: Tool) => {
    const s = toolState(tl);
    const role = (t().tool as Record<string, { role: string }>)[tl.id].role;
    const files = (list: string[]) => list.map(typeLabel).join(', ');
    const tip = [role, tl.consumes.length ? fmt(d.toolReads, { list: files(tl.consumes) }) : '', tl.produces.length ? fmt(d.toolMakes, { list: files(tl.produces) }) : ''].filter(Boolean).join('\n');
    return h('li', { 'data-tool': tl.id },
      h('div', { class: 'who' }, badge(tl.id, 32), h('div', null, h('a', { href: `#/tools/${tl.id}`, title: tip }, tl.name), h('small', { class: s.running ? 'on' : null }, versionOf(tl)))),
      h('p', { class: 'role' }, role),
      h('div', { class: 'act' }, toolButton(tl), s.key === 'update' ? h('a', { href: `#/tools/${tl.id}` }, fmt(t().tools.update, { v: s.latest?.version ?? '' })) : null));
  };

  const bar = h('section', { class: 'toolbar', 'aria-label': t().tools.title });
  let shown = '';
  const renderBar = () => {
    // The state of the tools is asked every few seconds; only a real change may touch what somebody is using
    const now = JSON.stringify(store.info.catalog.tools.map((tl) => [toolState(tl), store.progress.get(tl.id)?.phase]));
    if (now === shown) return;
    shown = now;
    const focused = bar.contains(document.activeElement) ? document.activeElement?.closest<HTMLElement>('[data-tool]')?.dataset.tool : null;
    const tools = store.info.catalog.tools;
    const checks = ['tdu', 'designer'].map((x) => tools.find((tl) => tl.id === x)).filter((x) => x !== undefined);
    const main = tools.filter((x) => !checks.includes(x)).sort((a, b) => a.stage - b.stage);
    const group = (title: string, list: Tool[]) => h('div', { class: 'group' }, h('h2', null, title), h('ul', null, ...list.map(cell)));
    clear(bar);
    bar.append(group(d.main, main), group(d.checks, checks));
    if (focused) bar.querySelector<HTMLElement>(`[data-tool="${focused}"] .act > *`)?.focus();
  };

  async function launch(tl: Tool) {
    try {
      await api.launchTool(tl.id);
      toast(fmt(t().tools.launched, { name: tl.name }), 'ok');
    } catch (e) {
      err(e);
    }
  }

  // ---------------------------------------------------------------- all together

  const show = (lines: OwnLine[]) => {
    if (disposed) return;
    // The same file gives the same axis again, so nothing is drawn anew when somebody only comes back to the window
    const sameLine = (a: OwnLine, b?: OwnLine) => id(a) === (b && id(b)) && a.project.name === b?.project.name && a.axes.length === b.axes.length && a.axes.every((x, i) => x === b.axes[i]);
    const sameMap = known && own.length === lines.length && own.every((l, i) => sameLine(l, lines[i]));
    const text = (l?: OwnLine) => JSON.stringify(l && [l.view, l.problem, l.error]);
    const samePanel = known && own.length > 0 && lines.length > 0 && sameLine(own[0], lines[0]) && text(own[0]) === text(lines[0]);
    [own, known] = [lines, true];
    if (!sameMap) map.setOwn(own.filter((l) => l.axes.length).map((l) => ({ id: id(l), name: l.project.name, href: `#/${projectLink(id(l))}`, courses: l.axes.map((a) => a.course) })));
    renderModes();
    if (!subject && !samePanel) renderPanel();
  };
  const read = () => readOwnLines(show).catch((e) => { if (!disposed) err(e); });
  const onFocus = () => { if (!document.querySelector('dialog[open]')) read(); };
  window.addEventListener('focus', onFocus);

  if (known) {
    known = false;
    show(own);
  }
  renderModes();
  renderBanners();
  renderBar();
  renderPanel();
  read();

  const el = h('div', { class: 'view home', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Escape' && subject && !e.defaultPrevented) choose(null); } },
    h('header', { class: 'map-head' }, modes, search, h('span', { class: 'grow' }), zoomOut, zoomIn, square('fit', d.fit, () => map.fit())),
    banners, map.el, panel, bar);
  return {
    el,
    update() {
      renderBanners();
      renderBar();
    },
    destroy() {
      disposed = true;
      window.removeEventListener('focus', onFocus);
      map.destroy();
    },
  };
}

/** A button with only an icon; its name is read out and shown when the pointer rests on it. */
function square(name: IconName, label: string, act: () => void): HTMLButtonElement {
  return h('button', { class: 'btn square', type: 'button', title: label, 'aria-label': label, onclick: (e: Event) => { if ((e.currentTarget as HTMLElement).getAttribute('aria-disabled') !== 'true') act(); } }, icon(name, 20));
}
