// Projects: a small common data environment (CDE). The list of projects and presets, and the open
// project with its delivery plan, issues (BCF), folders, change log and conventions.
import { open, save } from '@tauri-apps/plugin-dialog';
import { cde, type Preset, type PresetEntry, type ProjectEntry } from '../cde/api';
import { clear, h, icon, toast } from '../dom';
import { fmt, lang, t } from '../i18n';
import { errorText, saveSettings, store } from '../state';
import { mascot } from '../content/art';
import { attempt, checkbox, field, formDialog, input, select, tabs, textarea, txt, when, type Workspace } from './cde/common';
import { planTab } from './cde/plan';
import { issuesTab } from './cde/issues';
import { conventionsTab, foldersTab, logTab, presetJsonDialog } from './cde/other';
import { navigate, type View } from './view';

type ProjectTab = 'plan' | 'issues' | 'folders' | 'log' | 'conventions';
const PROJECT_TABS: ProjectTab[] = ['plan', 'issues', 'folders', 'log', 'conventions'];

export function projectsView(params: string[]): View {
  if (params[0] === 'p' && params[1]) {
    const tab = (PROJECT_TABS as string[]).includes(params[2] ?? '') ? (params[2] as ProjectTab) : 'plan';
    return workspaceView(params[1], tab, params.slice(3));
  }
  return listView(params[0] === 'presets' ? 'presets' : 'projects');
}

// ------------------------------------------------------------------ author name

function authorCard(onSaved: () => void): HTMLElement {
  const d = t().cde;
  const name = store.info.settings.cdeAuthor;
  const box = input(name, { maxlength: 120, autocomplete: 'name', placeholder: d.authorPlaceholder });
  const saveName = () => saveSettings({ cdeAuthor: box.value.trim() }).then(() => {
    toast(t().settings.saved, 'ok', 1200);
    onSaved();
  }).catch((e) => toast(errorText(e), 'error'));
  if (name) {
    return h('p', { class: 'signed-as' }, icon('lock', 14), fmt(d.signedAs, { n: name }), ' ',
      h('button', { class: 'link', type: 'button', onclick: async () => {
        await formDialog({ title: d.author, body: [field(d.author, box, d.authorHelp)], submit: d.authorSave, onSubmit: async () => {
          await saveSettings({ cdeAuthor: box.value.trim() });
          onSaved();
        } });
      } }, t().common.change));
  }
  return h('section', { class: 'card author-card' },
    h('h2', null, icon('info', 18), d.author),
    h('p', { class: 'muted' }, d.authorMissing),
    h('div', { class: 'inline-form' }, box, h('button', { class: 'btn primary', type: 'button', onclick: saveName }, d.authorSave)),
    h('small', { class: 'hint' }, d.authorHelp));
}

// ------------------------------------------------------------------ project list and presets

function listView(tab: 'projects' | 'presets'): View {
  const d = t().cde;
  const body = h('div', { class: 'cde-list' }, h('p', { class: 'empty' }, t().common.loading));
  const authorSlot = h('div');
  let presets: PresetEntry[] = [];

  const el = h('div', { class: 'view cde' },
    h('header', { class: 'view-head' },
      h('div', null, h('h1', null, d.title), h('p', { class: 'lead' }, d.lead)),
      h('div', { class: 'head-actions row' },
        h('button', { class: 'btn', type: 'button', onclick: openExisting }, icon('folder', 16), d.openProject),
        h('button', { class: 'btn primary', type: 'button', onclick: () => newProject(presets) }, icon('check', 16), d.newProject))),
    authorSlot,
    tabs<'projects' | 'presets'>([['projects', d.tabProjects], ['presets', d.tabPresets]], tab, (id) => (id === 'projects' ? '#/projects' : '#/projects/presets')),
    body);

  const drawAuthor = () => {
    clear(authorSlot);
    authorSlot.append(authorCard(drawAuthor));
  };
  drawAuthor();

  async function openExisting() {
    const dir = await open({ directory: true, multiple: false, title: d.openProject });
    if (typeof dir !== 'string') return;
    try {
      const data = await cde.open(dir);
      navigate(`projects/p/${encodeURIComponent(data.handle)}/plan`);
    } catch (e) {
      toast(errorText(e), 'error', 7000);
    }
  }

  function projectRow(p: ProjectEntry): HTMLElement {
    const go = () => navigate(`projects/p/${encodeURIComponent(p.id)}/plan`);
    return h('li', { class: `project-row${p.available ? '' : ' missing'}` },
      h('span', { class: 'project-code' }, p.code),
      h('span', { class: 'project-main' },
        p.available ? h('a', { href: `#/projects/p/${encodeURIComponent(p.id)}/plan` }, p.name) : h('strong', null, p.name),
        h('code', { class: 'path' }, p.path),
        h('small', { class: 'muted' }, p.available ? fmt(d.lastOpened, { d: when(p.openedAt) }) : d.missing)),
      h('span', { class: 'project-actions' },
        p.available ? h('button', { class: 'btn small', type: 'button', onclick: go }, t().common.open) : null,
        h('button', { class: 'icon-btn danger', type: 'button', title: d.forget, 'aria-label': d.forget, onclick: async () => {
          const ok = await formDialog({ title: d.forget, body: [h('p', null, fmt(d.forgetConfirm, { n: p.name }))], submit: d.forget, danger: true, onSubmit: async () => {
            await cde.forget(p.id);
          } });
          if (ok) draw();
        } }, icon('x', 16))));
  }

  function presetCard(e: PresetEntry): HTMLElement {
    const p = e.preset;
    return h('li', { class: 'preset-card' },
      h('div', { class: 'preset-head' },
        h('strong', null, txt(p.name)),
        h('code', null, p.id),
        e.builtin ? h('span', { class: 'pill small' }, d.builtin) : null),
      txt(p.description) ? h('p', null, txt(p.description)) : null,
      txt(p.basis) ? h('p', { class: 'muted small-text' }, h('strong', null, `${d.presetBasis}: `), txt(p.basis)) : null,
      h('p', { class: 'preset-facts' },
        h('code', null, p.naming.fields.map((f) => f.key).join(p.naming.delimiter)), ' · ',
        fmt(d.fieldsCount, { n: p.naming.fields.length }), ' · ',
        fmt(d.deliverablesCount, { n: (p.deliverables ?? []).length })),
      h('div', { class: 'preset-actions' },
        h('button', { class: 'link', type: 'button', onclick: () => exportPreset(p) }, icon('download', 14), d.exportPreset),
        h('button', { class: 'link', type: 'button', onclick: () => duplicatePreset(p) }, icon('files', 14), d.saveAsPreset),
        e.builtin ? null : h('button', { class: 'link', type: 'button', onclick: async () => {
          const r = await presetJsonDialog(p, d.editJson, async (next) => {
            presets = await cde.presetSave(next);
          });
          if (r) draw();
        } }, icon('code', 14), d.editJson),
        e.builtin ? null : h('button', { class: 'link danger', type: 'button', onclick: async () => {
          const ok = await formDialog({ title: d.deletePreset, body: [h('p', null, fmt(d.deletePresetConfirm, { n: txt(p.name) }))], submit: d.deletePreset, danger: true, onSubmit: async () => {
            presets = await cde.presetDelete(p.id);
          } });
          if (ok) draw();
        } }, icon('trash', 14), d.deletePreset)));
  }

  async function exportPreset(p: Preset) {
    const path = await save({ defaultPath: `${p.id}.json`, filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (path) await attempt(() => cde.presetWrite(p, path), d.presetExported);
  }

  async function duplicatePreset(p: Preset, folders: string[] | null = null) {
    const id = input(`${p.id}-copy`, { maxlength: 48, pattern: '[A-Za-z0-9_-]+' });
    const name = input(`${txt(p.name)}`, { maxlength: 200 });
    const ok = await formDialog({
      title: d.saveAsPreset,
      body: [field(d.presetId, id, d.presetIdHelp), field(d.presetName, name), folders ? h('p', { class: 'muted' }, fmt(d.foldersCaptured, { n: folders.length })) : null],
      submit: t().cde.save,
      onSubmit: async () => {
        presets = await cde.presetSave({ ...p, id: id.value.trim(), name: name.value.trim(), folders: folders ?? p.folders ?? [] });
      },
    });
    if (ok) {
      toast(d.presetSaved, 'ok');
      navigate('projects/presets');
      draw();
    }
  }

  async function importPreset() {
    const path = await open({ multiple: false, filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (typeof path !== 'string') return;
    try {
      const p = await cde.presetRead(path);
      const builtin = presets.some((x) => x.builtin && x.preset.id === p.id);
      if (builtin) {
        await duplicatePreset(p);
        return;
      }
      presets = await cde.presetSave(p);
      toast(d.presetSaved, 'ok');
      draw();
    } catch (e) {
      toast(errorText(e), 'error', 8000);
    }
  }

  async function fromFolder() {
    const base = select(presets[0]?.preset.id ?? '', presets.map((e) => [e.preset.id, txt(e.preset.name)]));
    let picked: string[] | null = null;
    const ok = await formDialog({
      title: d.newFromFolder,
      body: [h('p', { class: 'muted' }, d.newFromFolderHelp), field(d.basePreset, base)],
      submit: d.chooseFolder,
      onSubmit: async () => {
        const dir = await open({ directory: true, multiple: false });
        if (typeof dir !== 'string') return false;
        picked = await cde.captureFolders(dir);
      },
    });
    const src = presets.find((e) => e.preset.id === base.value)?.preset;
    if (ok && picked && src) await duplicatePreset(src, picked);
  }

  async function draw() {
    try {
      const [projects, ps] = await Promise.all([cde.projects(), cde.presets()]);
      presets = ps;
      clear(body);
      if (tab === 'projects') {
        if (!projects.length) {
          body.append(h('div', { class: 'empty big cde-empty' },
            mascot('builder', 190, ''),
            h('h2', null, d.noProjects),
            h('p', null, d.noProjectsHelp)));
        } else {
          body.append(h('ul', { class: 'project-list' }, ...projects.map(projectRow)));
        }
      } else {
        body.append(
          h('p', { class: 'ref-intro' }, icon('info', 16), h('span', null, d.disclaimer)),
          h('p', { class: 'muted' }, d.presetsLead),
          h('div', { class: 'toolbar' },
            h('button', { class: 'btn small', type: 'button', onclick: importPreset }, icon('upload', 14), d.importPreset),
            h('button', { class: 'btn small', type: 'button', onclick: fromFolder }, icon('folder', 14), d.newFromFolder)),
          h('ul', { class: 'preset-list' }, ...presets.map(presetCard)));
      }
    } catch (e) {
      clear(body);
      body.append(h('p', { class: 'banner' }, icon('warn', 16), h('span', null, errorText(e))));
    }
  }
  draw();
  return { el };
}

async function newProject(presets: PresetEntry[]) {
  const d = t().cde;
  if (!presets.length) presets = await cde.presets();
  let folder = '';
  const folderCode = h('code', { class: 'path' }, d.noFolder);
  const pick = h('button', { class: 'btn small', type: 'button', onclick: async () => {
    const dir = await open({ directory: true, multiple: false, title: d.folder });
    if (typeof dir === 'string') {
      folder = dir;
      folderCode.textContent = dir;
      if (!name.value) name.value = dir.split(/[\\/]/).filter(Boolean).pop() ?? '';
    }
  } }, icon('folder', 14), d.chooseFolder);
  const code = input('', { maxlength: 16, required: true, autocomplete: 'off' });
  const name = input('', { maxlength: 120, required: true });
  const desc = textarea('', 2, { maxlength: 2000 });
  const preset = select(presets[0]?.preset.id ?? '', presets.map((e) => [e.preset.id, txt(e.preset.name)]), { id: 'np-preset' });
  const basis = h('small', { class: 'field-hint' });
  const showBasis = () => {
    const p = presets.find((e) => e.preset.id === preset.value)?.preset;
    basis.textContent = p ? `${txt(p.description)} ${txt(p.basis)}`.trim() : '';
  };
  preset.addEventListener('change', showBasis);
  showBasis();
  const folders = checkbox(d.createFolders, true);
  const plan = checkbox(d.addDeliverables, true);
  const author = store.info.settings.cdeAuthor ? null : input('', { maxlength: 120, autocomplete: 'name' });

  await formDialog({
    title: d.newTitle,
    wide: true,
    body: [
      author ? field(d.author, author, d.authorHelp) : null,
      h('div', { class: 'field' }, h('span', { class: 'label' }, d.folder), h('div', { class: 'path-row' }, folderCode, pick), h('small', { class: 'field-hint' }, d.folderHelp)),
      h('div', { class: 'form-grid' }, field(d.code, code, d.codeHelp), field(d.name, name)),
      field(d.description, desc),
      h('div', { class: 'field' }, h('label', { for: 'np-preset' }, d.preset), preset, basis),
      folders.el,
      plan.el,
    ],
    submit: d.create,
    onSubmit: async () => {
      if (author) {
        if (!author.value.trim()) throw { code: 'no_author', detail: '' };
        await saveSettings({ cdeAuthor: author.value.trim() });
      }
      if (!folder) throw { code: 'not_a_folder', detail: d.folder };
      const data = await cde.create({
        path: folder,
        code: code.value.trim(),
        name: name.value.trim(),
        description: desc.value,
        presetId: preset.value,
        createFolders: folders.input.checked,
        addDeliverables: plan.input.checked,
        lang: lang(),
      });
      navigate(`projects/p/${encodeURIComponent(data.handle)}/plan`);
    },
  });
}

// ------------------------------------------------------------------ an open project

function workspaceView(handle: string, tab: ProjectTab, extra: string[]): View {
  const d = t().cde;
  const content = h('div', { class: 'cde-tab' }, h('p', { class: 'empty' }, t().common.loading));
  const head = h('div');
  const el = h('div', { class: 'view cde workspace' },
    h('a', { class: 'back', href: '#/projects' }, '← ', d.back),
    head, content);

  const ws: Workspace = {
    handle,
    data: null as unknown as Workspace['data'],
    urls: new Set(),
    async refresh() {
      ws.data = await cde.load(handle);
      ws.redraw();
    },
    redraw() {
      drawHead();
      clear(content);
      const make = { plan: planTab, issues: issuesTab, folders: foldersTab, log: logTab, conventions: conventionsTab }[tab];
      content.append(make(ws, extra));
    },
  };

  function drawHead() {
    const p = ws.data.project;
    clear(head);
    head.append(
      h('header', { class: 'view-head' },
        h('div', null,
          h('span', { class: 'eyebrow' }, `${p.code} · ${txt(p.preset.name)}`),
          h('h1', null, p.name),
          h('code', { class: 'path' }, ws.data.root)),
        h('div', { class: 'head-actions row' },
          h('button', { class: 'btn', type: 'button', onclick: () => attempt(() => cde.openFolder(handle)) }, icon('folder', 16), d.openFolder),
          h('a', { class: 'btn', href: `#/projects/p/${encodeURIComponent(handle)}/log/verify` }, icon('shield', 16), d.verify))),
      tabs<ProjectTab>(
        [['plan', `${d.tabPlan} (${ws.data.deliverables.length})`], ['issues', `${d.tabIssues} (${ws.data.issues.length})`], ['folders', d.tabFolders], ['log', d.tabLog], ['conventions', d.tabConventions]],
        tab,
        (id) => `#/projects/p/${encodeURIComponent(handle)}/${id}`),
    );
  }

  ws.refresh().catch((e) => {
    clear(content);
    content.append(h('div', { class: 'card' },
      h('p', { class: 'banner' }, icon('warn', 16), h('span', null, errorText(e))),
      h('div', { class: 'toolbar' },
        h('a', { class: 'btn', href: '#/projects' }, d.back),
        h('button', { class: 'btn danger', type: 'button', onclick: async () => {
          await attempt(() => cde.forget(handle));
          navigate('projects');
        } }, d.forget))));
  });

  return {
    el,
    destroy() {
      for (const u of ws.urls) URL.revokeObjectURL(u);
      ws.urls.clear();
    },
  };
}
