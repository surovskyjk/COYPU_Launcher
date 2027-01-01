// Tiny DOM helpers. Text always goes in as text nodes; the only HTML the app inserts is its own bundled
// Markdown (see md()) and its own inline icons (icons.ts).
import { marked } from 'marked';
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
export function md(source: string): HTMLElement {
  const div = h('div', { class: 'prose' });
  div.innerHTML = marked.parse(source, { async: false }) as string;
  for (const a of Array.from(div.querySelectorAll('a'))) a.replaceWith(...Array.from(a.childNodes));
  for (const img of Array.from(div.querySelectorAll('img'))) img.remove();
  return div;
}

let toastHost: HTMLElement | null = null;

export function toast(message: string, kind: 'info' | 'ok' | 'error' = 'info', ms = 4200) {
  if (!toastHost) {
    toastHost = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(toastHost);
  }
  const el = h('div', { class: `toast toast-${kind}` }, icon(kind, 16), h('span', null, message));
  toastHost.append(el);
  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 300);
  }, ms);
}

/**
 * Draws a list again and gives the focus back. Installing a tool redraws its row many times a second,
 * and without this whoever works by keyboard would be sent to the start of the page each time.
 * Items are found by their id; when the command itself is gone, the first one of the item takes over.
 */
export function redraw(root: HTMLElement, draw: () => void): void {
  const had = document.activeElement;
  const item = had instanceof HTMLElement && root.contains(had) ? had.closest<HTMLElement>('[id]:not(button)') : null;
  const commands = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('button, a[href], summary')];
  const name = (el: Element) => el.getAttribute('aria-label') ?? el.textContent;
  draw();
  if (!item || had?.isConnected) return;
  const now = document.getElementById(item.id);
  if (!now) return;
  if (had === item) return now.focus({ preventScroll: true });
  const same = commands(now);
  (same.find((el) => name(el) === name(had!)) ?? same[0] ?? now).focus({ preventScroll: true });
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
  buttons: { value: T; label: string; kind?: 'primary' | 'danger' | 'ghost' }[];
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
      h('div', { class: 'modal-actions' }, ...opts.buttons.map((b) => h('button', { class: `btn ${b.kind ?? 'ghost'}`, type: 'button', onclick: () => done(b.value) }, b.label))),
    );
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      done(null);
    });
    document.body.append(dlg);
    dlg.showModal();
  });
}
