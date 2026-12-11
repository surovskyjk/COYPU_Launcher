// The smaller tabs of an open project: its folders, the change log with the integrity check, and the
// conventions it was created with.
import { save } from '@tauri-apps/plugin-dialog';
import { cde, STATES, type Integrity, type Preset } from '../../cde/api';
import { clear, h, icon, toast } from '../../dom';
import { fmt, t } from '../../i18n';
import { errorText } from '../../state';
import { attempt, field, formDialog, input, stateBadge, textarea, txt, when, type Workspace } from './common';
import { navigate } from '../view';

// ------------------------------------------------------------------ folders

export function foldersTab(ws: Workspace): HTMLElement {
  const d = t().cde;
  const list = h('ul', { class: 'folder-list' }, h('li', { class: 'empty' }, t().common.loading));
  const draw = async () => {
    try {
      const folders = await cde.folders(ws.handle);
      clear(list);
      for (const f of folders) {
        list.append(h('li', { class: `folder${f.exists ? '' : ' missing'}` },
          icon('folder', 18),
          h('div', { class: 'folder-main' },
            h('code', { class: 'path' }, f.path),
            h('small', { class: 'muted' }, f.exists ? fmt(d.filesCount, { n: f.files }) : d.folderMissing)),
          f.state ? stateBadge(f.state) : null,
          h('div', { class: 'folder-actions' },
            h('button', { class: 'icon-btn', type: 'button', disabled: !f.exists, title: t().common.openFolder, 'aria-label': `${t().common.openFolder}: ${f.path}`,
              onclick: () => attempt(() => cde.openFolder(ws.handle, f.path)) }, icon('external', 15)))));
      }
    } catch (e) {
      clear(list);
      list.append(h('li', { class: 'banner' }, icon('warn', 16), h('span', null, errorText(e))));
    }
  };
  draw();
  return h('div', null,
    h('p', { class: 'muted' }, d.foldersLead),
    h('div', { class: 'toolbar' },
      h('button', { class: 'btn small primary', type: 'button', onclick: async () => {
        try {
          const made = await cde.createFolders(ws.handle);
          toast(fmt(d.foldersCreated, { n: made.length }), 'ok');
          draw();
        } catch (e) {
          toast(errorText(e), 'error');
        }
      } }, icon('folder', 14), d.createMissing),
      h('button', { class: 'btn small', type: 'button', onclick: () => attempt(() => cde.openFolder(ws.handle)) }, icon('external', 14), d.openFolder)),
    list);
}

// ------------------------------------------------------------------ change log and integrity

function integrityBanner(r: Integrity): HTMLElement {
  const d = t().cde;
  const ok = r.log.intact && !r.problems.length;
  return h('div', { class: `integrity ${ok ? 'ok' : 'bad'}`, role: 'status' },
    h('p', null, icon(ok ? 'shield' : 'warn', 18),
      h('span', null, r.log.intact ? fmt(d.logIntact, { n: r.log.entries }) : fmt(d.logBroken, { n: r.log.brokenAt ?? 0 }))),
    h('p', null, icon(r.problems.length ? 'warn' : 'check', 18),
      h('span', null, r.problems.length ? fmt(d.fileProblems, { n: r.problems.length }) : fmt(d.filesOk, { n: r.files }))),
    r.problems.length ? h('ul', { class: 'report-list' }, ...r.problems.map((p) =>
      h('li', null, h('code', null, p.file), ` — ${p.deliverable}: `, (d.problem as Record<string, string>)[p.problem] ?? p.problem))) : null);
}

export function logTab(ws: Workspace, extra: string[]): HTMLElement {
  const d = t().cde;
  const result = h('div');
  const table = h('div', null, h('p', { class: 'empty' }, t().common.loading));
  const runCheck = async () => {
    clear(result);
    result.append(h('p', { class: 'muted' }, t().common.loading));
    try {
      const r = await cde.verify(ws.handle);
      clear(result);
      result.append(integrityBanner(r));
    } catch (e) {
      clear(result);
      result.append(h('p', { class: 'banner' }, icon('warn', 16), h('span', null, errorText(e))));
    }
  };
  if (extra[0] === 'verify') runCheck();
  // Issues are logged by GUID; show their titles where the issue still exists
  const names = new Map(ws.data.issues.map((i) => [i.guid, i.title] as const));
  cde.log(ws.handle, 1000).then((entries) => {
    clear(table);
    if (!entries.length) {
      table.append(h('p', { class: 'empty' }, d.logEmpty));
      return;
    }
    table.append(h('div', { class: 'table-wrap log-table' }, h('table', { class: 'data' },
      h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, d.colWhen), h('th', null, d.colWho), h('th', null, d.colAction), h('th', null, d.colTarget), h('th', null, d.colDetail))),
      h('tbody', null, ...entries.map((e) => h('tr', null,
        h('td', { class: 'num' }, String(e.seq)),
        h('td', { class: 'nowrap' }, when(e.at)),
        h('td', { class: 'nowrap' }, e.by),
        h('td', null, (d.actions as Record<string, string>)[e.action] ?? e.action),
        h('td', null, names.get(e.target) ? h('span', { title: e.target }, names.get(e.target)!) : h('code', null, e.target)),
        h('td', null, h('small', { title: `SHA-256 ${e.hash}` }, e.detail))))))));
  }).catch((e) => {
    clear(table);
    table.append(h('p', { class: 'banner' }, icon('warn', 16), h('span', null, errorText(e))));
  });
  return h('div', null,
    h('p', { class: 'muted' }, d.logLead),
    h('div', { class: 'toolbar' }, h('button', { class: 'btn small primary', type: 'button', onclick: runCheck }, icon('shield', 14), d.verify)),
    result,
    table);
}

// ------------------------------------------------------------------ conventions

/** Edit a preset as JSON; `onSave` is given the parsed value and may throw to keep the dialog open. */
export function presetJsonDialog(p: Preset, title: string, onSave: (next: Preset) => Promise<void>, extraBody: Node[] = []): Promise<boolean> {
  const d = t().cde;
  const box = textarea(JSON.stringify(p, null, 2), 22, { class: 'mono json-edit', spellcheck: 'false', 'aria-label': d.jsonTitle });
  return formDialog({
    title,
    wide: true,
    body: [...extraBody, h('p', { class: 'muted' }, d.jsonHelp), box],
    submit: d.save,
    onSubmit: async () => {
      let next: Preset;
      try {
        next = JSON.parse(box.value) as Preset;
      } catch (e) {
        throw { code: 'parse', detail: String((e as Error).message ?? e) };
      }
      await onSave(next);
    },
  });
}

export function conventionsTab(ws: Workspace): HTMLElement {
  const d = t().cde;
  const project = ws.data.project;
  const p = project.preset;
  const n = p.naming;

  const namingTable = h('table', { class: 'data' },
    h('thead', null, h('tr', null, h('th', null, d.field), h('th', null, d.kind), h('th', null, d.allowed))),
    h('tbody', null, ...n.fields.map((f) => h('tr', null,
      h('td', null, h('strong', null, txt(f.label)), ' ', h('code', null, f.key), f.optional ? h('small', { class: 'muted' }, ` (${d.optional})`) : null),
      h('td', null, d.kinds[f.kind ?? 'free']),
      h('td', null, (f.kind ?? 'free') === 'list'
        ? h('span', { class: 'codes' }, ...(f.values ?? []).map((c) => h('span', { class: 'chip small', title: txt(c.label) }, c.code)))
        : f.kind === 'pattern' ? h('code', null, f.pattern ?? '') : fmt(d.lengthRange, { a: f.minLen ?? 1, b: f.maxLen ?? 12 }))))));

  const suitTable = h('table', { class: 'data' },
    h('tbody', null, ...STATES.filter((s) => s !== 'archived').map((s) => h('tr', null,
      h('th', { scope: 'row' }, stateBadge(s)),
      h('td', null, ...p.suitability.filter((c) => c.state === s).map((c) => h('div', null, h('code', null, c.code), ' ', txt(c.label))))))));

  async function editJson() {
    const name = input(project.name, { maxlength: 120 });
    const desc = textarea(project.description, 2, { maxlength: 2000 });
    const ok = await presetJsonDialog(p, d.editJson, async (next) => {
      await cde.update(ws.handle, { name: name.value, description: desc.value, preset: next });
    }, [field(d.name, name), field(d.description, desc)]);
    if (ok) {
      toast(t().settings.saved, 'ok', 1500);
      await ws.refresh();
    }
  }

  async function saveAsPreset() {
    const id = input(`${project.code.toLowerCase()}-conventions`, { maxlength: 48 });
    const name = input(`${project.code} ${project.name}`, { maxlength: 200 });
    const ok = await formDialog({
      title: d.saveAsPreset,
      body: [field(d.presetId, id, d.presetIdHelp), field(d.presetName, name)],
      submit: d.save,
      onSubmit: async () => {
        await cde.presetSave({ ...p, id: id.value.trim(), name: name.value.trim() });
      },
    });
    if (ok) {
      toast(d.presetSaved, 'ok');
      navigate('projects/presets');
    }
  }

  async function exportPreset() {
    const path = await save({ defaultPath: `${p.id}.json`, filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (path) await attempt(() => cde.presetWrite(p, path), d.presetExported);
  }

  const list = (title: string, values: string[] | undefined) =>
    values?.length ? [h('dt', null, title), h('dd', null, ...values.map((v) => h('span', { class: 'chip small' }, v)))] : null;

  return h('div', { class: 'conventions' },
    h('p', { class: 'muted' }, d.conventionsLead, ' ', fmt(d.createdOn, { d: when(project.createdAt), a: project.createdBy })),
    txt(p.basis) ? h('p', { class: 'ref-intro' }, icon('info', 16), h('span', null, h('strong', null, `${d.presetBasis}: `), txt(p.basis))) : null,
    h('div', { class: 'toolbar' },
      h('button', { class: 'btn small', type: 'button', onclick: editJson }, icon('code', 14), d.editJson),
      h('button', { class: 'btn small', type: 'button', onclick: saveAsPreset }, icon('files', 14), d.saveAsPreset),
      h('button', { class: 'btn small', type: 'button', onclick: exportPreset }, icon('download', 14), d.exportPreset)),
    h('section', { class: 'card' },
      h('h2', null, d.namingTitle),
      h('p', null, d.delimiter, ': ', h('code', null, n.delimiter), ' · ', d.example, ': ', h('code', null, n.fields.map((f) => f.key.toUpperCase()).join(n.delimiter))),
      h('div', { class: 'table-wrap' }, namingTable)),
    h('div', { class: 'conv-grid' },
      h('section', { class: 'card' }, h('h2', null, d.suitabilityTitle), suitTable),
      h('section', { class: 'card' },
        h('h2', null, d.revisionsTitle),
        h('dl', { class: 'facts' },
          h('dt', null, d.states.wip), h('dd', null, h('code', null, p.revisions.wip)),
          h('dt', null, d.states.shared), h('dd', null, h('code', null, p.revisions.shared)),
          h('dt', null, d.states.published), h('dd', null, h('code', null, p.revisions.published))),
        h('h2', null, d.foldersTitle),
        h('dl', { class: 'facts' }, ...STATES.flatMap((s) => [h('dt', null, d.states[s]), h('dd', null, h('code', null, p.stateFolders[s]))])))),
    h('section', { class: 'card' },
      h('h2', null, d.bcfTitle),
      h('dl', { class: 'facts' },
        list(d.type, p.bcf.topicTypes),
        list(d.status, p.bcf.topicStatuses),
        list(d.priority, p.bcf.priorities),
        list(d.labels, p.bcf.labels),
        list(d.stage, p.bcf.stages))),
  );
}

