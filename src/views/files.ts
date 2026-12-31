// Files: preview what the tools exchange and hand it on (to COYPU Karto, to COYPU Builder).
import { open } from '@tauri-apps/plugin-dialog';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { api, type Preview, type RecentInBuilder, type WorkspaceFile } from '../api';
import { clear, h, icon, toast } from '../dom';
import { fmt, fmtBytes, fmtDate, t } from '../i18n';
import { errorText, store, tool, toolState } from '../state';
import { renderPreview, previewTypeKey, typeLabel } from './preview';
import { navigate, type View } from './view';

const OPENABLE = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'svg', 'csv', 'txt', 'md', 'html', 'htm', 'json', 'geojson', 'xml', 'landxml', 'xlsx', 'docx', 'dxf'];
const BUILDER_TYPES = ['landxml', 'coypu', 'coypub'];
const SHORT: Record<string, string> = { landxml: 'LandXML', coypu: 'COYPU', coypuf: 'Feeder', coypub: 'Builder', 'tdu-project': 'TDU', image: 'Image', other: 'File' };

let lastPath: string | null = null;
/** A type, `all`, or `recent` for the recent projects of COYPU Builder */
let filter = 'all';
/** Said once: the list of another program stays unreadable until that program writes it again */
let recentFailed = false;

export function filesView(params: string[]): View {
  const d = t();
  const err = (e: unknown) => toast(errorText(e), 'error');
  let files: WorkspaceFile[] = [];
  let recent: RecentInBuilder[] = [];
  let scanning = false;
  let current: Preview | null = null;
  if (params[0]) lastPath = params[0];
  let builderCanLaunch = (() => { const b = tool('builder'); return b ? toolState(b).canLaunch : false; })();

  const list = h('div', { class: 'file-list', role: 'listbox', 'aria-label': d.files.workspace });
  const chips = h('div', { class: 'chips', role: 'group' });
  const panel = h('section', { class: 'preview-panel', 'aria-live': 'polite' });
  const drop = h('div', { class: 'dropzone' }, icon('upload', 16), h('span', null, d.files.drop));

  const renderList = () => {
    clear(list);
    clear(chips);
    const types = [...new Set(files.map((f) => f.typeKey))].sort();
    const chip = (k: string, label: string, n: number) =>
      chips.append(h('button', { type: 'button', class: `chip${filter === k ? ' active' : ''}`, 'aria-pressed': filter === k ? 'true' : 'false', onclick: () => { filter = k; renderList(); } }, label, h('small', null, String(n))));
    chip('all', d.files.filterAll, files.length);
    if (recent.length) chip('recent', d.files.recentInBuilder, recent.length);
    for (const k of types) chip(k, typeLabel(k), files.filter((f) => f.typeKey === k).length);
    if (filter === 'recent' && recent.length) {
      for (const r of recent) row(r.path, 'coypub', r.name, [r.container ? fmt(d.files.inProject, { n: r.container.name }) : r.folder, r.usedAt ? fmt(d.files.usedAt, { d: fmtDate(r.usedAt, true) }) : ''],
        () => (r.container ? navigate(`projects/${encodeURIComponent(r.container.project)}/${r.container.id}`) : show(r.path)));
      return;
    }
    const shown = files.filter((f) => filter === 'all' || filter === 'recent' || f.typeKey === filter);
    if (!shown.length) {
      list.append(h('p', { class: 'empty' }, scanning ? d.common.loading : d.files.empty));
      return;
    }
    for (const f of shown) row(f.path, f.typeKey, f.name, [`${f.folder}, ${fmtBytes(f.bytes)}, ${fmtDate(f.modified)}`], () => show(f.path));
  };

  const row = (path: string, typeKey: string, name: string, notes: string[], onclick: () => void) => {
    const active = path === lastPath;
    list.append(h('button', { type: 'button', role: 'option', class: `file-row${active ? ' active' : ''}`, 'aria-selected': active ? 'true' : 'false', title: path, onclick },
      h('span', { class: 'ftype' }, SHORT[typeKey] ?? typeKey.toUpperCase()),
      h('span', { class: 'fname' }, h('strong', null, name), ...notes.filter(Boolean).map((n) => h('small', null, n)))));
  };

  const renderPanel = (loading = false, error: string | null = null) => {
    clear(panel);
    if (loading) {
      panel.append(h('p', { class: 'empty' }, d.common.loading));
      return;
    }
    if (error) {
      panel.append(h('p', { class: 'verdict mismatch' }, icon('warn', 16), h('span', null, error)));
      return;
    }
    if (!current) {
      panel.append(h('div', { class: 'empty big' }, h('p', null, d.files.nothing)));
      return;
    }
    const p = current;
    const key = previewTypeKey(p);
    const ext = p.info.name.split('.').pop()?.toLowerCase() ?? '';
    const actions: HTMLElement[] = [];
    if (key === 'coypu') {
      actions.push(h('button', { class: 'btn primary', type: 'button', onclick: () => sendToKarto(p.info.path) }, icon('map', 16), d.files.sendToKarto));
    }
    const builder = tool('builder');
    if (builder && BUILDER_TYPES.includes(key)) {
      const s = toolState(builder);
      actions.push(h('button', {
        class: 'btn', type: 'button', disabled: !s.canLaunch, title: s.canLaunch ? null : d.errors.no_checkout,
        onclick: () => openInBuilder(p.info.path),
      }, icon('cube', 16), fmt(d.tools.openWith, { name: builder.name })));
      if (key === 'coypub') {
        actions.push(h('button', { class: 'btn', type: 'button', disabled: !s.canLaunch, title: s.canLaunch ? null : d.errors.no_checkout, onclick: () => openInBuilder(p.info.path, true) }, icon('cube', 16), d.tools.openReading));
      }
    }
    actions.push(h('button', { class: 'btn ghost', type: 'button', onclick: () => api.revealFile(p.info.path).catch(err) }, icon('folder', 16), d.common.reveal));
    if (OPENABLE.includes(ext)) {
      actions.push(h('button', { class: 'btn ghost', type: 'button', onclick: () => api.openFile(p.info.path).catch(err) }, icon('external', 16), d.files.openDefault));
    }
    panel.append(
      h('header', { class: 'preview-head' },
        h('div', null, h('span', { class: 'eyebrow' }, typeLabel(key)), h('h2', null, p.info.name)),
        h('div', { class: 'actions' }, ...actions)),
      renderPreview(p),
    );
  };

  async function show(path: string) {
    lastPath = path;
    renderList();
    renderPanel(true);
    try {
      current = await api.previewFile(path);
      renderPanel();
    } catch (e) {
      current = null;
      renderPanel(false, errorText(e));
    }
  }

  async function sendToKarto(path: string) {
    try {
      const dest = await api.sendToKarto(path);
      toast(fmt(d.files.sentToKarto, { p: dest }), 'ok', 6000);
      rescan();
    } catch (e) {
      err(e);
    }
  }

  async function openInBuilder(path: string, readOnly = false) {
    try {
      await api.launchTool('builder', path, readOnly);
      toast(fmt(readOnly ? d.tools.launchedReading : d.tools.launched, { name: 'COYPU Builder' }), 'ok');
    } catch (e) {
      err(e);
    }
  }

  async function pick() {
    const path = await open({
      multiple: false,
      directory: false,
      defaultPath: store.info.paths.workspace,
      filters: [
        { name: 'COYPU', extensions: ['xml', 'landxml', 'coypu', 'coypuf', 'csv', 'json', 'geojson'] },
        { name: '*', extensions: ['*'] },
      ],
    });
    if (typeof path === 'string') show(path);
  }

  async function rescan() {
    scanning = true;
    renderList();
    try {
      files = await api.scanWorkspace();
    } catch (e) {
      err(e);
    }
    scanning = false;
    renderList();
    try {
      // Afterwards: a drive that is not connected answers slowly
      recent = await api.builderRecent();
    } catch (e) {
      recent = [];
      if (!recentFailed) err(e);
      recentFailed = true;
    }
    renderList();
  }

  // Files dropped on the window are previewed
  let unlisten: (() => void) | null = null;
  let disposed = false;
  getCurrentWebview().onDragDropEvent((ev) => {
    const p = ev.payload;
    if (p.type === 'over' || p.type === 'enter') el.classList.add('dragging');
    else el.classList.remove('dragging');
    if (p.type === 'drop' && p.paths.length) show(p.paths[0]);
  }).then((fn) => {
    if (disposed) fn();
    else unlisten = fn;
  }).catch(() => undefined);

  const el = h('div', { class: 'view files' },
    h('header', { class: 'view-head' },
      h('div', null, h('h1', null, d.files.title), h('p', { class: 'lead' }, d.files.lead)),
      h('div', { class: 'head-actions' }, h('button', { class: 'btn', type: 'button', onclick: pick }, icon('files'), d.files.open))),
    h('div', { class: 'files-grid' },
      h('section', { class: 'files-side' },
        h('div', { class: 'side-head' }, h('h2', { class: 'section-title' }, d.files.workspace),
          h('button', { class: 'icon-btn', type: 'button', title: d.files.rescan, 'aria-label': d.files.rescan, onclick: rescan }, icon('refresh', 16))),
        drop,
        chips,
        list),
      panel),
  );

  renderList();
  renderPanel();
  rescan();
  if (lastPath) show(lastPath);

  return {
    el,
    update() {
      // only the Builder button depends on shared state
      const b = tool('builder');
      const can = b ? toolState(b).canLaunch : false;
      if (can !== builderCanLaunch) {
        builderCanLaunch = can;
        renderPanel();
      }
    },
    destroy() {
      disposed = true;
      unlisten?.();
    },
  };
}
