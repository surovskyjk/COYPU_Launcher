// The dialogs of a project: create, add a file, record a version, share and publish.
import { open } from '@tauri-apps/plugin-dialog';
import { api, isAppError, type Container, type FileFacts, type Finding, type ProjectInfo, type ProjectView, type SourcePick, type Stage, type WorkingFile } from '../api';
import { clear, h, toast, visible } from '../dom';
import { fmt, fmtBytes, fmtDate, t } from '../i18n';
import { icon } from '../icons';
import { DEFAULT_PATTERN, exampleName, latest, nextNumber, nextRevision, previewName, sourceCandidates, usedValues } from '../projects';
import { saveSettings, store, workspacePath } from '../state';
import { field, formDialog } from './form';
import { typeLabel } from './preview';

const EXTENSIONS = ['xml', 'landxml', 'coypu', 'coypuf', 'coypub', 'ifc', 'csv', 'json', 'geojson', 'pdf', 'png', 'jpg', 'jpeg', 'webp', 'svg', 'html', 'htm', 'dxf', 'gpkg', 'xlsx', 'docx'];

export async function askName(): Promise<boolean> {
  const d = t().projects.you;
  const name = field(d.title, { value: store.info.settings.authorName, help: d.help, max: 100, required: true });
  return formDialog({ title: d.title, body: [name.el], submitLabel: d.save, submit: () => saveSettings({ authorName: name.value().trim() }) });
}

/** The name for the history is asked once, before the first change. */
export async function named(): Promise<boolean> {
  return !!store.info.settings.authorName || askName();
}

function infoFields(info: ProjectInfo) {
  const d = t().projects.form;
  const example = h('p', { class: 'name-preview', 'aria-live': 'polite' });
  const show = () => {
    const ok = /\{[a-z][a-z0-9_]*(:\d+)?\}/.test(pattern.value());
    example.textContent = ok ? fmt(d.patternExample, { n: exampleName(pattern.value(), code.value()) }) : d.patternBad;
  };
  const name = field(d.name, { value: info.name, required: true });
  const code = field(d.code, { value: info.code, help: d.codeHelp, max: 12, required: true, mono: true, onInput: show });
  const description = field(d.description, { value: info.description, multiline: true, max: 4000 });
  const pattern = field(d.pattern, { value: info.pattern, help: d.patternHelp, required: true, mono: true, onInput: show });
  show();
  return {
    body: [h('div', { class: 'field-row' }, name.el, code.el), description.el, pattern.el, example],
    value: (): ProjectInfo => ({ name: name.value(), code: code.value(), description: description.value(), pattern: pattern.value() }),
  };
}

export async function createProject(name = ''): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const d = t().projects.form;
  const fields = infoFields({ name, code: '', description: '', pattern: DEFAULT_PATTERN });
  let parent = workspacePath('Projects');
  const place = h('code', { class: 'path' }, parent);
  let created: ProjectView | null = null;
  await formDialog({
    title: d.createTitle,
    body: [
      ...fields.body,
      h('div', { class: 'field' }, h('span', { class: 'label' }, d.folder),
        h('div', { class: 'path-row' }, place,
          h('button', { class: 'btn small', type: 'button', onclick: async () => {
            const dir = await open({ directory: true, multiple: false, defaultPath: store.info.paths.workspace });
            if (typeof dir === 'string') place.textContent = parent = dir;
          } }, icon('open', 14), t().common.change))),
    ],
    submitLabel: d.createSubmit,
    submit: async () => { created = await api.projectCreate(parent, fields.value()); },
  });
  return created;
}

export async function editProject(p: ProjectView): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const d = t().projects.form;
  const fields = infoFields(p);
  let result: ProjectView | null = null;
  await formDialog({
    title: d.editTitle,
    body: [...fields.body, h('p', { class: 'muted' }, d.editHelp)],
    submitLabel: d.save,
    submit: async () => { result = await api.projectConfigure(p.path, p.heads, fields.value()); },
  });
  if (result) toast(t().projects.form.saved, 'ok', 1500);
  return result;
}

/** Tick boxes for what a file was made from. */
function sourcePicker(p: ProjectView, own: string | null, chosen: SourcePick[], found: boolean) {
  const d = t().projects;
  const picked = new Set(chosen.map((s) => s.version));
  const list = sourceCandidates(p, own, picked);
  const el = h('fieldset', { class: 'sources' },
    h('legend', null, d.register.sources),
    h('small', { class: 'muted' }, list.length ? d.register.sourcesHelp : d.register.noCandidates),
    found ? h('small', { class: 'meta ok' }, icon('ok', 14), d.register.sourcesFound) : null,
    list.length ? h('div', { class: 'source-picks' }, ...list.map(({ container: c, version: v, older }) =>
      h('label', { class: 'check small' },
        h('input', { type: 'checkbox', checked: picked.has(v.id), onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) picked.add(v.id); else picked.delete(v.id); } }),
        h('span', { class: 'pick' }, h('code', null, `${c.name} ${v.revision}`), h('small', null, `${d.state[v.state]}${older ? `, ${d.register.older}` : ''}, ${c.title}`))))) : null);
  return { el, value: (): SourcePick[] => list.filter((x) => picked.has(x.version.id)).map((x) => ({ container: x.container.id, version: x.version.id })) };
}

async function pickFile(): Promise<string | null> {
  const path = await open({ multiple: false, directory: false, defaultPath: store.info.paths.workspace, filters: [{ name: 'COYPU', extensions: EXTENSIONS }] });
  return typeof path === 'string' ? path : null;
}

/** The fields of the project's naming pattern, with the name they make. */
function nameFields(p: ProjectView, start: Record<string, string>) {
  const d = t().projects;
  const labels = d.fields as Record<string, string>;
  const result = h('strong', { class: 'mono' });
  const values = (): Record<string, string> => Object.fromEntries(inputs.map((i) => [i.name, i.field.value()]));
  let numberTyped = false;
  const refresh = (changed?: string) => {
    if (changed === 'number') numberTyped = true;
    const number = inputs.find((i) => i.name === 'number');
    if (number && !numberTyped) number.field.input.value = nextNumber(p, values());
    result.textContent = previewName(p.pattern, values());
  };
  const inputs = p.fields.map(({ name, width }) => ({
    name,
    field: field(labels[name] ?? name, {
      value: name === 'project' ? p.code : start[name] ?? '', disabled: name === 'project', max: width ?? 24, required: true, mono: true,
      suggestions: name === 'project' || name === 'number' ? [] : usedValues(p, name), onInput: () => refresh(name),
    }),
  }));
  refresh();
  return {
    values,
    body: [
      h('div', { class: 'name-fields' }, ...inputs.map((i) => i.field.el)),
      h('p', { class: 'name-preview', 'aria-live': 'polite' }, `${d.register.nameResult}: `, result),
    ],
  };
}

export async function renameContainer(p: ProjectView, c: Container): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const d = t().projects.rename;
  const name = nameFields(p, c.fields);
  let result: ProjectView | null = null;
  await formDialog({
    title: fmt(d.title, { n: c.name }),
    body: [h('p', null, d.help), ...name.body],
    submitLabel: d.submit,
    submit: async () => { result = await api.containerRename(p.path, c.id, c.heads, name.values()); },
  });
  if (result) toast(fmt(d.done, { n: previewName(p.pattern, name.values()) }), 'ok');
  return result;
}

/** Add a file as a new container. `from` is a file that is chosen already, with what is known about it. */
export async function addFile(p: ProjectView, from?: { file: string; title: string; author: string; note: string }): Promise<{ project: ProjectView; id: string } | null> {
  if (!(await named())) return null;
  const file = from?.file ?? await pickFile();
  if (!file) return null;
  const facts: FileFacts = await api.projectInspectFile(p.path, file, null);
  const d = t().projects;
  const name = nameFields(p, {});
  const title = field(d.titleLabel, { value: from?.title || visible(facts.name, '').replace(/\.[^.]+$/, ''), required: true });
  const author = field(d.author, { value: (from?.author || store.info.settings.authorName).slice(0, 100), max: 100, required: true });
  const description = field(d.form.description, { multiline: true, max: 4000 });
  const note = field(d.register.note, { value: from?.note, max: 2000 });
  const sources = sourcePicker(p, null, facts.sources, facts.sources.length > 0);
  let project: ProjectView | null = null;
  await formDialog({
    title: d.register.title,
    wide: true,
    body: [
      h('p', null, h('span', { class: 'pill' }, typeLabel(facts.typeKey)), ' ', h('small', { class: 'muted' }, fmtBytes(facts.bytes)), h('br'), fmt(d.register.help, { f: facts.name })),
      facts.knownAs ? h('p', { class: 'verdict unknown' }, icon('warning', 18), h('span', null, fmt(d.register.known, { n: facts.knownAs }))) : null,
      ...name.body,
      h('div', { class: 'field-row' }, title.el, author.el),
      description.el,
      sources.el,
      note.el,
    ],
    submitLabel: d.register.submit,
    submit: async () => {
      project = await api.containerRegister(p.path, { file, fields: name.values(), title: title.value(), description: description.value(), author: author.value(), note: note.value(), sources: sources.value() });
    },
  });
  const after = project as ProjectView | null;
  if (!after) return null;
  const known = new Set(p.containers.map((c) => c.id));
  const added = after.containers.find((c) => !known.has(c.id));
  if (added) toast(fmt(d.register.done, { n: added.name }), 'ok');
  return { project: after, id: added?.id ?? '' };
}

export async function editDetails(p: ProjectView, c: Container): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const d = t().projects;
  const title = field(d.titleLabel, { value: c.title, required: true });
  const author = field(d.author, { value: c.author, max: 100, required: true });
  const description = field(d.form.description, { value: c.description, multiline: true, max: 4000 });
  let result: ProjectView | null = null;
  await formDialog({
    title: c.name,
    body: [title.el, author.el, description.el],
    submitLabel: d.form.save,
    submit: async () => { result = await api.containerDescribe(p.path, c.id, c.heads, { title: title.value(), description: description.value(), author: author.value() }); },
  });
  if (result) toast(t().projects.form.saved, 'ok', 1500);
  return result;
}

export async function recordVersion(p: ProjectView, c: Container, working: WorkingFile | null): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const d = t().projects;
  const revision = nextRevision(c, 'wip');
  let file: string | null = null;
  // What the last version was made from, and what the document itself names now
  const before = (latest(c, 'wip')?.sources ?? []).filter((s) => s.status !== 'missing').map((s) => ({ container: s.container, version: s.version }));
  const merge = (found: SourcePick[]) => [...before, ...found.filter((f) => !before.some((b) => b.version === f.version))];
  const place = h('div');
  let sources = sourcePicker(p, c.id, merge(working?.sources ?? []), (working?.sources.length ?? 0) > 0);
  place.append(sources.el);
  const chosen = h('code', { class: 'path' }, d.record.fromWorking);
  const note = field(d.register.note, { max: 2000 });
  let result: ProjectView | null = null;
  await formDialog({
    title: d.record.title,
    wide: true,
    body: [
      h('p', null, fmt(d.record.help, { r: revision })),
      working?.lock ? lockNote(working.lock) : null,
      h('div', { class: 'field' },
        h('div', { class: 'path-row' }, chosen,
          h('button', { class: 'btn small', type: 'button', onclick: async () => {
            const f = await pickFile();
            if (!f) return;
            try {
              const facts = await api.projectInspectFile(p.path, f, c.id);
              file = f;
              chosen.textContent = visible(facts.name);
              sources = sourcePicker(p, c.id, merge(facts.sources), facts.sources.length > 0);
              clear(place);
              place.append(sources.el);
            } catch (e) {
              toast(isAppError(e) ? fmt((t().errors as Record<string, string>)[e.code] ?? t().errors.generic, { d: e.detail }) : String(e), 'error');
            }
          } }, icon('file', 14), d.record.fromFile)),
        h('small', { class: 'muted' }, d.record.fileHelp)),
      place,
      note.el,
    ],
    submitLabel: d.record.submit,
    submit: async () => { result = await api.containerRecord(p.path, c.id, c.heads, { file, note: note.value(), sources: sources.value() }); },
  });
  if (result) toast(fmt(d.record.done, { r: revision }), 'ok');
  return result;
}

export function lockNote(lock: NonNullable<WorkingFile['lock']>): HTMLElement {
  const time = Number.isNaN(Date.parse(lock.time)) ? t().common.unknown : fmtDate(lock.time, true);
  return h('p', { class: 'verdict unknown' }, icon('lock', 18), h('span', null, fmt(lock.elsewhere ? t().projects.working.lockElsewhere : t().projects.working.lock, { u: lock.user || t().common.unknown, h: lock.host, t: time })));
}

export function findingText(code: string, detail: string): string {
  const f = t().projects.finding as Record<string, string>;
  return fmt(f[code] ?? code, { d: detail });
}

export async function moveOn(p: ProjectView, c: Container, to: Exclude<Stage, 'wip'>): Promise<ProjectView | null> {
  if (!(await named())) return null;
  const d = t().projects;
  const m = d.move;
  const share = to === 'shared';
  const from = latest(c, share ? 'wip' : 'shared');
  const revision = nextRevision(c, to);
  const accepted = new Set<string>();
  const list = h('div', { class: 'findings', 'aria-live': 'polite' }, h('p', { class: 'muted' }, m.checking));
  const show = (findings: Finding[]) => {
    clear(list);
    const warnings = findings.filter((f) => !f.error);
    list.append(
      ...findings.filter((f) => f.error).map((f) => h('p', { class: 'verdict mismatch' }, icon('error', 18), h('span', null, findingText(f.code, f.detail)))),
      ...(warnings.length ? [h('small', { class: 'muted' }, m.accept)] : []),
      ...warnings.map((f) => h('label', { class: 'verdict unknown' },
        h('input', { type: 'checkbox', checked: accepted.has(f.code), onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) accepted.add(f.code); else accepted.delete(f.code); } }),
        h('span', null, findingText(f.code, f.detail)))),
      ...(findings.length ? [] : [h('p', { class: 'verdict verified' }, icon('ok', 18), h('span', null, m.clean))]));
  };
  const check = async (person: string) => {
    try {
      show(await api.containerCheck(p.path, c.id, to, person));
    } catch (e) {
      clear(list);
      list.append(h('p', { class: 'verdict mismatch' }, icon('error', 18), h('span', null, String(isAppError(e) ? (t().errors as Record<string, string>)[e.code] ?? e.code : e))));
    }
  };
  const codes = Object.entries(d.suit).filter(([k]) => (share ? k.startsWith('S') : !k.startsWith('S')));
  const suitability = field(m.suitability, { value: share ? 'S1' : 'A1', help: m.suitabilityHelp, max: 12, required: true, mono: true, suggestions: codes });
  const person = field(share ? m.sharePerson : m.publishPerson, { help: m.personHelp, max: 100, required: true });
  const note = field(d.register.note, { max: 2000 });
  check('');
  let result: ProjectView | null = null;
  await formDialog({
    title: fmt(share ? m.shareTitle : m.publishTitle, { n: c.name }),
    wide: true,
    body: [
      from ? h('p', null, fmt(share ? m.shareHelp : m.publishHelp, { f: from.revision, r: revision })) : null,
      h('h3', null, m.check), list,
      h('div', { class: 'field-row' }, suitability.el, person.el),
      note.el,
    ],
    submitLabel: share ? m.shareSubmit : m.publishSubmit,
    submit: async () => {
      result = await api.containerMove(p.path, c.id, c.heads, { to, suitability: suitability.value(), person: person.value(), note: note.value(), accepted: [...accepted] });
    },
    failed: () => { check(person.value()); },
  });
  if (result) toast(fmt(m.done, { n: c.name, r: revision }), 'ok');
  return result;
}
