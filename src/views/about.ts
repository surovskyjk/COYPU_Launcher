// About: version, privacy notice, compliance, third-party components.
import { h } from '../dom';
import { fmt, t } from '../i18n';
import { head, icon } from '../icons';
import { fail } from '../messages';
import { launcherUpdate, openUrl, REPO_URL, store } from '../state';
import type { View } from './view';

const THIRD_PARTY: [string, string, string][] = [
  ['Tauri', 'MIT OR Apache-2.0', 'https://tauri.app/'],
  ['Rust crates: reqwest, tokio, serde, serde_json, zip, quick-xml, sha2, hex, dirs, thiserror, open, futures-util', 'MIT OR Apache-2.0 / MIT', ''],
  ['marked', 'MIT', ''],
  ['IBM Plex Sans, © 2017 IBM Corp.', 'SIL Open Font License 1.1', ''],
  ['Railway map: © OpenStreetMap contributors, by way of Overture Maps', 'Open Database License 1.0', 'https://www.openstreetmap.org/copyright'],
  ['Natural Earth — country border, simplified', 'Public domain', 'https://www.naturalearthdata.com/'],
];

/** What the letters stand for; the same in every language and in every app of the family */
const LETTERS = ['Cant', 'Optimizer for', 'Yielding', 'Potential and', 'Utilization'];

export function aboutView(): View {
  const d = t();
  const { owner, repo } = store.info.catalog.launcher;
  const update = launcherUpdate();
  const link = (url: string, label: string) => h('button', { class: 'link', type: 'button', onclick: () => openUrl(url, (m) => fail(m)) }, icon('link', 14), label);
  const el = h('div', { class: 'view about' },
    h('header', { class: 'view-head' },
      h('div', null,
        h('h1', null, d.about.title),
        h('p', { class: 'lead' }, fmt(d.about.version, { v: store.info.version }), h('span', { class: 'pill small' }, d.unfinished.label))),
      h('div', { class: 'head-links' }, link(REPO_URL(owner, repo), d.about.sourceCode))),
    update ? h('div', { class: 'banners' }, h('div', { class: 'banner news' }, icon('import'), h('span', null, fmt(d.home.launcherUpdate, { v: update.version })), link(update.htmlUrl, d.common.releasePage))) : null,
    h('p', { class: 'message warning' }, icon('warning', 16), h('span', null, h('strong', null, `${d.unfinished.label}.`), ' ', d.unfinished.note)),
    h('section', { class: 'who' },
      head(144),
      h('div', null,
        h('h2', null, h('strong', null, 'COYPU'), ' Launcher'),
        h('p', null, d.about.role),
        h('ul', { class: 'letters', lang: 'en' }, ...LETTERS.map((x) => h('li', null, h('b', null, x[0]), ' ', x))),
        h('p', { class: 'muted' }, `${d.about.animal} ${d.about.license}`))),
    h('section', { class: 'card', id: 'privacy' },
      h('h2', null, d.about.privacyTitle),
      h('ul', { class: 'bullets' }, ...d.about.privacy.map((x) => h('li', null, x)))),
    h('section', { class: 'card' },
      h('h2', null, d.about.legalTitle),
      h('ul', { class: 'bullets' }, ...d.about.legal.map((x) => h('li', null, x)))),
    h('section', { class: 'card' },
      h('h2', null, d.about.thirdParty),
      h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
        h('tbody', null, ...THIRD_PARTY.map(([name, lic, url]) => h('tr', null, h('th', { scope: 'row' }, name), h('td', null, lic), h('td', null, url ? link(url, url.replace('https://', '').replace(/\/$/, '')) : '')))))),
      h('p', { class: 'muted' }, d.about.noWarranty)),
  );
  return { el };
}
