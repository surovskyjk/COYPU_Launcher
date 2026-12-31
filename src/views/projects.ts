// Projects: the list of projects on this computer, and one project with its files, states and history.
import { open } from '@tauri-apps/plugin-dialog';
import { api, isAppError, type Container, type HistoryEvent, type ProjectIssue, type ProjectView, type RecentProject, type SourceView, type Transmittal, type Version, type WorkingFile } from '../api';
import { clear, h, icon, modal, toast } from '../dom';
import { fmt, fmtBytes, fmtDate, plural, t } from '../i18n';
import { latest, STAGES, usedIn } from '../projects';
import { errorText, store, tool, toolState } from '../state';
import { typeLabel } from './preview';
import { addFile, askName, createProject, editDetails, editProject, findingText, lockNote, moveOn, recordVersion, renameContainer } from './project-dialogs';
import { checkReceived, createTransmittal, transmittalPanel } from './transmittals';
import { navigate, type View } from './view';

/** Types COYPU Builder opens; the Rust side reads the same list from the catalogue. */
const BUILDER_TYPES = ['landxml', 'coypu', 'coypub'];
const err = (e: unknown) => toast(errorText(e), 'error', 7000);
const link = (path: string, id?: string) => `projects/${encodeURIComponent(path)}${id ? `/${id}` : ''}`;

export function projectsView(params: string[]): View {
  return params[0] ? projectView(params[0], params[1] ?? null) : listView();
}

// ------------------------------------------------------------------ the list

function listView(): View {
  const d = t().projects;
  const body = h('div', { class: 'project-list' });
  const you = h('section', { class: 'card you' });

  const renderYou = () => {
    clear(you);
    you.append(
      h('h2', null, d.you.title),
      h('p', { class: 'muted' }, d.you.help),
      h('div', { class: 'path-row' },
        h('strong', null, store.info.settings.authorName || d.you.notSet),
        h('button', { class: 'btn small', type: 'button', onclick: () => askName().then(renderYou) }, t().common.change)));
  };

  const card = (p: RecentProject) => h('article', { class: 'card project-card' },
    h('div', { class: 'project-main' },
      h('h2', null, h('a', { href: `#/${link(p.path)}` }, p.name)),
      h('code', { class: 'path' }, p.path),
      h('small', { class: 'muted' }, fmt(d.opened, { d: fmtDate(p.openedAt, true) }))),
    h('div', { class: 'actions' },
      h('button', { class: 'btn primary', type: 'button', onclick: () => navigate(link(p.path)) }, t().common.open),
      h('button', { class: 'icon-btn', type: 'button', title: t().common.openFolder, 'aria-label': `${t().common.openFolder}: ${p.name}`, onclick: () => api.openFolder(p.path).catch(err) }, icon('folder', 17)),
      h('button', { class: 'icon-btn', type: 'button', title: d.forget, 'aria-label': `${d.forget}: ${p.name}`, onclick: () => forget(p) }, icon('x', 17))));

  async function load() {
    try {
      const list = await api.projects();
      clear(body);
      if (!list.length) body.append(h('div', { class: 'empty big' }, h('p', null, d.empty)));
      body.append(...list.map(card));
    } catch (e) {
      err(e);
    }
  }

  async function forget(p: RecentProject) {
    try {
      await api.projectForget(p.path);
      toast(d.forgotten, 'ok');
      load();
    } catch (e) {
      err(e);
    }
  }

  async function openFolder() {
    try {
      const dir = await open({ directory: true, multiple: false, title: d.openTitle, defaultPath: store.info.paths.workspace });
      if (typeof dir !== 'string') return;
      navigate(link((await api.projectOpen(dir)).path));
    } catch (e) {
      err(e);
    }
  }

  async function create() {
    const p = await createProject();
    if (!p) return;
    toast(fmt(d.form.created, { p: p.path }), 'ok', 6000);
    navigate(link(p.path));
  }

  renderYou();
  load();
  return {
    el: h('div', { class: 'view projects' },
      h('header', { class: 'view-head' },
        h('div', null, h('h1', null, d.title), h('p', { class: 'lead' }, `${d.lead} ${d.standard}`)),
        h('div', { class: 'head-actions' },
          h('button', { class: 'btn', type: 'button', onclick: create }, icon('plus', 16), d.create),
          h('button', { class: 'btn', type: 'button', onclick: openFolder }, icon('folder', 16), d.open))),
      body, you),
  };
}

// ------------------------------------------------------------------ one project

function projectView(path: string, selectedId: string | null): View {
  const d = t().projects;
  let project: ProjectView | null = null;
  let selected = selectedId;
  let working: { id: string; file: WorkingFile } | null = null;
  let loading = false;
  let disposed = false;

  const head = h('header', { class: 'view-head' });
  const issues = h('div', { class: 'banners' });
  const list = h('div', { class: 'file-list', role: 'listbox', 'aria-label': d.containers });
  const sent = h('div', { class: 'file-list', role: 'listbox', 'aria-label': d.transmittal.title });
  const sentHead = h('div', { class: 'side-actions' });
  const panel = h('section', { class: 'preview-panel' });

  const container = (): Container | null => project?.containers.find((c) => c.id === selected) ?? null;
  const transmittal = (): Transmittal | null => project?.transmittals.find((s) => s.id === selected) ?? null;
  const builderReady = () => { const b = tool('builder'); return !!b && toolState(b).canLaunch; };
  let builderWas = builderReady();

  const renderHead = () => {
    clear(head);
    const p = project;
    head.append(
      h('div', null,
        h('a', { class: 'back', href: '#/projects' }, `← ${d.back}`),
        h('h1', null, p?.name ?? '…'),
        p?.description ? h('p', { class: 'lead' }, p.description) : null,
        h('code', { class: 'path' }, path)),
      h('div', { class: 'head-actions' },
        h('button', { class: 'btn', type: 'button', disabled: !p, onclick: () => act(add) }, icon('plus', 16), d.add),
        h('div', { class: 'head-links' },
          h('button', { class: 'link', type: 'button', disabled: !p, onclick: () => act(() => editProject(project!)) }, icon('edit', 15), d.details),
          h('button', { class: 'link', type: 'button', disabled: !p, onclick: verify }, icon('shield', 15), d.verify),
          h('button', { class: 'link', type: 'button', onclick: () => api.openFolder(path).catch(err) }, icon('folder', 15), t().common.openFolder),
          h('button', { class: 'link', type: 'button', onclick: () => load() }, icon('refresh', 15), d.refresh))));
  };

  const issueText = (i: ProjectIssue) => {
    const n = i.container ? project?.containers.find((c) => c.id === i.container)?.name ?? project?.transmittals.find((s) => s.id === i.container)?.number ?? d.issue.unknown : d.issue.project;
    return fmt(d.issue[i.code], { n });
  };

  const renderIssues = () => {
    clear(issues);
    if (!project) return;
    const texts = new Set(project.issues.map(issueText));
    if (project.conflict) texts.add(d.issue.conflict);
    for (const text of texts) issues.append(h('div', { class: 'banner accent' }, icon('warn', 18), h('span', null, text)));
  };

  const flag = (c: Container) =>
    c.conflict.length ? h('span', { class: 'pill small bad' }, d.conflict)
      : c.freshness === 'newer' ? h('span', { class: 'pill small warn' }, d.outdated)
        : c.freshness === 'upstream' ? h('span', { class: 'pill small warn' }, d.upstream) : null;

  const renderList = () => {
    clear(list);
    if (!project) return;
    for (const c of project.containers) {
      const active = c.id === selected;
      list.append(h('button', { type: 'button', role: 'option', class: `file-row container-row${active ? ' active' : ''}`, 'aria-selected': active ? 'true' : 'false', 'data-type': c.typeKey, onclick: () => select(c.id) },
        h('span', { class: 'fname' },
          h('strong', { class: 'mono' }, c.name),
          h('small', null, `${c.title}, ${typeLabel(c.typeKey)}`),
          h('span', { class: 'revs' },
            ...STAGES.map((s) => { const v = latest(c, s); return v ? h('span', { class: `rev rev-${s}`, title: d.state[s] }, v.revision) : null; }),
            flag(c)))));
    }
  };

  const renderSent = () => {
    clear(sent);
    clear(sentHead);
    if (!project) return;
    const x = d.transmittal;
    sentHead.append(
      h('button', { class: 'btn small', type: 'button', onclick: () => act(handOver) }, icon('plus', 14), x.add),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => act(() => checkReceived(project!)) }, icon('shield', 14), x.check));
    if (!project.transmittals.length) sent.append(h('p', { class: 'muted' }, x.none));
    for (const s of project.transmittals) {
      const active = s.id === selected;
      sent.append(h('button', { type: 'button', role: 'option', class: `file-row container-row${active ? ' active' : ''}`, 'aria-selected': active ? 'true' : 'false', onclick: () => select(s.id) },
        h('span', { class: 'fname' },
          h('strong', { class: 'mono' }, s.number),
          h('small', null, `${s.to}, ${fmtDate(s.time)}, ${plural(x.files, s.items.length)}`),
          s.receipts.length ? h('span', { class: 'revs' }, h('span', { class: 'pill small good' }, x.confirmed)) : null)));
    }
  };

  const stageBox = (c: Container, s: (typeof STAGES)[number]) => {
    const v = latest(c, s);
    return h('div', { class: `stage stage-${s}${v ? '' : ' none'}` },
      h('span', { class: 'stage-name' }, d.state[s]),
      h('strong', { class: 'mono' }, v?.revision ?? '–'),
      h('small', null, v ? `${v.suitability}, ${fmtDate(v.time)}` : d.noRevision),
      h('small', { class: 'muted' }, d.stateHelp[s]));
  };

  const sourceLine = (s: SourceView) => h('li', null,
    s.name ? h('a', { href: `#/${link(path, s.container)}`, class: 'mono' }, s.name) : h('span', { class: 'mono' }, '?'), ' ', h('span', { class: 'mono' }, s.revision), ' ',
    h('span', { class: `pill small${s.status === 'current' ? ' good' : ' warn'}` }, fmt(d.source[s.status], { r: s.newer ?? '' })));

  const eventText = (e: HistoryEvent) => {
    const x = d.event;
    const v = { r: e.revision ?? '', p: e.person ?? '', n: e.note };
    if (e.kind === 'move') return fmt(e.to === 'published' ? x.movePublished : x.moveShared, v);
    return fmt(x[e.kind], v);
  };

  const workingLine = (c: Container) => {
    if (working?.id !== c.id) return h('p', { class: 'muted' }, t().common.loading);
    const w = working.file;
    const x = d.working;
    const doc = w.coypub;
    return h('div', { class: 'working' },
      w.exists && w.changed === null ? null : h('p', { class: `meta ${w.changed || !w.exists ? 'warn' : 'ok'}` }, icon(w.changed || !w.exists ? 'warn' : 'check', 15),
        !w.exists ? x.missing : w.changed ? x.changed : fmt(x.same, { r: latest(c, 'wip')?.revision ?? '' })),
      doc ? h('p', { class: 'meta' }, icon('cube', 15), fmt(x.builder, { v: doc.toolVersion, t: fmtDate(doc.savedAt, true), r: doc.revision })) : null,
      doc?.linkedFiles ? h('p', { class: 'meta warn' }, icon('link', 15), findingText('linkedFiles', String(doc.linkedFiles))) : null,
      w.lock ? lockNote(w.lock) : null);
  };

  const versionRow = (c: Container, v: Version) => h('tr', { class: v.state === 'archived' ? 'old' : null },
    h('td', { class: 'mono' }, v.revision),
    h('td', null, h('span', { class: `state state-${v.state}` }, v.setAside ? (c.conflict.length ? d.conflict : d.setAside) : d.state[v.state])),
    h('td', { class: 'mono' }, v.suitability),
    h('td', null, fmtDate(v.time, true)),
    h('td', null, v.by),
    h('td', null, v.person ?? ''),
    h('td', null, v.note),
    h('td', null, h('button', { class: 'link mono', type: 'button', title: v.sha256, 'aria-label': `${t().common.copied}: SHA-256 ${v.revision}`, onclick: () => navigator.clipboard.writeText(v.sha256).then(() => toast(t().common.copied, 'ok', 1500)).catch(err) }, v.sha256.slice(0, 8))),
    h('td', null,
      c.typeKey === 'coypub'
        ? h('button', { class: 'icon-btn', type: 'button', disabled: !builderReady(), title: builderReady() ? fmt(t().tools.openRevision, { r: v.revision }) : t().errors.no_checkout, 'aria-label': fmt(t().tools.openRevision, { r: v.revision }), onclick: () => openInBuilder(c, v) }, icon('cube', 15))
        : null,
      h('button', { class: 'icon-btn', type: 'button', title: `${t().common.reveal} (${fmtBytes(v.bytes)})`, 'aria-label': `${t().common.reveal}: ${v.revision}`, onclick: () => api.containerReveal(path, c.id, v.id).catch(err) }, icon('folder', 15))));

  const renderPanel = () => {
    const keepOpen = panel.querySelector<HTMLDetailsElement>('details.history')?.open ?? false;
    clear(panel);
    const s = transmittal();
    if (s && project) {
      panel.append(...transmittalPanel(project, s, act, (id) => `#/${link(path, id)}`));
      return;
    }
    const c = container();
    if (!c || !project) {
      panel.append(h('div', { class: 'empty big' }, h('p', null, project?.containers.length === 0 ? d.none : d.nothing)));
      return;
    }
    const p = project;
    const stuck = c.locked || c.conflict.length > 0;
    const newest = c.versions.filter((v) => !v.setAside).at(-1);
    const used = usedIn(p, c.id);
    const actions: (HTMLElement | null)[] = [
      BUILDER_TYPES.includes(c.typeKey)
        ? h('button', { class: 'btn', type: 'button', disabled: !builderReady(), title: builderReady() ? null : t().errors.no_checkout, onclick: () => openInBuilder(c) }, icon('cube', 16), fmt(t().tools.openWith, { name: 'COYPU Builder' }))
        : null,
      h('button', { class: 'btn', type: 'button', disabled: stuck, onclick: () => act(() => recordVersion(p, c, working?.id === c.id ? working.file : null)) }, icon('plus', 16), d.actions.record),
      h('button', { class: 'btn', type: 'button', disabled: stuck, onclick: () => act(() => moveOn(p, c, 'shared')) }, icon('upload', 16), d.actions.share),
      h('button', { class: 'btn', type: 'button', disabled: stuck || !latest(c, 'shared'), onclick: () => act(() => moveOn(p, c, 'published')) }, icon('check', 16), d.actions.publish),
      h('button', { class: 'btn ghost', type: 'button', disabled: stuck, onclick: () => act(() => editDetails(p, c)) }, icon('edit', 16), d.actions.edit),
      // Others may refer to the name of a shared file, so it stays; two files with one name are the exception
      c.versions.every((v) => v.stage === 'wip') || p.issues.some((i) => i.code === 'duplicateName' && i.container === c.id)
        ? h('button', { class: 'btn ghost', type: 'button', disabled: stuck, onclick: () => act(() => renameContainer(p, c)) }, icon('edit', 16), d.actions.rename)
        : null,
      h('button', { class: 'btn ghost', type: 'button', onclick: () => api.containerReveal(path, c.id, null).catch(err) }, icon('folder', 16), t().common.reveal),
    ];
    const archived = c.versions.filter((v) => v.state === 'archived' && !v.setAside).length;
    const col = d.col;
    panel.append(
      h('header', { class: 'preview-head' },
        h('div', null, h('span', { class: 'eyebrow' }, typeLabel(c.typeKey)), h('h2', { class: 'mono' }, c.name), h('p', { class: 'container-title' }, c.title, ' ', flag(c)))),
      h('div', { class: 'preview-body' },
        c.conflict.length ? conflictBox(c) : null,
        h('div', { class: 'stages' }, ...STAGES.map((s) => stageBox(c, s)),
          h('div', { class: `stage stage-archived${archived ? '' : ' none'}` }, h('span', { class: 'stage-name' }, d.state.archived), h('strong', { class: 'mono' }, archived || '–'),
            h('small', null, archived ? plural(d.replaced, archived) : d.noRevision), h('small', { class: 'muted' }, d.stateHelp.archived))),
        h('div', { class: 'actions' }, ...actions),
        h('section', null, h('h3', null, d.working.title), workingLine(c)),
        h('dl', { class: 'facts' },
          h('dt', null, d.author), h('dd', null, c.author),
          c.description ? [h('dt', null, d.form.description), h('dd', { class: 'pre' }, c.description)] : null,
          h('dt', null, d.original), h('dd', null, c.originalName),
          h('dt', null, d.madeFrom), h('dd', null, newest?.sources.length ? h('ul', { class: 'plain' }, ...newest.sources.map(sourceLine)) : h('span', { class: 'muted' }, d.noSources)),
          used.length ? [h('dt', null, d.usedIn), h('dd', null, h('ul', { class: 'plain' }, ...used.map((u) => h('li', null, h('a', { class: 'mono', href: `#/${link(path, u.id)}` }, u.name), ' ', u.title))))] : null),
        h('section', null, h('h3', null, d.versions),
          h('div', { class: 'table-wrap' }, h('table', { class: 'data versions-table' },
            h('thead', null, h('tr', null, ...[col.revision, col.state, col.suitability, col.date, col.by, col.person, col.note, col.sha, ''].map((x) => h('th', { scope: 'col' }, x)))),
            h('tbody', null, ...[...c.versions].reverse().map((v) => versionRow(c, v)))))),
        h('details', { class: 'history', open: keepOpen }, h('summary', null, `${d.history} (${c.history.length})`),
          h('ol', { class: 'events' }, ...c.history.map((e) => h('li', null,
            h('span', { class: 'event-text' }, eventText(e)),
            h('small', { class: 'muted' }, `${e.author}, ${fmtDate(e.time, true)}`, ', ', h('span', { class: 'mono', title: e.id }, e.id.slice(0, 8))),
            !['describe', 'rename'].includes(e.kind) && e.note ? h('span', null, e.note) : null,
            e.accepted.length ? h('small', { class: 'meta warn' }, fmt(d.event.accepted, { w: e.accepted.map((a) => findingText(a, '…')).join(' ') })) : null))))));
  };

  const conflictBox = (c: Container) => h('section', { class: 'conflict-box' },
    h('h3', null, icon('warn', 18), d.conflictBox.title),
    h('p', null, d.conflictBox.help),
    h('ul', { class: 'plain' }, ...c.conflict.map((e) => h('li', { class: 'end' },
      h('div', null, h('strong', null, eventText(e)), h('br'), h('small', { class: 'muted' }, `${e.author}, ${fmtDate(e.time, true)}`), e.note && !['describe', 'rename'].includes(e.kind) ? h('div', null, e.note) : null),
      h('button', { class: 'btn small', type: 'button', disabled: c.locked, onclick: () => act(async () => {
        if (!store.info.settings.authorName && !(await askName())) return null;
        const p = await api.containerResolve(path, c.id, c.heads, e.id);
        toast(d.conflictBox.done, 'ok');
        return p;
      }) }, d.conflictBox.choose)))));

  const render = () => {
    renderHead();
    renderIssues();
    renderList();
    renderSent();
    renderPanel();
  };

  function select(id: string) {
    selected = id;
    // The address follows, so the back button and a language change return here
    history.replaceState(null, '', `#/${link(path, id)}`);
    renderList();
    renderSent();
    renderPanel();
    loadWorking();
  }

  async function loadWorking() {
    const id = selected;
    if (!id || !container()) return;
    try {
      const file = await api.containerWorking(path, id);
      if (disposed || id !== selected) return;
      working = { id, file };
      renderPanel();
    } catch (e) {
      if (!disposed) err(e);
    }
  }

  async function load() {
    if (loading) return;
    loading = true;
    try {
      const p = await api.projectLoad(path);
      if (disposed) return;
      project = p;
      render();
      loadWorking();
    } catch (e) {
      if (disposed) return;
      clear(panel);
      panel.append(h('p', { class: 'verdict mismatch' }, icon('warn', 16), h('span', null, errorText(e))));
    } finally {
      loading = false;
    }
  }

  /** Run a change; whatever comes back is the new state. Another person's change is shown at once. */
  async function act(change: () => Promise<ProjectView | null>) {
    try {
      const p = await change();
      if (disposed) return;
      if (p) {
        project = p;
        render();
        loadWorking();
      } else {
        load();
      }
    } catch (e) {
      err(e);
      if (isAppError(e)) load();
    }
  }

  async function add(): Promise<ProjectView | null> {
    const r = await addFile(project!);
    if (r?.id) {
      selected = r.id;
      history.replaceState(null, '', `#/${link(path, r.id)}`);
    }
    return r?.project ?? null;
  }

  async function handOver(): Promise<ProjectView | null> {
    const r = await createTransmittal(project!);
    if (r?.id) {
      selected = r.id;
      history.replaceState(null, '', `#/${link(path, r.id)}`);
    }
    return r?.project ?? null;
  }

  async function verify() {
    try {
      const r = await api.projectVerify(path);
      if (!r.problems.length) {
        toast(plural(d.verified, r.files), 'ok');
        return;
      }
      await modal({
        title: d.verifyTitle,
        body: [h('p', null, d.verifyHelp), h('ul', null, ...r.problems.map((x) => h('li', null, h('code', null, `${x.name} ${x.revision}`), ' – ', d.problem[x.code])))],
        buttons: [{ value: 'ok', label: t().common.close, kind: 'primary' }],
      });
    } catch (e) {
      err(e);
    }
  }

  /** The working file, or a recorded version for reading only */
  async function openInBuilder(c: Container, v: Version | null = null) {
    try {
      await api.containerOpenInBuilder(path, c.id, v?.id ?? null);
      toast(fmt(v ? t().tools.launchedReading : t().tools.launched, { name: 'COYPU Builder' }), 'ok');
    } catch (e) {
      err(e);
    }
  }

  // Coming back from another program, or from a colleague's change on the shared drive
  const onFocus = () => { if (!document.querySelector('dialog[open]')) load(); };
  window.addEventListener('focus', onFocus);

  const el = h('div', { class: 'view project' }, head, issues,
    h('div', { class: 'files-grid' },
      h('section', { class: 'files-side' }, h('h2', { class: 'section-title' }, d.containers), list,
        h('h2', { class: 'section-title' }, d.transmittal.title), sentHead, sent),
      panel));
  renderHead();
  panel.append(h('p', { class: 'empty' }, t().common.loading));
  load();
  return {
    el,
    update() {
      if (builderReady() !== builderWas) {
        builderWas = builderReady();
        renderPanel();
      }
    },
    destroy() {
      disposed = true;
      window.removeEventListener('focus', onFocus);
    },
  };
}
