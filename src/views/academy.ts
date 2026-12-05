// Academy: short articles on railway engineering, a three-language glossary, the manuals and sources.
import { articles, glossary, sourceGroups } from '../content/academy';
import type { Article, Source } from '../content/types';
import { clear, h, icon, md, toast } from '../dom';
import { fmt, fold, lang, loc, t } from '../i18n';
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
    h('div', { class: 'article-grid' }, ...articles.map((a, i) => h('a', { class: 'article-card', href: `#/academy/article/${a.id}`, style: `--accent:${a.accent}` },
      h('span', { class: 'article-no' }, String(i + 1).padStart(2, '0')),
      h('h3', null, loc(a.title)),
      h('p', null, loc(a.summary)),
      h('small', null, icon('clock', 13), ' ', fmt(d.academy.readTime, { n: a.minutes }))))),
    h('p', { class: 'disclaimer' }, icon('info', 15), h('span', null, d.academy.disclaimer)));
}

function sourceButton(s: Source): HTMLElement {
  const host = s.url.replace(/^https:\/\//, '').split('/')[0];
  return h('button', { type: 'button', class: 'source', onclick: () => openUrl(s.url, (m) => toast(m, 'error')) },
    icon('external', 15), h('span', null, h('strong', null, loc(s.label)), h('small', null, host)));
}

function articleView(a: Article): View {
  const d = t();
  const i = articles.indexOf(a);
  const next = articles[i + 1];
  return {
    el: h('div', { class: 'view article', style: `--accent:${a.accent}` },
      h('a', { class: 'back', href: '#/academy/articles' }, '← ', d.academy.title),
      h('article', null,
        h('header', null,
          h('span', { class: 'eyebrow' }, `${d.academy.articles} · ${String(i + 1).padStart(2, '0')}`),
          h('h1', null, loc(a.title)),
          h('p', { class: 'lead' }, loc(a.summary)),
          h('small', { class: 'muted' }, icon('clock', 13), ' ', fmt(d.academy.readTime, { n: a.minutes }))),
        md(loc(a.body)),
        a.sources.length ? h('section', { class: 'article-sources' }, h('h2', null, d.academy.sources), h('div', { class: 'source-list' }, ...a.sources.map(sourceButton))) : null,
        h('p', { class: 'disclaimer' }, icon('info', 15), h('span', null, d.academy.disclaimer)),
        next ? h('a', { class: 'next-article', href: `#/academy/article/${next.id}` }, h('small', null, d.common.next), h('strong', null, loc(next.title)), icon('arrow', 18)) : null)),
  };
}

function glossaryTab(): HTMLElement {
  const d = t();
  const order = lang() === 'cs' ? (['cs', 'en', 'de'] as const) : lang() === 'de' ? (['de', 'cs', 'en'] as const) : (['en', 'cs', 'de'] as const);
  const colName = { cs: d.academy.colCs, en: d.academy.colEn, de: d.academy.colDe };
  const tbody = h('tbody');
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
  };
  render('');
  return h('div', { class: 'glossary' },
    h('label', { class: 'search' }, icon('search', 16),
      h('input', { type: 'search', placeholder: d.academy.search, 'aria-label': d.academy.search, oninput: (e: Event) => render((e.target as HTMLInputElement).value) })),
    h('div', { class: 'table-wrap' }, h('table', { class: 'data glossary-table' },
      h('thead', null, h('tr', null, ...order.map((l) => h('th', { scope: 'col' }, colName[l])))),
      tbody)));
}

function manualsTab(): HTMLElement {
  const d = t();
  const tools = store.info.catalog.tools.filter((x) => x.manual);
  return h('div', null,
    h('p', { class: 'muted' }, d.academy.manualsLead, ' ', d.common.manualLangNote),
    h('div', { class: 'manual-grid' }, ...tools.map((tl) => {
      const notPublic = store.releases[tl.id]?.status?.state === 'notPublic';
      const roles = d.tool as Record<string, { role: string }>;
      return h('article', { class: 'manual-card', style: `--accent:${tl.accent}` },
        h('div', { class: 'tool-top' }, h('span', { class: 'cat big' }, tl.trainCategory), h('div', { class: 'tool-title' }, h('h3', null, tl.name), h('span', { class: 'role' }, roles[tl.id].role))),
        notPublic ? h('span', { class: 'pill small warn' }, icon('lock', 12), d.academy.privateRepo) : null,
        h('div', { class: 'actions' },
          ...(['en', 'cs'] as const).map((l) => {
            const url = manualUrl(tl.id, l);
            return url ? h('button', { class: `btn small${(lang() === 'cs') === (l === 'cs') ? ' primary' : ' ghost'}`, type: 'button', onclick: () => openUrl(url, (m) => toast(m, 'error')) },
              icon('book', 14), l === 'cs' ? d.common.czech : d.common.english) : null;
          })));
    })));
}

function sourcesTab(): HTMLElement {
  const d = t();
  return h('div', null,
    h('p', { class: 'muted' }, d.academy.sourcesLead),
    ...sourceGroups.map((g) => h('section', { class: 'source-group' }, h('h2', { class: 'section-title' }, loc(g.title)), h('div', { class: 'source-list' }, ...g.items.map(sourceButton)))));
}
