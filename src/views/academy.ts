// Academy: short articles on railway engineering, a three-language glossary, the manuals and sources.
import { articles, glossary, sourceGroups } from '../content/academy';
import type { Article, Source } from '../content/types';
import { clear, h, md, nothing } from '../dom';
import { fmt, fold, lang, loc, t } from '../i18n';
import { badge, icon } from '../icons';
import { fail } from '../messages';
import { manualUrl, openUrl, store } from '../state';
import type { View } from './view';

type Tab = 'articles' | 'glossary' | 'manuals' | 'sources';

export function academyView(params: string[]): View {
  const d = t();
  if (params[0] === 'article') {
    const a = articles.find((x) => x.id === params[1]);
    if (a) return articleView(a);
  }
  const tab: Tab = (['articles', 'glossary', 'manuals', 'sources'] as Tab[]).includes(params[0] as Tab) ? (params[0] as Tab) : 'articles';
  const labels: Record<Tab, string> = { articles: d.academy.articles, glossary: d.academy.glossary, manuals: d.academy.manuals, sources: d.academy.sources };
  const tabs = h('nav', { class: 'tabs', 'aria-label': d.academy.title },
    ...(Object.keys(labels) as Tab[]).map((k) => h('a', { href: `#/academy/${k}`, class: k === tab ? 'active' : null, 'aria-current': k === tab ? 'page' : null }, labels[k])));
  const body = tab === 'glossary' ? glossaryTab() : tab === 'manuals' ? manualsTab() : tab === 'sources' ? sourcesTab() : articlesTab();
  return {
    el: h('div', { class: 'view academy' },
      h('header', { class: 'view-head' }, h('div', null, h('h1', null, d.academy.title), h('p', { class: 'lead' }, d.academy.lead))),
      tabs, body),
  };
}

function articlesTab(): HTMLElement {
  const d = t();
  return h('div', null,
    ...articles.map((a) => h('a', { class: 'entry article', href: `#/academy/article/${a.id}` },
      h('div', null, h('h3', null, loc(a.title)), h('p', null, loc(a.summary))),
      h('small', null, fmt(d.academy.readTime, { n: a.minutes })))),
    h('p', { class: 'disclaimer' }, icon('info', 15), h('span', null, d.academy.disclaimer)));
}

function sourceButton(s: Source): HTMLElement {
  const host = s.url.replace(/^https:\/\//, '').split('/')[0];
  return h('button', { type: 'button', class: 'source', onclick: () => openUrl(s.url, (m) => fail(m)) },
    icon('link', 15), h('span', null, loc(s.label)), h('small', null, host));
}

function articleView(a: Article): View {
  const d = t();
  const next = articles[articles.indexOf(a) + 1];
  return {
    el: h('div', { class: 'view article' },
      h('a', { class: 'back', href: '#/academy/articles' }, '← ', d.academy.title),
      h('article', null,
        h('header', null,
          h('h1', null, loc(a.title)),
          h('p', { class: 'lead' }, loc(a.summary)),
          h('small', { class: 'muted' }, fmt(d.academy.readTime, { n: a.minutes }))),
        md(loc(a.body), true),
        a.sources.length ? h('section', { class: 'article-sources' }, h('h2', null, d.academy.sources), ...a.sources.map(sourceButton)) : null,
        h('p', { class: 'disclaimer' }, icon('info', 15), h('span', null, d.academy.disclaimer)),
        next ? h('a', { class: 'next-article', href: `#/academy/article/${next.id}` }, h('small', null, d.common.next), h('strong', null, loc(next.title)), icon('right', 18)) : null)),
  };
}

function glossaryTab(): HTMLElement {
  const d = t();
  const order = lang() === 'cs' ? (['cs', 'en', 'de'] as const) : lang() === 'de' ? (['de', 'cs', 'en'] as const) : (['en', 'cs', 'de'] as const);
  const colName = { cs: d.academy.colCs, en: d.academy.colEn, de: d.academy.colDe };
  const tbody = h('tbody');
  const none = h('div', { role: 'status' });
  const table = h('div', { class: 'table-wrap' }, h('table', { class: 'data glossary-table' },
    h('thead', null, h('tr', null, ...order.map((l) => h('th', { scope: 'col' }, colName[l])))),
    tbody));
  const collator = new Intl.Collator(lang());
  const sorted = [...glossary].sort((a, b) => collator.compare(a[order[0]], b[order[0]]));
  const render = (q: string) => {
    clear(tbody);
    const needle = fold(q.trim());
    for (const g of sorted) {
      const note = g.note ? loc(g.note) : '';
      if (needle && ![g.cs, g.en, g.de, note].some((x) => fold(x).includes(needle))) continue;
      tbody.append(h('tr', null, ...order.map((l, i) => h(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row' } : null, g[l], i === 0 && note ? h('small', null, note) : null))));
    }
    const found = tbody.childElementCount > 0;
    table.hidden = !found;
    clear(none);
    if (!found) none.append(nothing(fmt(d.academy.found.title, { q: q.trim() }), d.academy.found.help));
  };
  render('');
  return h('div', { class: 'glossary' },
    h('label', { class: 'search' }, icon('search', 16),
      h('input', { type: 'search', placeholder: d.academy.search, 'aria-label': d.academy.search, oninput: (e: Event) => render((e.target as HTMLInputElement).value) })),
    none, table);
}

function manualsTab(): HTMLElement {
  const d = t();
  const tools = store.info.catalog.tools.filter((x) => x.manual);
  return h('div', null,
    h('p', { class: 'pad muted' }, d.academy.manualsLead),
    ...tools.map((tl) => {
      const notPublic = store.releases[tl.id]?.status?.state === 'notPublic';
      const roles = d.tool as Record<string, { role: string }>;
      return h('article', { class: 'manual' },
        badge(tl.id, 24),
        h('div', null, h('h3', null, tl.name), h('small', null, notPublic ? `${roles[tl.id].role}. ${d.academy.privateRepo}.` : roles[tl.id].role)),
        h('div', { class: 'actions' },
          ...(['en', 'cs'] as const).map((l) => {
            const url = manualUrl(tl.id, l);
            return url ? h('button', { class: 'btn small', type: 'button', onclick: () => openUrl(url, (m) => fail(m)) },
              icon('guide', 14), l === 'cs' ? d.common.czech : d.common.english) : null;
          })));
    }));
}

function sourcesTab(): HTMLElement {
  const d = t();
  return h('div', null,
    h('p', { class: 'pad muted' }, d.academy.sourcesLead),
    ...sourceGroups.map((g) => h('section', null, h('h2', { class: 'section-title' }, loc(g.title)), ...g.items.map(sourceButton))));
}
