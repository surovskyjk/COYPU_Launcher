// The search field above the map: projects, lines and stations in one list, for the keyboard as much as for the mouse.
import { clear, h } from './dom';
import { fold, t } from './i18n';
import { icon } from './icons';
import { fit, lineName, search, type Place } from './railway';

export interface SearchHandlers {
  projects(): { id: string; name: string }[];
  onProject(id: string): void;
  onLine(line: number): void;
  onPlace(place: Place): void;
}

/** A narrow window has no room for the whole sentence; readers get it in every window */
const narrow = window.matchMedia('(max-width: 1199px)');
const hint = () => (narrow.matches ? t().home.searchShort : t().home.search);
narrow.addEventListener('change', () => document.querySelector<HTMLInputElement>('.find input')?.setAttribute('placeholder', hint()));

export function searchField(on: SearchHandlers): HTMLElement {
  const d = t().home;
  const list = h('ul', { class: 'menu', id: 'map-found', role: 'listbox', 'aria-label': d.search, hidden: true });
  const status = h('span', { class: 'sr-only', role: 'status' });
  let choices: { el: HTMLElement; choose: () => void }[] = [];
  let current = -1;

  const mark = (i: number) => {
    choices[current]?.el.setAttribute('aria-selected', 'false');
    current = i;
    const el = choices[i]?.el;
    el?.setAttribute('aria-selected', 'true');
    el?.scrollIntoView({ block: 'nearest' });
    if (el) input.setAttribute('aria-activedescendant', el.id);
    else input.removeAttribute('aria-activedescendant');
  };
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    current = -1;
  };
  const choose = (i: number) => {
    const c = choices[i];
    if (!c) return;
    input.value = '';
    close();
    c.choose();
  };

  const render = () => {
    clear(list);
    choices = [];
    current = -1;
    const q = input.value.trim();
    if (!q) return close();
    const found = search(q);
    const projects = on.projects().filter((p) => fit(p.name, fold(q)) >= 0).slice(0, 5);
    const group = (title: string, rows: { name: string; note?: string; choose: () => void }[]) => {
      if (!rows.length) return;
      list.append(h('li', { class: 'group', role: 'presentation' }, title), ...rows.map((r) => {
        const i = choices.length;
        const el = h('li', { id: `map-found-${i}`, role: 'option', 'aria-selected': 'false', onpointermove: () => { if (current !== i) mark(i); }, onclick: () => choose(i) },
          h('span', null, r.name), r.note ? h('small', null, r.note) : null);
        choices.push({ el, choose: r.choose });
        return el;
      }));
    };
    group(d.foundProjects, projects.map((p) => ({ name: p.name, choose: () => on.onProject(p.id) })));
    group(d.foundLines, found.lines.map((l) => ({ name: lineName(l), choose: () => on.onLine(l) })));
    group(d.foundStations, found.places.map(({ place, halt }) => ({ name: place[0], note: halt ? d.halt : d.station, choose: () => on.onPlace(place) })));
    if (!choices.length) list.append(h('li', { class: 'group', role: 'presentation' }, d.foundNothing));
    status.textContent = choices.length ? '' : d.foundNothing;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  const input = h('input', {
    class: 'input', type: 'text', role: 'combobox', placeholder: hint(), 'aria-label': d.search, 'aria-expanded': 'false', 'aria-controls': 'map-found', 'aria-autocomplete': 'list',
    autocomplete: 'off', spellcheck: 'false',
    oninput: render,
    onfocus: () => { if (input.value.trim() && list.hidden) render(); },
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) return render();
        const n = choices.length;
        if (n) mark(e.key === 'ArrowDown' ? (current + 1) % n : (current <= 0 ? n : current) - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!list.hidden) choose(Math.max(0, current));
      } else if (e.key === 'Escape' && input.value) {
        e.preventDefault();
        input.value = '';
        close();
      }
    },
  });
  // The mouse goes down on a choice before the field loses the focus
  list.addEventListener('pointerdown', (e) => e.preventDefault());
  return h('div', { class: 'find', onfocusout: close }, icon('search', 16), input, list, status);
}
