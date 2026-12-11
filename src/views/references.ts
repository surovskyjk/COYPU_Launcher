// References: the legislation, standards and regulations behind railway design and traffic, linked to the
// official publishers.
import { referenceGroups, referenceUrl, type Reference, type ReferenceGroup } from '../content/references';
import { h, icon, toast } from '../dom';
import { lang, t } from '../i18n';
import { openUrl } from '../state';
import type { View } from './view';

export function referencesView(): View {
  const d = t();
  const l = lang();
  const open = (url: string) => openUrl(referenceUrl(url, l), (m) => toast(m, 'error'));
  const host = (url: string) => new URL(referenceUrl(url, l)).host;

  const item = (r: Reference) => h('li', { class: 'ref-item' },
    h('span', { class: 'ref-code' }, r.code),
    h('div', { class: 'ref-body' },
      h('strong', null, r.title[l]),
      h('p', null, r.note[l])),
    h('div', { class: 'ref-open' },
      r.url ? h('button', { class: 'link', type: 'button', title: host(r.url), onclick: () => open(r.url!) }, icon('external', 14), d.references.open) : null));

  const group = (g: ReferenceGroup) => h('section', { class: 'ref-group', id: `ref-${g.id}`, 'aria-labelledby': `ref-${g.id}-title` },
    h('h2', { class: 'section-title', id: `ref-${g.id}-title` }, g.title[l]),
    h('p', null, g.intro[l]),
    g.links ? h('div', { class: 'actions ref-links' }, ...g.links.map((x) =>
      h('button', { class: 'btn small', type: 'button', title: host(x.url), onclick: () => open(x.url) }, icon('external', 14), x.label[l]))) : null,
    h('ul', { class: 'ref-list' }, ...g.items.map(item)));

  const toc = h('nav', { class: 'ref-toc', 'aria-label': d.references.contents },
    ...referenceGroups.map((g) => h('button', {
      class: 'link',
      type: 'button',
      onclick: () => document.getElementById(`ref-${g.id}`)?.scrollIntoView({ block: 'start' }),
    }, g.title[l])));

  const el = h('div', { class: 'view references' },
    h('header', { class: 'view-head' },
      h('div', null, h('h1', null, d.references.title), h('p', { class: 'lead' }, d.references.lead))),
    toc,
    h('p', { class: 'ref-intro' }, icon('info', 15), h('span', null, d.references.disclaimer)),
    ...referenceGroups.map(group));
  return { el };
}
