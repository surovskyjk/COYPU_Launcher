// About: version, privacy notice, compliance, third-party components.
import { mascot, MASCOT_ORDER } from '../content/art';
import { h, icon, toast } from '../dom';
import { fmt, t } from '../i18n';
import { launcherUpdate, openUrl, REPO_URL, store } from '../state';
import { networkSource } from '../hero/network';
import type { View } from './view';

const THIRD_PARTY: [string, string, string][] = [
  ['Tauri', 'MIT OR Apache-2.0', 'https://tauri.app/'],
  ['Rust crates: reqwest, tokio, serde, serde_json, zip, quick-xml, sha2, hex, dirs, thiserror, open, futures-util', 'MIT OR Apache-2.0 / MIT', ''],
  ['marked', 'MIT', ''],
  ['Barlow, Barlow Semi Condensed (fonts)', 'SIL Open Font License 1.1', ''],
  ['JetBrains Mono (font)', 'SIL Open Font License 1.1', ''],
  [`Railway network map: ${networkSource.data}, ${networkSource.dataset}. ${networkSource.changes}`, networkSource.licence, networkSource.terms],
];

export function aboutView(): View {
  const d = t();
  const { owner, repo } = store.info.catalog.launcher;
  const update = launcherUpdate();
  const link = (url: string, label: string) => h('button', { class: 'link', type: 'button', onclick: () => openUrl(url, (m) => toast(m, 'error')) }, icon('external', 14), label);
  const el = h('div', { class: 'view about' },
    h('header', { class: 'view-head' },
      h('div', null,
        h('h1', null, d.about.title),
        h('p', { class: 'lead' }, d.app.tagline),
        h('p', null, h('strong', null, d.app.name), ' · ', fmt(d.about.version, { v: store.info.version }), update ? h('span', { class: 'pill small accent' }, fmt(d.home.launcherUpdate, { v: update.version })) : null),
        h('p', { class: 'muted' }, d.about.license, ' ', link(REPO_URL(owner, repo), d.about.sourceCode)))),
    h('section', { class: 'family', 'aria-label': d.about.familyTitle },
      h('h2', { class: 'section-title' }, d.about.familyTitle),
      h('ul', null, ...MASCOT_ORDER.map((id) => {
        const tl = store.info.catalog.tools.find((x) => x.id === id);
        return h('li', { class: tl?.status === 'planned' ? 'planned' : null }, mascot(id, 150), h('strong', null, tl?.name ?? id),
          h('small', null, (d.tool as Record<string, { role: string }>)[id]?.role ?? ''));
      }))),
    h('section', { class: 'card', id: 'privacy' },
      h('h2', null, d.about.privacyTitle),
      h('ul', { class: 'bullets' }, ...d.about.privacy.map((x) => h('li', null, x)))),
    h('section', { class: 'card' },
      h('h2', null, d.about.legalTitle),
      h('ul', { class: 'bullets' }, ...d.about.legal.map((x) => h('li', null, x)))),
    h('section', { class: 'card' },
      h('h2', null, d.about.thirdParty),
      h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
        h('tbody', null, ...THIRD_PARTY.map(([name, lic, url]) => h('tr', null, h('th', { scope: 'row' }, name), h('td', null, lic), h('td', null, url ? link(url, new URL(url).host) : '')))))),
      h('p', { class: 'muted' }, d.about.noWarranty)),
  );
  return { el };
}
