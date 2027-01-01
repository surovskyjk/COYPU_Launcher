// Tiny DOM helpers. Text always goes in as text nodes; the only HTML the app inserts is its own bundled
// Markdown (see md()) and its own inline icons (icons.ts).
import { marked } from 'marked';
import { formula, isFormula } from './formula';
import { fold } from './i18n';
import { icon } from './icons';

type Child = Node | string | number | null | undefined | false;
type Handler = (e: never) => void;
type Attrs = Record<string, string | number | boolean | null | undefined | Handler>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v as unknown as EventListener);
      } else if (k === 'style') {
        // Through the CSSOM: the Content Security Policy forbids style attributes
        setStyle(el, String(v));
      } else if (v === true) {
        el.setAttribute(k, '');
      } else {
        el.setAttribute(k, String(v));
      }
    }
  }
  append(el, children);
  return el;
}

/** Apply `prop: value; --custom: value` declarations without creating a style attribute. */
export function setStyle(el: HTMLElement | SVGElement, css: string) {
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':');
    if (i > 0) el.style.setProperty(decl.slice(0, i).trim(), decl.slice(i + 1).trim());
  }
}

/** Characters nobody sees, which can turn a name around (`b[U+202E]xslx.html` looks like `blmth.xlsx`), become visible. */
export const visible = (text: string, mark = '\uFFFD') => text.replace(/[\u061C\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, mark);

export function append(el: Element, children: (Child | Child[])[]) {
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(visible(String(c))) : c);
  }
}

export function clear(el: Element): void {
  el.replaceChildren();
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Raw HTML in the Markdown source is shown as text, never passed through
marked.use({ gfm: true, breaks: false, renderer: { html: (token) => escapeHtml(token.text) } });

/**
 * Render the app's own bundled Markdown. Raw HTML in the source is escaped, links and images are
 * dropped (external pages open only through the allowlisted buttons), so content cannot inject markup.
 */
/** Text of a guide or an article. The articles also have formulas, written as code. */
export function md(source: string, formulas = false): HTMLElement {
  const div = h('div', { class: 'prose' });
  div.innerHTML = marked.parse(source, { async: false }) as string;
  for (const a of Array.from(div.querySelectorAll('a'))) a.replaceWith(...Array.from(a.childNodes));
  for (const img of Array.from(div.querySelectorAll('img'))) img.remove();
  if (formulas) for (const c of div.querySelectorAll('code')) if (isFormula(c.textContent)) c.replaceWith(formula(c.textContent));
  return div;
}

/** Nothing here yet: what is missing, what to do first, and a way to do it. */
export function nothing(title: string, help: string, ...ways: (HTMLElement | null)[]): HTMLElement {
  return h('div', { class: 'empty' }, h('b', null, title), h('span', { class: 'muted' }, help), ways.some(Boolean) ? h('div', { class: 'actions' }, ...ways) : null);
}

/** Out of date is not an error: a dashed edge, a circular arrow and grey words. */
export const late = (text: string) => h('span', { class: 'pill small late' }, icon('outdated', 14), text);

/**
 * Draws a list again and gives the focus back. Installing a tool redraws its row many times a second,
 * and without this whoever works by keyboard would be sent to the start of the page each time.
 * Items are found by their id; when the command itself is gone, the first one of the item takes over.
 */
export function redraw(root: HTMLElement, draw: () => void): void {
  const had = document.activeElement;
  if (!(had instanceof HTMLElement) || had === root || !root.contains(had)) return draw();
  const item = had.closest<HTMLElement>('[id]:not(button, a)');
  const id = item && root.contains(item) ? item.id : null;
  const name = (el: Element) => el.getAttribute('aria-label') ?? el.textContent;
  draw();
  if (had.isConnected) return;
  const now = id ? document.getElementById(id) : root;
  if (!now) return;
  if (id && had.id === id) return now.focus({ preventScroll: true });
  const commands = [...now.querySelectorAll<HTMLElement>('button, a[href], summary, input')];
  (commands.find((el) => name(el) === name(had)) ?? (id ? commands[0] : null))?.focus({ preventScroll: true });
}

/** The keyboard of a list: Tab enters it once, arrows, Home, End and the first letters move, Enter chooses. */
export function listKeys(list: HTMLElement): void {
  const rows = () => [...list.querySelectorAll<HTMLElement>('[role=option]')];
  let typed = '';
  let last = 0;
  list.addEventListener('keydown', (e) => {
    const all = rows();
    const at = all.indexOf(e.target as HTMLElement);
    if (at < 0 || e.ctrlKey || e.altKey || e.metaKey) return;
    let to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined && e.key.length === 1 && e.key !== ' ') {
      typed = e.timeStamp - last < 700 ? typed + e.key : e.key;
      last = e.timeStamp;
      // A second letter may still fit the row that has the focus
      const from = typed.length > 1 ? at : at + 1;
      const hit = all.findIndex((_, i) => fold(all[(from + i) % all.length].querySelector('strong')?.textContent ?? '').startsWith(fold(typed)));
      if (hit >= 0) to = (from + hit) % all.length;
    }
    if (to === undefined) return;
    e.preventDefault();
    all[Math.max(0, Math.min(all.length - 1, to))]?.focus();
  });
  list.addEventListener('focusin', (e) => {
    if ((e.target as HTMLElement).role === 'option') for (const r of rows()) r.tabIndex = r === e.target ? 0 : -1;
  });
}

/** After the rows of a list were drawn: Tab enters it at the chosen row, or at the first one. */
export function listEntry(list: HTMLElement): void {
  const rows = [...list.querySelectorAll<HTMLElement>('[role=option]')];
  const entry = rows.find((r) => r === document.activeElement) ?? rows.find((r) => r.ariaSelected === 'true') ?? rows[0];
  for (const r of rows) r.tabIndex = r === entry ? 0 : -1;
}

/**
 * The attributes of a command that may be unavailable. It keeps its place and can be reached by keyboard,
 * and its tooltip says why it does nothing (COYPU_UI, docs/handoff.md, "Not available").
 */
export function unless(why: string | null, act: () => unknown): Attrs {
  return why === null ? { type: 'button', onclick: act } : { type: 'button', 'aria-disabled': 'true', title: why };
}

/** A modal dialog using <dialog>; resolves with the value of the button pressed (or null on Escape). */
export function modal<T extends string>(opts: {
  title: string;
  body: (Node | string)[];
  /** The main one, the other ways, and last the one that changes nothing. `loss` deletes something, so nothing is filled. */
  buttons: { value: T; label: string; kind?: 'main' | 'loss' }[];
  wide?: boolean;
}): Promise<T | null> {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: `modal${opts.wide ? ' wide' : ''}`, 'aria-labelledby': 'modal-title' });
    const done = (v: T | null) => {
      dlg.close();
      dlg.remove();
      resolve(v);
    };
    dlg.append(
      h('h2', { id: 'modal-title' }, opts.title),
      h('div', { class: 'modal-body' }, ...opts.body),
      h('div', { class: 'modal-actions' }, ...opts.buttons.map((b) => h('button', { class: `btn${b.kind === 'main' ? ' primary' : ''}`, type: 'button', onclick: () => done(b.value) }, b.label))),
    );
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      done(null);
    });
    document.body.append(dlg);
    dlg.showModal();
    // The first field has the focus, or the last button, which changes nothing. When something is lost, always the button.
    const first = opts.buttons.some((b) => b.kind === 'loss') ? null : dlg.querySelector<HTMLElement>('.modal-body :is(input, textarea)');
    (first ?? dlg.querySelector<HTMLElement>('.modal-actions .btn:last-child'))?.focus();
  });
}

/** Closes the dialog around an element, as Esc does. */
export function closeModal(inside: HTMLElement): void {
  inside.closest('dialog')?.dispatchEvent(new Event('cancel', { cancelable: true }));
}
