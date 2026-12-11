// Issues in the fields of BCF 3.0: a list, the selected issue with its comments and pictures, and
// exchange with model checkers and colleagues through BCF files.
import { open, save } from '@tauri-apps/plugin-dialog';
import { cde, type Issue } from '../../cde/api';
import { clear, h, icon, toast } from '../../dom';
import { fmt, t } from '../../i18n';
import { errorText, store } from '../../state';
import { attempt, day, field, formDialog, input, reportDialog, select, textarea, when, type Workspace } from './common';
import { navigate } from '../view';

const filter = { text: '', status: '' };

// Statuses are free text agreed per project. The first of the preset's list counts as open and the last as
// closed; common words for "resolved" and "closed" are recognised too, in the three UI languages.
const CLOSED = /^(closed|resolved|done|uzavřen|vyřešen|hotov|geschlossen|gelöst|erledigt)/i;

function statusClass(ws: Workspace, status: string): string {
  const list = ws.data.project.preset.bcf.topicStatuses;
  const i = list.indexOf(status);
  if (CLOSED.test(status.trim()) || (i >= 0 && i === list.length - 1)) return 'is-closed';
  if (i === 0) return 'is-open';
  return i < 0 ? '' : 'is-active';
}

export function issuesTab(ws: Workspace, extra: string[]): HTMLElement {
  const d = t().cde;
  const bcf = ws.data.project.preset.bcf;
  const selected = extra[0] ?? '';
  const statuses = [...new Set([...bcf.topicStatuses, ...ws.data.issues.map((i) => i.topicStatus)])];

  const search = h('input', { type: 'search', placeholder: d.searchIssues, 'aria-label': d.searchIssues, value: filter.text });
  const statusSel = select(filter.status, [['', d.allStatuses], ...statuses.map((s) => [s, s] as [string, string])], { 'aria-label': d.status });
  const listEl = h('ul', { class: 'issue-list' });
  const detail = h('div', { class: 'issue-detail' });

  const shown = () => {
    const q = filter.text.toLowerCase();
    return ws.data.issues.filter((i) =>
      (!filter.status || i.topicStatus === filter.status) &&
      (!q || [i.title, i.description ?? '', i.assignedTo ?? '', i.topicType, ...i.labels].some((s) => s.toLowerCase().includes(q))));
  };


  function drawList() {
    clear(listEl);
    const items = shown();
    if (!ws.data.issues.length) {
      listEl.append(h('li', { class: 'empty' }, d.emptyIssues));
      return;
    }
    if (!items.length) {
      listEl.append(h('li', { class: 'empty' }, d.noMatch));
      return;
    }
    for (const i of [...items].sort((a, b) => (b.modifiedDate ?? b.creationDate).localeCompare(a.modifiedDate ?? a.creationDate))) {
      listEl.append(h('li', { class: i.guid === selected ? 'active' : null },
        h('a', { href: `#/projects/p/${encodeURIComponent(ws.handle)}/issues/${i.guid}`, 'aria-current': i.guid === selected ? 'true' : null },
          h('strong', null, i.title),
          h('span', { class: 'issue-meta' },
            h('span', { class: `issue-status ${statusClass(ws, i.topicStatus)}` }, i.topicStatus),
            h('span', null, i.topicType),
            i.priority ? h('span', null, i.priority) : null,
            i.assignedTo ? h('span', null, i.assignedTo) : null,
            i.dueDate ? h('span', null, day(i.dueDate)) : null,
            i.comments.length ? h('span', { class: 'count' }, icon('comment', 12), String(i.comments.length)) : null,
            i.viewpoints.length ? h('span', { class: 'count' }, icon('image', 12), String(i.viewpoints.length)) : null))));
    }
  }

  search.addEventListener('input', () => { filter.text = search.value; drawList(); });
  statusSel.addEventListener('change', () => { filter.status = statusSel.value; drawList(); });
  drawList();

  const current = ws.data.issues.find((i) => i.guid === selected);
  if (current) detail.append(issueDetail(ws, current));
  else detail.append(h('p', { class: 'empty' }, ws.data.issues.length ? d.selectIssue : ''));

  async function importBcf() {
    const path = await open({ multiple: false, filters: [{ name: 'BCF', extensions: ['bcf', 'bcfzip'] }] });
    if (typeof path !== 'string') return;
    try {
      const r = await cde.bcfImport(ws.handle, path);
      await ws.refresh();
      await reportDialog(d.importBcf.replace('…', ''), fmt(d.bcfImported, { v: r.version, a: r.added, u: r.updated, c: r.comments }), fmt(d.bcfSkipped, { n: r.skipped.length }), r.skipped);
    } catch (e) {
      toast(errorText(e), 'error', 8000);
    }
  }

  async function exportBcf() {
    const items = shown();
    if (!items.length) return;
    const path = await save({ defaultPath: `${ws.data.project.code}-issues.bcf`, filters: [{ name: 'BCF 3.0', extensions: ['bcf'] }] });
    if (!path) return;
    const all = items.length === ws.data.issues.length;
    try {
      const r = await cde.bcfExport(ws.handle, path, all ? null : items.map((i) => i.guid));
      toast(fmt(d.bcfExported, { n: r.topics }), 'ok');
    } catch (e) {
      toast(errorText(e), 'error', 8000);
    }
  }

  return h('div', { class: 'issues' },
    h('div', { class: 'toolbar' },
      h('button', { class: 'btn primary small', type: 'button', onclick: () => issueDialog(ws, null) }, icon('check', 14), d.newIssue),
      h('button', { class: 'btn small', type: 'button', onclick: importBcf }, icon('upload', 14), d.importBcf),
      h('button', { class: 'btn small', type: 'button', onclick: exportBcf, disabled: !ws.data.issues.length, title: d.exportHint }, icon('download', 14), d.exportBcf),
      h('span', { class: 'spacer' }),
      h('label', { class: 'search small' }, icon('search', 15), search),
      statusSel),
    h('div', { class: 'issues-layout' }, h('div', { class: 'issue-col' }, listEl), detail));

  function issueDetail(ws: Workspace, i: Issue): HTMLElement {
    const me = store.info.settings.cdeAuthor;
    const docs = new Map(ws.data.documents.map((x) => [x.guid, x]));
    const pics = h('div', { class: 'snapshots' });
    for (const v of [...i.viewpoints].sort((a, b) => (a.index ?? 0) - (b.index ?? 0))) {
      const fig = h('figure', { class: 'snapshot' });
      if (v.snapshot) {
        const img = h('img', { alt: '', loading: 'lazy' });
        const n = i.viewpoints.indexOf(v) + 1;
        const zoom = h('button', { class: 'snapshot-zoom', type: 'button', title: d.openPicture, 'aria-label': `${d.openPicture} ${n}` }, img);
        zoom.addEventListener('click', () => {
          if (!img.src) return;
          void formDialog({ title: `${d.picture} ${n} — ${i.title}`, body: [h('img', { class: 'snapshot-full', src: img.src, alt: '' })], submit: t().common.close, onSubmit: async () => true, wide: true });
        });
        cde.snapshot(ws.handle, i.guid, v.guid).then((buf) => {
          const url = URL.createObjectURL(new Blob([buf], { type: v.snapshot!.endsWith('.png') ? 'image/png' : 'image/jpeg' }));
          ws.urls.add(url);
          img.src = url;
        }).catch(() => fig.classList.add('broken'));
        fig.append(zoom);
      } else {
        fig.append(h('div', { class: 'no-snapshot' }, icon('cube', 28), h('small', null, d.viewpointOnly)));
      }
      fig.append(h('figcaption', null,
        v.viewpoint ? h('small', { class: 'muted' }, d.viewpointFile) : null,
        h('button', { class: 'link danger', type: 'button', onclick: async () => {
          const ok = await formDialog({ title: d.removeSnapshot, body: [h('p', null, d.removeSnapshotConfirm)], submit: d.removeSnapshot, danger: true, onSubmit: async () => {
            await cde.removeViewpoint(ws.handle, i.guid, v.guid);
          } });
          if (ok) await ws.refresh();
        } }, icon('trash', 13), d.removeSnapshot)));
      pics.append(fig);
    }

    const commentBox = textarea('', 3, { maxlength: 8000, placeholder: d.commentPlaceholder, 'aria-label': d.addComment });
    const vpSel = i.viewpoints.length ? select('', [['', d.noViewpoint], ...i.viewpoints.map((v, n) => [v.guid, `${d.picture} ${n + 1}`] as [string, string])], { 'aria-label': d.picture }) : null;

    return h('article', { class: 'issue' },
      h('header', { class: 'issue-head' },
        h('div', null,
          h('span', { class: `issue-status ${statusClass(ws, i.topicStatus)}` }, i.topicStatus),
          h('h2', null, i.title),
          h('small', { class: 'muted' }, fmt(d.createdBy, { d: when(i.creationDate), a: i.creationAuthor }),
            i.modifiedDate ? ` · ${fmt(d.modifiedBy, { d: when(i.modifiedDate), a: i.modifiedAuthor ?? '' })}` : '')),
        h('div', { class: 'issue-actions' },
          h('button', { class: 'btn small', type: 'button', onclick: () => issueDialog(ws, i) }, icon('edit', 14), d.edit),
          h('button', { class: 'icon-btn danger', type: 'button', title: d.delete, 'aria-label': d.delete, onclick: async () => {
            const ok = await formDialog({ title: d.delete, body: [h('p', null, d.deleteIssueConfirm)], submit: d.delete, danger: true, onSubmit: async () => {
              await cde.deleteIssue(ws.handle, i.guid);
            } });
            if (ok) {
              navigate(`projects/p/${encodeURIComponent(ws.handle)}/issues`);
            }
          } }, icon('trash', 15)))),
      h('dl', { class: 'facts issue-facts' },
        h('dt', null, d.type), h('dd', null, i.topicType),
        h('dt', null, d.priority), h('dd', null, i.priority ?? '—'),
        h('dt', null, d.assignedTo), h('dd', null, i.assignedTo ?? '—'),
        h('dt', null, d.due), h('dd', null, day(i.dueDate) || '—'),
        i.stage ? [h('dt', null, d.stage), h('dd', null, i.stage)] : null,
        i.labels.length ? [h('dt', null, d.labels), h('dd', null, ...i.labels.map((l) => h('span', { class: 'chip small' }, l)))] : null,
        i.serverAssignedId ? [h('dt', null, 'ID'), h('dd', null, i.serverAssignedId)] : null),
      i.description ? h('p', { class: 'issue-desc' }, i.description) : null,
      i.referenceLinks.length || i.documentReferences.length
        ? h('section', null, h('h3', null, d.documents), h('ul', { class: 'plain-list' },
          ...i.referenceLinks.map((l) => h('li', null, icon('link', 13), h('code', null, l))),
          ...i.documentReferences.map((r) => h('li', null, icon('files', 13),
            r.url ? h('code', null, r.url) : h('span', null, docs.get(r.documentGuid ?? '')?.filename ?? r.documentGuid ?? ''),
            r.description ? h('small', { class: 'muted' }, ` — ${r.description}`) : null))))
        : null,
      i.headerFiles.length ? h('p', { class: 'muted small-text' }, icon('cube', 13), ' ', i.headerFiles.map((f) => f.filename ?? f.reference ?? '').filter(Boolean).join(', ')) : null,
      h('section', null,
        h('div', { class: 'section-row' },
          h('h3', null, `${d.snapshots} (${i.viewpoints.length})`),
          h('button', { class: 'btn small', type: 'button', title: d.snapshotHelp, onclick: async () => {
            const path = await open({ multiple: false, filters: [{ name: 'PNG / JPEG', extensions: ['png', 'jpg', 'jpeg'] }] });
            if (typeof path !== 'string') return;
            if (await attempt(() => cde.addSnapshot(ws.handle, i.guid, path))) await ws.refresh();
          } }, icon('upload', 14), d.addSnapshot)),
        i.viewpoints.length ? pics : h('small', { class: 'hint' }, d.snapshotHelp)),
      h('section', null,
        h('h3', null, `${d.comments} (${i.comments.length})`),
        h('ol', { class: 'comments' }, ...i.comments.map((c) => {
          const n = i.viewpoints.findIndex((v) => v.guid === c.viewpoint);
          return h('li', null,
            h('div', { class: 'comment-head' },
              h('strong', null, c.author), h('small', { class: 'muted' }, when(c.date), c.modifiedDate ? ` · ${d.edited}` : ''),
              n >= 0 ? h('small', { class: 'chip small' }, `${d.picture} ${n + 1}`) : null,
              c.author === me ? h('button', { class: 'link', type: 'button', onclick: () => editComment(ws, i, c.guid, c.text) }, d.edit) : null),
            h('p', null, c.text));
        })),
        h('form', { class: 'comment-form', onsubmit: async (e: Event) => {
          e.preventDefault();
          if (!commentBox.value.trim()) return;
          if (await attempt(() => cde.comment(ws.handle, i.guid, commentBox.value, null, vpSel?.value || null))) await ws.refresh();
        } }, commentBox, h('div', { class: 'comment-actions' }, vpSel, h('button', { class: 'btn small primary', type: 'submit' }, d.addComment)))),
    );
  }
}

function editComment(ws: Workspace, i: Issue, guid: string, text: string) {
  const d = t().cde;
  const box = textarea(text, 4, { maxlength: 8000 });
  return formDialog({
    title: d.editComment,
    body: [box],
    submit: d.save,
    onSubmit: async () => {
      await cde.comment(ws.handle, i.guid, box.value, guid, i.comments.find((c) => c.guid === guid)?.viewpoint ?? null);
      await ws.refresh();
    },
  });
}

function issueDialog(ws: Workspace, i: Issue | null) {
  const d = t().cde;
  const bcf = ws.data.project.preset.bcf;
  const opts = (list: string[] | undefined, current: string | null | undefined, empty: boolean) =>
    [...(empty ? [['', '—'] as [string, string]] : []), ...[...new Set([...(list ?? []), ...(current ? [current] : [])])].map((v) => [v, v] as [string, string])];
  const title = input(i?.title ?? '', { maxlength: 200, required: true });
  const type = select(i?.topicType ?? bcf.topicTypes[0] ?? '', opts(bcf.topicTypes, i?.topicType, false));
  const status = select(i?.topicStatus ?? bcf.topicStatuses[0] ?? '', opts(bcf.topicStatuses, i?.topicStatus, false));
  const priority = select(i?.priority ?? '', opts(bcf.priorities, i?.priority, true));
  const stage = select(i?.stage ?? '', opts(bcf.stages, i?.stage, true));
  const people = [...new Set(ws.data.issues.map((x) => x.assignedTo).filter((x): x is string => !!x))];
  const assigned = input(i?.assignedTo ?? '', { maxlength: 120, list: 'cde-assignees' });
  const originalDue = i?.dueDate ?? '';
  const due = input(originalDue.slice(0, 10), { type: 'date' });
  const labels = input((i?.labels ?? []).join(', '), { maxlength: 2000 });
  const labelHint = h('span', null, d.labelsHelp, ' ',
    ...(bcf.labels ?? []).map((l) => h('button', { class: 'chip small as-button', type: 'button', onclick: () => {
      const cur = labels.value.split(',').map((s) => s.trim()).filter(Boolean);
      if (!cur.includes(l)) labels.value = [...cur, l].join(', ');
    } }, `+ ${l}`)));
  const desc = textarea(i?.description ?? '', 5, { maxlength: 8000 });
  const links = textarea((i?.referenceLinks ?? []).join('\n'), 2, { maxlength: 20000 });

  return formDialog({
    title: i ? d.issueEdit : d.issueNew,
    wide: true,
    body: [
      h('datalist', { id: 'cde-assignees' }, ...people.map((p) => h('option', { value: p }))),
      field(d.colTitle, title, null, true),
      h('div', { class: 'form-grid' }, field(d.type, type), field(d.status, status), field(d.priority, priority), field(d.stage, stage)),
      h('div', { class: 'form-grid' }, field(d.assignedTo, assigned), field(d.due, due)),
      field(d.labels, labels, labelHint, true),
      field(d.description, desc, null, true),
      field(d.links, links, d.linksHelp, true),
    ],
    submit: d.save,
    onSubmit: async () => {
      // Keep an imported date-time when the date was not changed
      const dueValue = due.value && originalDue.startsWith(due.value) ? originalDue : due.value;
      const saved = await cde.saveIssue(ws.handle, {
        guid: i?.guid ?? null,
        title: title.value,
        topicType: type.value,
        topicStatus: status.value,
        priority: priority.value,
        labels: labels.value.split(',').map((s) => s.trim()).filter(Boolean),
        dueDate: dueValue,
        assignedTo: assigned.value,
        stage: stage.value,
        description: desc.value,
        referenceLinks: links.value.split('\n').map((s) => s.trim()).filter(Boolean),
        relatedTopics: i?.relatedTopics ?? [],
      });
      if (!i) navigate(`projects/p/${encodeURIComponent(ws.handle)}/issues/${saved.guid}`);
      else await ws.refresh();
    },
  });
}
