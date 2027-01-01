// Files: preview what the tools exchange and hand it on (to COYPU Karto, to COYPU Builder).
import { open } from '@tauri-apps/plugin-dialog';
import { getCurrentWebview } from '@tauri-apps/api/webview';
import { api, type Preview, type WorkspaceFile } from '../api';
import { clear, h, listEntry, listKeys, nothing, redraw, unless } from '../dom';
import { fmt, fmtBytes, fmtDate, fmtNumber, t } from '../i18n';
import { icon } from '../icons';
import { during, fail, failure, say } from '../messages';
import { errorText, store, tool, toolState } from '../state';
import { renderPreview, previewTypeKey, typeLabel } from './preview';
import type { View } from './view';

const OPENABLE = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'svg', 'csv', 'txt', 'md', 'html', 'htm', 'json', 'geojson', 'xml', 'landxml', 'xlsx', 'docx', 'dxf'];
const BUILDER_TYPES = ['landxml', 'coypu', 'coypub'];
const SHORT: Record<string, string> = { landxml: 'LandXML', coypu: 'Speed', coypuf: 'Feeder', coypub: 'Builder', 'tdu-project': 'Cadastre' };

/** A word for the narrow column: the tool that writes the file, or the ending of its name. */
function shortType(f: WorkspaceFile): string {
  if (f.typeKey === 'image') return typeLabel('image');
  return SHORT[f.typeKey] ?? (f.typeKey === 'other' ? f.name.split('.').pop()! : f.typeKey).toUpperCase();
}

let lastPath: string | null = null;
let filter = 'all';

export function filesView(params: string[]): View {
  const d = t();
  const err = (e: unknown) => fail(errorText(e));
  let files: WorkspaceFile[] = [];
  let scanning = false;
  let current: Preview | null = null;
  if (params[0]) lastPath = params[0];
  let builderCanLaunch = (() => { const b = tool('builder'); return b ? toolState(b).canLaunch : false; })();

  const list = h('div', { class: 'file-list', role: 'listbox', 'aria-label': d.files.workspace });
  const chips = h('div', { class: 'chips', role: 'group' });
  const panel = h('section', { class: 'preview-panel', 'aria-live': 'polite' });
  listKeys(list);
  const drop = h('div', { class: 'dropzone' }, icon('import', 16), h('span', null, d.files.drop));

  const side = h('div', null, chips, list);
  const drawList = () => redraw(side, renderList);
  const renderList = () => {
    clear(list);
    clear(chips);
    const types = [...new Set(files.map((f) => f.typeKey))].sort();
    for (const k of ['all', ...types]) {
      chips.append(h('button', { type: 'button', class: `chip${filter === k ? ' active' : ''}`, 'aria-pressed': filter === k ? 'true' : 'false', onclick: () => { filter = k; drawList(); } },
        k === 'all' ? d.files.filterAll : typeLabel(k), h('small', null, fmtNumber(k === 'all' ? files.length : files.filter((f) => f.typeKey === k).length))));
    }
    const shown = files.filter((f) => filter === 'all' || f.typeKey === filter);
    if (!shown.length) {
      list.append(scanning ? h('p', { class: 'wait' }, d.common.loading)
        : nothing(d.files.empty.title, d.files.empty.help, h('button', { class: 'btn', type: 'button', onclick: () => api.openFolder(store.info.paths.workspace).catch(err) }, icon('open', 16), d.common.openFolder)));
      return;
    }
    for (const f of shown) {
      list.append(h('button', {
        type: 'button',
        role: 'option',
        class: `file-row${f.path === lastPath ? ' active' : ''}`,
        'aria-selected': f.path === lastPath ? 'true' : 'false',
        onclick: () => show(f.path),
      },
        h('span', { class: 'ftype' }, shortType(f)),
        h('span', { class: 'fname' }, h('strong', null, f.name), h('small', null, `${f.folder}, ${fmtBytes(f.bytes)}, ${fmtDate(f.modified)}`))));
    }
    listEntry(list);
  };

  const renderPanel = (loading = false, error: string | null = null) => {
    clear(panel);
    if (loading) {
      panel.append(h('p', { class: 'wait' }, d.common.loading));
      return;
    }
    if (error) {
      panel.append(failure(error, h('button', { class: 'btn', type: 'button', onclick: () => show(lastPath!) }, d.common.retry)));
      return;
    }
    if (!current) {
      panel.append(nothing(d.files.nothing.title, d.files.nothing.help));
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
        class: 'btn', ...unless(s.canLaunch ? null : d.errors.no_checkout, () => openInBuilder(p.info.path)),
      }, icon('model', 16), fmt(d.tools.openWith, { name: builder.name })));
    }
    actions.push(h('button', { class: 'btn', type: 'button', onclick: () => api.revealFile(p.info.path).catch(err) }, icon('open', 16), d.common.reveal));
    if (OPENABLE.includes(ext)) {
      actions.push(h('button', { class: 'btn', type: 'button', onclick: () => api.openFile(p.info.path).catch(err) }, icon('link', 16), d.files.openDefault));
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
    drawList();
    renderPanel(true);
    try {
      const next = await during(fmt(d.files.reading, { n: path.split(/[\\/]/).pop() ?? path }), api.previewFile(path));
      if (path !== lastPath) return;
      current = next;
      renderPanel();
    } catch (e) {
      current = null;
      renderPanel(false, errorText(e));
    }
  }

  async function sendToKarto(path: string) {
    try {
      const dest = await api.sendToKarto(path);
      say(fmt(d.files.sentToKarto, { p: dest }));
      rescan();
    } catch (e) {
      err(e);
    }
  }

  async function openInBuilder(path: string) {
    try {
      await api.launchTool('builder', path);
      say(fmt(d.tools.launched, { name: 'COYPU Builder' }));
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
    drawList();
    try {
      files = await api.scanWorkspace();
    } catch (e) {
      err(e);
    }
    scanning = false;
    drawList();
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
      h('div', { class: 'head-actions' }, h('button', { class: 'btn', type: 'button', onclick: pick }, icon('file'), d.files.open))),
    h('div', { class: 'files-grid' },
      h('section', { class: 'files-side' },
        h('div', { class: 'side-head' }, h('h2', { class: 'section-title' }, d.files.workspace),
          h('button', { class: 'icon-btn', type: 'button', title: d.files.rescan, 'aria-label': d.files.rescan, onclick: rescan }, icon('refresh', 16))),
        drop,
        side),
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
