// Transmittals: hand revisions over to somebody, note the confirmation, and check a folder that came from others.
import { open } from '@tauri-apps/plugin-dialog';
import { api, type ProjectView, type Received, type ReceivedFile, type Transmittal } from '../api';
import { clear, closeModal, h, modal, toast, unless } from '../dom';
import { fmt, fmtDate, lang, plural, t } from '../i18n';
import { icon } from '../icons';
import { sendable } from '../projects';
import { errorText, store } from '../state';
import { addFile, named } from './project-dialogs';
import { field, formDialog } from './form';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** A day without a time must not move to another day in another time zone. */
const day = (date: string) => fmtDate(`${date}T12:00:00`);

export async function createTransmittal(p: ProjectView): Promise<{ project: ProjectView; id: string } | null> {
  if (!(await named())) return null;
  const d = t().projects;
  const x = d.transmittal;
  const list = sendable(p);
  const picked = new Set<string>();
  const to = field(x.to, { help: x.form.toHelp, required: true, suggestions: [...new Set(p.transmittals.map((s) => s.to))] });
  const purpose = field(x.purpose, { required: true, suggestions: [...x.purposes] });
  const note = field(d.register.note, { max: 2000, multiline: true });
  const zip = h('input', { type: 'checkbox', checked: true });
  let project: ProjectView | null = null;
  await formDialog({
    title: x.form.title,
    wide: true,
    body: [
      h('p', null, x.form.help),
      h('fieldset', { class: 'sources' },
        h('legend', null, x.form.files),
        list.length
          ? h('div', { class: 'source-picks' }, ...list.map(({ container: c, version: v }) =>
            h('label', { class: 'check small' },
              h('input', { type: 'checkbox', onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) picked.add(v.id); else picked.delete(v.id); } }),
              h('span', { class: 'pick' }, h('code', null, `${c.name} ${v.revision}`),
                h('small', null, `${d.state[v.state]}, ${v.suitability}, ${c.title}${c.freshness === 'current' ? '' : `, ${c.freshness === 'newer' ? d.outdated : d.upstream}`}`)))))
          : h('small', { class: 'muted' }, x.form.noFiles)),
      h('div', { class: 'field-row' }, to.el, purpose.el),
      note.el,
      h('label', { class: 'check' }, zip, h('span', null, x.form.zip)),
    ],
    submitLabel: x.form.submit,
    submit: async () => {
      const items = list.filter((i) => picked.has(i.version.id)).map((i) => ({ container: i.container.id, version: i.version.id }));
      project = await api.transmittalIssue(p.path, { items, to: to.value(), purpose: purpose.value(), note: note.value(), zip: zip.checked, labels: { lang: lang(), ...x.sheet } });
    },
  });
  const after = project as ProjectView | null;
  if (!after) return null;
  const known = new Set(p.transmittals.map((s) => s.id));
  const made = after.transmittals.find((s) => !known.has(s.id));
  if (made) toast(fmt(x.form.done, { n: made.number }), 'ok', 6000);
  return { project: after, id: made?.id ?? '' };
}

async function noteReceipt(p: ProjectView, s: Transmittal): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const x = t().projects.transmittal;
  const person = field(x.receipt.person, { max: 100, required: true, value: s.to.length <= 100 ? s.to : '' });
  const date = field(x.receipt.date, { type: 'date', required: true, value: today() });
  const note = field(t().projects.register.note, { max: 2000 });
  let result: ProjectView | null = null;
  await formDialog({
    title: fmt(x.receipt.title, { n: s.number }),
    body: [h('p', null, x.receipt.help), h('div', { class: 'field-row' }, person.el, date.el), note.el],
    submitLabel: t().projects.form.save,
    submit: async () => { result = await api.transmittalReceipt(p.path, s.id, person.value(), date.value(), note.value()); },
  });
  if (result) toast(t().projects.form.saved, 'ok', 1500);
  return result;
}

/** The panel of one transmittal. */
export function transmittalPanel(p: ProjectView, s: Transmittal, act: (change: () => Promise<ProjectView | null>) => void, containerLink: (id: string) => string): HTMLElement[] {
  const d = t().projects;
  const x = d.transmittal;
  const reveal = () => api.transmittalReveal(p.path, s.id).catch((e) => toast(errorText(e), 'error', 7000));
  return [
    h('header', { class: 'preview-head' },
      h('div', null, h('span', { class: 'eyebrow' }, x.one), h('h2', { class: 'mono' }, s.number), h('p', { class: 'container-title' }, s.to))),
    h('div', { class: 'preview-body' },
      h('div', { class: 'actions' },
        h('button', { class: 'btn', type: 'button', onclick: reveal }, icon('open', 16), t().common.reveal),
        h('button', { class: 'btn', ...unless(s.locked ? d.why.locked : null, () => act(() => noteReceipt(p, s))) }, icon('check', 16), x.receipt.add)),
      h('p', { class: 'muted' }, x.handOver),
      h('dl', { class: 'facts' },
        h('dt', null, x.purpose), h('dd', null, s.purpose),
        h('dt', null, x.by), h('dd', null, `${s.by}, ${fmtDate(s.time, true)}`),
        s.note ? [h('dt', null, d.register.note), h('dd', { class: 'pre' }, s.note)] : null,
        h('dt', null, x.receipts), h('dd', null, s.receipts.length
          ? h('ul', { class: 'plain' }, ...s.receipts.map((r) => h('li', null, h('span', { class: 'meta ok' }, icon('ok', 15), `${r.person}, ${day(r.date)}`), r.note ? h('div', null, r.note) : null)))
          : h('span', { class: 'muted' }, x.noReceipts))),
      h('section', null, h('h3', null, x.form.files),
        h('ul', { class: 'plain' }, ...s.items.map((i) => h('li', null,
          p.containers.some((c) => c.id === i.container) ? h('a', { class: 'mono', href: containerLink(i.container) }, i.name) : h('span', { class: 'mono' }, i.name), ' ',
          h('span', { class: 'mono' }, i.revision), ' ', i.title, ' ',
          i.newer ? h('span', { class: 'pill small warn' }, fmt(d.source.newer, { r: i.newer })) : null))))),
  ];
}

/** Compare a folder that somebody handed over with its list, and add files from it. */
export async function checkReceived(p: ProjectView): Promise<ProjectView | null> {
  const x = t().projects.transmittal.received;
  const folder = await open({ directory: true, multiple: false, title: x.pick, defaultPath: store.info.paths.workspace });
  if (typeof folder !== 'string') return null;
  const r: Received = await api.transmittalInspect(p.path, folder);
  let project = p;
  let next: ReceivedFile | null = null;
  const body = h('tbody');
  const mark = { ok: 'good', changed: 'bad', missing: 'bad', unreadable: 'warn', refused: 'bad' } as const;

  const add = async (f: ReceivedFile) => {
    try {
      const done = await addFile(project, { file: f.path!, title: f.title, author: f.author, note: fmt(x.addNote, { t: r.number, b: r.by, n: f.name, r: f.revision }) });
      if (!done) return;
      project = done.project;
      const c = project.containers.find((c) => c.id === done.id);
      f.knownAs = c ? `${c.name} ${c.versions[0].revision}` : f.name;
    } catch (e) {
      toast(errorText(e), 'error', 7000);
    }
  };
  const render = () => {
    clear(body);
    body.append(...r.files.map((f) => h('tr', null,
      h('td', null, h('span', { class: 'mono' }, f.name || f.file), h('br'), h('small', { class: 'muted' }, f.title)),
      h('td', { class: 'mono' }, f.revision, h('br'), h('small', { class: 'muted' }, f.suitability)),
      h('td', null, h('span', { class: `pill small ${mark[f.status]}` }, x.status[f.status])),
      h('td', null, f.knownAs ? h('small', null, fmt(x.known, { n: f.knownAs }))
        : f.path ? h('button', { class: 'btn small', type: 'button', onclick: (e: Event) => { next = f; closeModal(e.currentTarget as HTMLElement); } }, icon('add', 14), x.add) : null))));
  };
  const unreadable = r.files.filter((f) => f.status === 'unreadable').length;
  const bad = r.files.filter((f) => f.status !== 'ok').length - unreadable;
  const extra = r.extra.join(', ');
  const col = t().projects.col;
  const show = () => modal({
    title: fmt(x.title, { n: `${r.code} ${r.number}`.trim() }),
    wide: true,
    body: [
      h('p', null, h('strong', null, r.project), h('br'), fmt(x.from, { b: r.by, d: Number.isNaN(Date.parse(r.issued)) ? r.issued : fmtDate(r.issued, true), p: r.purpose })),
      r.note ? h('p', { class: 'pre' }, r.note) : '',
      bad || !r.files.length
        ? h('p', { class: 'verdict mismatch' }, icon('error', 18), h('span', null, r.files.length ? plural(x.bad, bad) : x.empty))
        : unreadable ? '' : h('p', { class: 'verdict verified' }, icon('ok', 18), h('span', null, plural(x.good, r.files.length))),
      unreadable ? h('p', { class: 'verdict unknown' }, icon('warning', 18), h('span', null, plural(x.unreadable, unreadable))) : '',
      h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
        h('thead', null, h('tr', null, ...[x.file, col.revision, col.state, ''].map((c) => h('th', { scope: 'col' }, c)))), body)),
      r.extra.length ? h('p', { class: 'muted' }, fmt(x.extra, { l: r.extraMore ? fmt(x.more, { l: extra, n: r.extraMore }) : extra })) : '',
      h('p', { class: 'muted' }, x.help),
    ],
    buttons: [{ value: 'ok', label: t().common.close }],
  });
  // One window at a time: this one closes while a file is added, and comes back with its new state
  for (;;) {
    next = null;
    render();
    await show();
    if (!next) break;
    await add(next);
  }
  return project === p ? null : project;
}
