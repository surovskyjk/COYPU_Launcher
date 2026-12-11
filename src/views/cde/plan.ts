// The delivery plan: the information containers a project owes, their IDs, due dates and states.
import { open, save } from '@tauri-apps/plugin-dialog';
import { cde, STATES, type Deliverable, type DeliverableInput, type State } from '../../cde/api';
import { allowedTargets, checkFields, compose, isOverdue, revisionPattern, suggestFields, suggestRevision } from '../../cde/naming';
import { clear, h, icon, toast } from '../../dom';
import { fmt, t } from '../../i18n';
import { errorText } from '../../state';
import { attempt, checkbox, day, field, formDialog, input, reportDialog, select, stateBadge, textarea, txt, when, type Workspace } from './common';

const filter = { text: '', state: '' as State | '' };

function extOf(path: string | null): string {
  const m = (path ?? '').match(/(\.[A-Za-z0-9]{1,12})$/);
  return m ? m[1].toLowerCase() : '';
}

const hasCopies = (d: Deliverable) => d.history.some((x) => x.file);

function inputOf(d: Deliverable): DeliverableInput {
  return { id: d.id, fields: { ...d.fields }, title: d.title, description: d.description, milestone: d.milestone, due: d.due, responsible: d.responsible, done: d.done, file: d.file };
}

export function planTab(ws: Workspace): HTMLElement {
  const d = t().cde;
  const p = ws.data.project.preset;
  const list = ws.data.deliverables;

  const search = h('input', { type: 'search', placeholder: d.searchPlan, 'aria-label': d.searchPlan, value: filter.text });
  const stateSel = select(filter.state, [['', d.allStates], ...STATES.map((s) => [s, d.states[s]] as [string, string])], { 'aria-label': d.colState });
  const tableSlot = h('div');
  const summary = h('div', { class: 'plan-summary' });

  const counts = STATES.map((s) => [s, list.filter((x) => x.state === s).length] as const);
  const done = list.filter((x) => x.done).length;
  const overdue = list.filter((x) => isOverdue(x.due, x.done)).length;
  summary.append(
    ...counts.map(([s, n]) => h('span', { class: 'sum' }, stateBadge(s), h('strong', null, String(n)))),
    h('span', { class: 'sum' }, icon('check', 15), fmt(d.doneCount, { d: done, n: list.length })),
  );
  if (overdue) summary.append(h('span', { class: 'sum late' }, icon('clock', 15), fmt(d.overdueCount, { n: overdue })));

  function row(x: Deliverable): HTMLElement {
    const cid = compose(p.naming, x.fields);
    const problems = checkFields(p.naming, x.fields);
    const late = isOverdue(x.due, x.done);
    const tick = h('input', { type: 'checkbox', checked: x.done, 'aria-label': `${d.done}: ${x.title}`, onchange: async (e: Event) => {
      const box = e.target as HTMLInputElement;
      const ok = await attempt(async () => {
        const saved = await cde.saveDeliverable(ws.handle, { ...inputOf(x), done: box.checked });
        Object.assign(x, saved);
      });
      if (!ok) box.checked = !box.checked;
      else ws.redraw();
    } });
    return h('tr', { class: `${x.done ? 'is-done' : ''}${late ? ' is-late' : ''}` },
      h('td', { class: 'c-done' }, tick),
      h('td', { class: 'c-id' },
        h('code', null, cid || '—'),
        problems.length ? h('small', { class: 'id-warn', title: problems.map((q) => `${q.key}: ${q.code}`).join(', ') }, icon('warn', 12), d.incomplete) : null),
      h('td', { class: 'c-title' }, h('button', { class: 'link title-link', type: 'button', onclick: () => editDialog(ws, x) }, x.title), x.file ? h('small', { class: 'muted file-ref', title: x.file }, icon('files', 12), x.file.split('/').pop() ?? x.file) : null),
      h('td', null, x.milestone),
      h('td', { class: 'c-due' }, day(x.due), late ? h('small', { class: 'late-tag' }, d.late) : null),
      h('td', null, x.responsible),
      h('td', null, stateBadge(x.state)),
      h('td', { class: 'c-rev' }, h('code', null, [x.suitability, x.revision].filter(Boolean).join(' · ') || '—')),
      h('td', { class: 'c-act' },
        h('button', { class: 'icon-btn', type: 'button', title: d.edit, 'aria-label': `${d.edit}: ${x.title}`, onclick: () => editDialog(ws, x) }, icon('edit', 15)),
        h('button', { class: 'icon-btn', type: 'button', title: d.move, 'aria-label': `${d.move}: ${x.title}`, onclick: () => moveDialog(ws, x) }, icon('arrow', 15))));
  }

  function drawTable() {
    clear(tableSlot);
    if (!list.length) {
      tableSlot.append(h('p', { class: 'empty' }, d.emptyPlan));
      return;
    }
    const q = filter.text.toLowerCase();
    const shown = list.filter((x) =>
      (!filter.state || x.state === filter.state) &&
      (!q || [compose(p.naming, x.fields), x.title, x.responsible, x.milestone].some((s) => s.toLowerCase().includes(q))));
    if (!shown.length) {
      tableSlot.append(h('p', { class: 'empty' }, d.noMatch));
      return;
    }
    tableSlot.append(h('div', { class: 'table-wrap plan-table' },
      h('table', { class: 'data' },
        h('thead', null, h('tr', null,
          h('th', { class: 'c-done' }, h('span', { class: 'sr-only' }, d.done)),
          h('th', null, d.colId), h('th', null, d.colTitle), h('th', null, d.colMilestone), h('th', null, d.colDue),
          h('th', null, d.colResponsible), h('th', null, d.colState), h('th', null, d.colRev), h('th', null, h('span', { class: 'sr-only' }, d.edit)))),
        h('tbody', null, ...shown.map(row)))));
  }

  search.addEventListener('input', () => { filter.text = search.value; drawTable(); });
  stateSel.addEventListener('change', () => { filter.state = stateSel.value as State | ''; drawTable(); });
  drawTable();

  async function importCsv() {
    const path = await open({ multiple: false, filters: [{ name: 'CSV', extensions: ['csv', 'txt'] }] });
    if (typeof path !== 'string') return;
    try {
      const r = await cde.csvImport(ws.handle, path);
      await ws.refresh();
      await reportDialog(d.importCsv.replace('…', ''), fmt(d.csvImported, { a: r.added, u: r.updated, x: r.unchanged }),
        fmt(d.csvProblems, { n: r.problems.length }),
        r.problems.map((x) => `${fmt(d.line, { n: x.line })}: ${errorText({ code: x.code, detail: x.detail })}`));
    } catch (e) {
      toast(errorText(e), 'error', 8000);
    }
  }

  async function exportCsv() {
    const path = await save({ defaultPath: `${ws.data.project.code}-delivery-plan.csv`, filters: [{ name: 'CSV', extensions: ['csv'] }] });
    if (!path) return;
    try {
      const n = await cde.csvExport(ws.handle, path);
      toast(fmt(d.csvExported, { n }), 'ok');
    } catch (e) {
      toast(errorText(e), 'error', 8000);
    }
  }

  return h('div', { class: 'plan' },
    h('div', { class: 'toolbar' },
      h('button', { class: 'btn primary small', type: 'button', onclick: () => editDialog(ws, null) }, icon('check', 14), d.newDeliverable),
      h('button', { class: 'btn small', type: 'button', onclick: importCsv }, icon('upload', 14), d.importCsv),
      h('button', { class: 'btn small', type: 'button', onclick: exportCsv }, icon('download', 14), d.exportCsv),
      h('span', { class: 'spacer' }),
      h('label', { class: 'search small' }, icon('search', 15), search),
      stateSel),
    summary,
    tableSlot);
}

// ------------------------------------------------------------------ edit a deliverable

function editDialog(ws: Workspace, x: Deliverable | null) {
  const d = t().cde;
  const p = ws.data.project.preset;
  const locked = !!x && hasCopies(x);
  const values: Record<string, string> = x
    ? { ...x.fields }
    : suggestFields(p, ws.data.project.code, ws.data.deliverables.map((m) => m.fields));
  const preview = h('code', { class: 'id-preview' });
  const problemsEl = h('ul', { class: 'id-problems' });
  const problemText = (code: string, f: (typeof p.naming.fields)[number]) =>
    fmt((d.problems as Record<string, string>)[code] ?? code, { d: p.naming.delimiter, p: f.pattern ?? '' });

  const controls = p.naming.fields.map((f) => {
    const kind = f.kind ?? 'free';
    const label = txt(f.label) + (f.optional ? ` (${d.optional})` : '');
    const ctl = kind === 'list'
      ? select(values[f.key] ?? '', [['', '—'], ...(f.values ?? []).map((c) => [c.code, txt(c.label) ? `${c.code} — ${txt(c.label)}` : c.code] as [string, string])])
      : input(values[f.key] ?? '', { maxlength: 40, placeholder: kind === 'pattern' ? f.pattern ?? '' : '', class: 'mono' });
    ctl.disabled = locked;
    ctl.addEventListener('input', () => { values[f.key] = ctl.value.trim(); update(); });
    ctl.addEventListener('change', () => { values[f.key] = ctl.value.trim(); update(); });
    const hint = kind === 'pattern' ? `${f.pattern}` : kind === 'free' ? fmt(d.lengthRange, { a: f.minLen ?? 1, b: f.maxLen ?? 12 }) : null;
    return field(label, ctl, txt(f.help) || hint);
  });

  function update() {
    preview.textContent = compose(p.naming, values) || '—';
    clear(problemsEl);
    for (const q of checkFields(p.naming, values)) {
      const f = p.naming.fields.find((y) => y.key === q.key)!;
      problemsEl.append(h('li', null, h('strong', null, txt(f.label)), ': ', problemText(q.code, f)));
    }
  }
  update();

  const title = input(x?.title ?? '', { maxlength: 200, required: true });
  const desc = textarea(x?.description ?? '', 3, { maxlength: 4000 });
  const milestones = [...new Set([...(p.deliverables ?? []).map((m) => m.milestone ?? ''), ...ws.data.deliverables.map((m) => m.milestone)].filter(Boolean))];
  const milestone = input(x?.milestone ?? '', { maxlength: 80, list: 'cde-milestones' });
  const due = input(x?.due ?? '', { type: 'date' });
  const people = [...new Set(ws.data.deliverables.map((m) => m.responsible).filter(Boolean))];
  const responsible = input(x?.responsible ?? '', { maxlength: 120, list: 'cde-people' });
  const doneBox = checkbox(d.done, x?.done ?? false);
  let file = x?.file ?? null;
  const fileCode = h('code', { class: 'path' });
  const fileRow = h('div', { class: 'path-row' });
  const drawFile = () => {
    fileCode.textContent = file ?? d.noFile;
    clear(fileRow);
    fileRow.append(fileCode,
      h('button', { class: 'btn small', type: 'button', onclick: async () => {
        const path = await open({ multiple: false, defaultPath: ws.data.root });
        if (typeof path !== 'string') return;
        try {
          file = await cde.relative(ws.handle, path);
          drawFile();
        } catch (e) {
          toast(errorText(e), 'error', 7000);
        }
      } }, icon('upload', 14), d.linkFile),
      ...(file ? [h('button', { class: 'btn small ghost', type: 'button', onclick: () => { file = null; drawFile(); } }, d.unlink)] : []),
      ...(file && x?.file === file ? [h('button', { class: 'btn small ghost', type: 'button', onclick: () => attempt(() => cde.reveal(ws.handle, file!)) }, icon('folder', 14), t().common.reveal)] : []));
  };
  drawFile();

  const history = x && x.history.length
    ? h('details', { class: 'history' },
      h('summary', null, `${d.history} (${x.history.length})`),
      h('table', { class: 'data compact' },
        h('thead', null, h('tr', null, h('th', null, d.colWhen), h('th', null, d.colWho), h('th', null, d.colState), h('th', null, d.colRev), h('th', null, d.copy))),
        h('tbody', null, ...x.history.map((tr) => h('tr', null,
          h('td', null, when(tr.at)),
          h('td', null, tr.by),
          h('td', { class: 'nowrap' }, stateBadge(tr.from), ' → ', stateBadge(tr.to)),
          h('td', null, h('code', null, [tr.suitability, tr.revision].filter(Boolean).join(' · '))),
          h('td', null, tr.file ? h('code', { class: 'path', title: `SHA-256 ${tr.sha256}` }, tr.file) : tr.note ? h('small', null, tr.note) : null))))))
    : null;

  return formDialog({
    title: x ? d.deliverableEdit : d.deliverableNew,
    wide: true,
    body: [
      h('datalist', { id: 'cde-milestones' }, ...milestones.map((m) => h('option', { value: m }))),
      h('datalist', { id: 'cde-people' }, ...people.map((m) => h('option', { value: m }))),
      h('div', { class: 'id-box' },
        h('span', { class: 'label' }, d.idPreview), preview,
        locked ? h('small', { class: 'hint' }, icon('lock', 12), d.idLocked) : null,
        problemsEl),
      h('div', { class: 'form-grid fields' }, ...controls),
      field(d.colTitle, title, null, true),
      field(d.description, desc, null, true),
      h('div', { class: 'form-grid' }, field(d.milestone, milestone), field(d.due, due), field(d.responsible, responsible)),
      h('div', { class: 'field' }, h('span', { class: 'label' }, d.workingFile), fileRow, h('small', { class: 'field-hint' }, d.workingFileHelp)),
      doneBox.el,
      history,
    ],
    submit: d.save,
    extra: x && !locked ? [{ label: d.delete, kind: 'danger', onClick: async (close) => {
      const ok = await formDialog({ title: d.delete, body: [h('p', null, d.deleteConfirm)], submit: d.delete, danger: true, onSubmit: async () => {
        await cde.deleteDeliverable(ws.handle, x.id);
      } });
      if (ok) {
        close();
        await ws.refresh();
      }
    } }] : [],
    onSubmit: async () => {
      await cde.saveDeliverable(ws.handle, {
        id: x?.id ?? null,
        fields: values,
        title: title.value,
        description: desc.value,
        milestone: milestone.value,
        due: due.value,
        responsible: responsible.value,
        done: doneBox.input.checked,
        file,
      });
      await ws.refresh();
    },
  });
}

// ------------------------------------------------------------------ change state

function moveDialog(ws: Workspace, x: Deliverable) {
  const d = t().cde;
  const p = ws.data.project.preset;
  const targets = allowedTargets(x.state);
  // Offer the forward move first: share work in progress, publish what was shared
  const forward: Record<State, State> = { wip: 'shared', shared: 'published', published: 'wip', archived: 'wip' };
  let to: State = targets.includes(forward[x.state]) ? forward[x.state] : targets[0];
  const cid = compose(p.naming, x.fields);
  const lastShared = [...x.history].reverse().find((tr) => tr.to === 'shared' && tr.file);
  const ext = extOf(lastShared?.file ?? x.file);

  const radios = h('div', { class: 'radios', role: 'radiogroup', 'aria-label': d.moveTo });
  const suit = select('', []);
  const rev = input('', { maxlength: 20, class: 'mono' });
  const revHint = h('small', { class: 'field-hint' });
  const note = textarea('', 2, { maxlength: 1000 });
  const explain = h('p', { class: 'move-explain' });
  const suitField = field(d.suitability, suit);
  const revField = h('div', { class: 'field' }, h('label', { for: 'cde-rev' }, d.revision), rev, revHint);
  rev.id = 'cde-rev';

  function draw() {
    clear(radios);
    for (const s of targets) {
      radios.append(h('label', { class: `radio${s === to ? ' active' : ''}` },
        h('input', { type: 'radio', name: 'cde-to', value: s, checked: s === to, onchange: () => { to = s; draw(); } }),
        h('span', null, s === x.state ? d.newRevision : d.states[s])));
    }
    const codes = p.suitability.filter((c) => c.state === to);
    clear(suit);
    for (const c of codes) suit.append(h('option', { value: c.code }, txt(c.label) ? `${c.code} — ${txt(c.label)}` : c.code));
    const archived = to === 'archived';
    suitField.hidden = archived;
    revField.hidden = archived;
    const pattern = revisionPattern(p, to);
    rev.value = archived ? '' : suggestRevision(p, x.history, to);
    rev.placeholder = pattern;
    revHint.textContent = fmt(d.revisionHelp, { p: pattern });
    updateExplain();
  }

  function updateExplain() {
    const name = `${cid}-${rev.value}${ext}`;
    const f = p.stateFolders;
    explain.textContent = to === 'shared' && !x.file ? t().errors.no_file
      : to === 'shared' ? fmt(d.moveShared, { f: f.shared, n: name })
      : to === 'published' ? fmt(d.movePublished, { f: f.published, n: name, a: f.archived })
        : to === 'archived' ? fmt(d.moveArchived, { a: f.archived })
          : d.moveWip;
  }
  rev.addEventListener('input', updateExplain);
  draw();

  return formDialog({
    title: `${d.moveTitle}: ${cid || x.title}`,
    wide: true,
    body: [
      h('p', { class: 'muted' }, d.current, ' ', stateBadge(x.state), ' ', h('code', null, [x.suitability, x.revision].filter(Boolean).join(' · '))),
      h('div', { class: 'field' }, h('span', { class: 'label' }, d.moveTo), radios),
      h('div', { class: 'form-grid' }, suitField, revField),
      field(d.note, note, null, true),
      h('div', { class: 'banner' }, icon('info', 16), explain),
    ],
    submit: d.moveSubmit,
    onSubmit: async () => {
      await cde.transition(ws.handle, { id: x.id, to, suitability: suit.value, revision: rev.value.trim(), note: note.value });
      toast(fmt(d.moveDone, { s: d.states[to] }), 'ok');
      await ws.refresh();
    },
  });
}
