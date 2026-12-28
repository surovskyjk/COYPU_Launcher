// Tiny DOM helpers. Text always goes in as text nodes; the only HTML the app inserts is its own bundled
// Markdown (see md()) and its own inline icons.
import { marked } from 'marked';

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

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Inline icons (24×24, stroke). Paths are constants of this file. */
const ICONS: Record<string, string> = {
  tools: 'M4 7h16M4 12h16M4 17h10M17 15l2 2 3-4',
  files: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  guides: 'M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h12M8 7h6',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7.5 19.7l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 14H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.3 7.5l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.6V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z',
  play: 'M7 4v16l13-8z',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  refresh: 'M20 11a8 8 0 0 0-14.8-4M4 4v4h4M4 13a8 8 0 0 0 14.8 4M20 20v-4h-4',
  folder: 'M3 6h6l2 2h10v11H3z',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6 6 18',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  upload: 'M12 21V9M7 14l5-5 5 5M4 3h16',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-5M12 8h.01',
  warn: 'M12 3 2 21h20zM12 10v5M12 18h.01',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  book: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  // the tools, by what they work on: points and an alignment, a speed profile, a map, a model, layers under a track, parcels
  feeder: 'M5.5 19a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM21.5 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM5 17.8l4-5.3 6 1 4.2-7.3',
  coypu: 'M4 4v16h16M7 17l3-8h5l3 8',
  karto: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  builder: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  designer: 'M3 9h18M3 14h18M3 19h18M8 9V5M16 9V5M6 5h12',
  tdu: 'M4 4h16v16H4zM4 11h9M13 4v16M13 14h7',
};

export function icon(name: keyof typeof ICONS | string, size = 18): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'icon');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICONS[name] ?? ICONS.info);
  svg.append(path);
  return svg;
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
  const el = h('div', { class: `toast toast-${kind}` }, icon(kind === 'ok' ? 'check' : kind === 'error' ? 'warn' : 'info', 16), h('span', null, message));
  toastHost.append(el);
  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 300);
  }, ms);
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
