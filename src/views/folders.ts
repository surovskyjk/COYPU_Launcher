// Data & folders: where everything lives, how big it is, and the few safe clean-ups.
import { open } from '@tauri-apps/plugin-dialog';
import { api, type FolderInfo } from '../api';
import { clear, h, icon, toast } from '../dom';
import { fmt, fmtBytes, plural, t } from '../i18n';
import { errorText, saveSettings, store, tool } from '../state';
import type { View } from './view';

export function foldersView(): View {
  const d = t();
  const err = (e: unknown) => toast(errorText(e), 'error');
  const body = h('div', { class: 'folder-groups' });
  let folders: FolderInfo[] = [];

  const label = (f: FolderInfo) => {
    const ids = d.folders.ids as Record<string, string>;
    if (ids[f.id]) return ids[f.id];
    const tl = f.tool ? tool(f.tool) : null;
    if (f.id.startsWith('ws:')) return `${tl?.name ?? ''} · ${f.id.slice(3)}`;
    if (f.id.startsWith('install:')) return tl?.name ?? f.id;
    return f.id;
  };

  const row = (f: FolderInfo) => h('li', { class: `folder${f.exists ? '' : ' missing'}`, style: f.tool ? `--accent:${tool(f.tool)?.accent ?? 'var(--line)'}` : null },
    h('div', { class: 'folder-main' },
      h('strong', null, label(f)),
      h('code', { class: 'path' }, f.path),
      h('small', { class: 'muted' }, f.exists ? `${fmtBytes(f.bytes)} · ${plural(d.folders.files, f.files)}` : d.folders.missing)),
    h('div', { class: 'folder-actions' },
      h('button', { class: 'icon-btn', type: 'button', title: d.common.openFolder, 'aria-label': `${d.common.openFolder}: ${label(f)}`, disabled: !f.exists, onclick: () => api.openFolder(f.path).catch(err) }, icon('folder', 17)),
      h('button', { class: 'icon-btn', type: 'button', title: d.common.copyPath, 'aria-label': `${d.common.copyPath}: ${label(f)}`, onclick: () => navigator.clipboard.writeText(f.path).then(() => toast(d.common.copied, 'ok', 1500)).catch(err) }, icon('link', 17)),
      f.cleanable && f.exists ? h('button', { class: 'icon-btn danger', type: 'button', title: d.folders.clearDownloads, 'aria-label': d.folders.clearDownloads, onclick: clearDownloads }, icon('trash', 17)) : null));

  const group = (title: string, help: string, items: FolderInfo[], extra: (HTMLElement | null)[] = []) =>
    h('section', { class: 'folder-group' },
      h('div', { class: 'group-head' }, h('div', null, h('h2', { class: 'section-title' }, title), h('p', { class: 'muted' }, help)), h('div', { class: 'actions' }, ...extra)),
      h('ul', { class: 'folder-list' }, ...items.map(row)));

  const render = () => {
    clear(body);
    const anyInstalled = Object.values(store.info.manifest.tools).some((x) => x.versions.length > 0);
    body.append(
      group(d.folders.workspace, d.folders.workspaceHelp, folders.filter((f) => f.group === 'workspace'), [
        h('button', { class: 'btn small', type: 'button', onclick: create }, icon('folder', 14), d.folders.create),
        h('button', { class: 'btn small ghost', type: 'button', onclick: () => pick('workspaceDir') }, d.folders.changeWorkspace),
      ]),
      group(d.folders.tools, d.folders.toolsHelp, folders.filter((f) => f.group === 'launcher' || f.group === 'install'), [
        h('button', { class: 'btn small ghost', type: 'button', disabled: anyInstalled, title: anyInstalled ? d.folders.toolsLocked : null, onclick: () => pick('toolsDir') }, d.folders.changeTools),
      ]),
      group(d.folders.toolData, d.folders.toolDataHelp, folders.filter((f) => f.group === 'toolData')),
    );
  };

  async function load() {
    try {
      folders = await api.folders();
    } catch (e) {
      err(e);
    }
    render();
  }

  async function create() {
    try {
      await api.ensureWorkspace();
      toast(d.folders.created, 'ok');
      load();
    } catch (e) {
      err(e);
    }
  }

  async function clearDownloads() {
    try {
      const freed = await api.clearDownloads();
      toast(fmt(d.folders.cleared, { s: fmtBytes(freed) }), 'ok');
      load();
    } catch (e) {
      err(e);
    }
  }

  async function pick(key: 'workspaceDir' | 'toolsDir') {
    const dir = await open({ directory: true, multiple: false, defaultPath: key === 'workspaceDir' ? store.info.paths.workspace : store.info.paths.tools });
    if (typeof dir !== 'string') return;
    try {
      await saveSettings({ [key]: dir });
      load();
    } catch (e) {
      err(e);
    }
  }

  body.append(h('p', { class: 'empty' }, d.common.loading));
  load();
  return {
    el: h('div', { class: 'view folders' }, h('header', { class: 'view-head' }, h('div', null, h('h1', null, d.folders.title), h('p', { class: 'lead' }, d.folders.lead))), body),
  };
}
