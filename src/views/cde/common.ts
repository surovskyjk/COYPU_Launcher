// Shared pieces of the CDE views: form fields, a dialog that stays open until its action succeeds,
// dates and state badges.
import { h, icon, toast } from '../../dom';
import { lang, locale, t } from '../../i18n';
import { errorText } from '../../state';
import type { State, Text } from '../../cde/api';
import { textOf } from '../../cde/naming';

let uid = 0;
const nextId = () => `cde-f${++uid}`;

/** A labelled form control; `hint` goes below it and is linked for screen readers. */
export function field(label: string, control: HTMLElement, hint: string | Node | null = null, wide = false): HTMLElement {
  const id = control.id || nextId();
  control.id = id;
  const hintEl = hint ? h('small', { class: 'field-hint', id: `${id}-hint` }, hint) : null;
  if (hintEl) control.setAttribute('aria-describedby', hintEl.id);
  return h('div', { class: `field${wide ? ' wide' : ''}` }, h('label', { for: id }, label), control, hintEl);
}

export function input(value: string, attrs: Record<string, string | number | boolean | null> = {}): HTMLInputElement {
  const el = h('input', { type: 'text', ...attrs, spellcheck: 'false' });
  el.value = value;
  return el;
}

export function textarea(value: string, rows = 3, attrs: Record<string, string | number | boolean | null> = {}): HTMLTextAreaElement {
  const el = h('textarea', { rows, ...attrs });
  el.value = value;
  return el;
}

export function select(value: string, options: [string, string][], attrs: Record<string, string | number | boolean | null> = {}): HTMLSelectElement {
  const el = h('select', attrs, ...options.map(([v, label]) => h('option', { value: v }, label)));
  if (value && !options.some(([v]) => v === value)) el.append(h('option', { value }, value));
  el.value = value;
  return el;
}

export function checkbox(label: string, checked: boolean, help: string | null = null): { el: HTMLElement; input: HTMLInputElement } {
  const box = h('input', { type: 'checkbox', checked });
  return { el: h('label', { class: 'check' }, box, h('span', null, h('span', null, label), help ? h('small', null, help) : null)), input: box };
}

/**
 * A dialog whose primary action may fail: it stays open and shows the error until `onSubmit` resolves
 * to true. Escape and the secondary buttons close it.
 */
export function formDialog(opts: {
  title: string;
  body: (Node | string | null)[];
  submit: string;
  onSubmit: () => Promise<boolean | void>;
  extra?: { label: string; kind?: 'danger' | 'ghost'; onClick: (close: () => void) => void }[];
  wide?: boolean;
  danger?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    const titleId = nextId();
    const dlg = h('dialog', { class: `modal${opts.wide ? ' wide' : ''} cde-dialog`, 'aria-labelledby': titleId });
    const error = h('p', { class: 'form-error', role: 'alert', hidden: true });
    let ok = false;
    const close = () => {
      dlg.close();
      dlg.remove();
      resolve(ok);
    };
    const submitBtn = h('button', { class: `btn ${opts.danger ? 'danger' : 'primary'}`, type: 'submit' }, opts.submit);
    const form = h('form', { method: 'dialog', novalidate: true },
      h('h2', { id: titleId }, opts.title),
      h('div', { class: 'modal-body' }, ...opts.body.filter((b): b is Node | string => b !== null)),
      error,
      h('div', { class: 'modal-actions' },
        ...(opts.extra ?? []).map((x) => h('button', { class: `btn ${x.kind ?? 'ghost'}`, type: 'button', onclick: () => x.onClick(close) }, x.label)),
        h('button', { class: 'btn ghost', type: 'button', onclick: close }, t().common.cancel),
        submitBtn),
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      error.hidden = true;
      try {
        const r = await opts.onSubmit();
        if (r !== false) {
          ok = true;
          close();
        }
      } catch (err) {
        error.textContent = errorText(err);
        error.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    });
    dlg.append(form);
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });
    document.body.append(dlg);
    dlg.showModal();
    (form.querySelector('input, select, textarea') as HTMLElement | null)?.focus();
  });
}

/** Run an action, show its error as a toast; resolves to whether it succeeded. */
export async function attempt(fn: () => Promise<unknown>, okMessage?: string): Promise<boolean> {
  try {
    await fn();
    if (okMessage) toast(okMessage, 'ok');
    return true;
  } catch (e) {
    toast(errorText(e), 'error', 7000);
    return false;
  }
}

export function when(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
}

/** A `YYYY-MM-DD` date (or the date part of a date-time) in the user's format. */
export function day(s: string | null | undefined): string {
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s;
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale(), { day: 'numeric', month: 'numeric', year: 'numeric' });
}

export function stateBadge(s: State): HTMLElement {
  return h('span', { class: `state-badge st-${s}` }, t().cde.statesShort[s]);
}

export function txt(v: Text | undefined): string {
  return textOf(v, lang());
}

export function iconLabel(name: string, label: string, size = 15): (Node | string)[] {
  return [icon(name, size), label];
}

export function tabs<T extends string>(items: [T, string][], active: T, href: (id: T) => string): HTMLElement {
  return h('nav', { class: 'tabs', 'aria-label': t().cde.title },
    ...items.map(([id, label]) => h('a', { href: href(id), class: id === active ? 'active' : null, 'aria-current': id === active ? 'page' : null }, label)));
}

/** Show a report with a list of problems, as a dialog. */
export function reportDialog(title: string, summary: string, problemsTitle: string | null, problems: string[]): Promise<boolean> {
  return formDialog({
    title,
    body: [
      h('p', null, summary),
      problems.length && problemsTitle ? h('p', { class: 'muted' }, problemsTitle) : null,
      problems.length ? h('ul', { class: 'report-list' }, ...problems.slice(0, 200).map((p) => h('li', null, p))) : null,
    ],
    submit: t().common.close,
    onSubmit: async () => true,
  });
}

/** An open project, as the tabs see it. */
export interface Workspace {
  handle: string;
  data: import('../../cde/api').ProjectData;
  /** Reload the project from disk and redraw the current tab */
  refresh(): Promise<void>;
  /** Redraw the current tab from `data` without reloading */
  redraw(): void;
  /** Object URLs made for pictures; revoked when the view closes */
  urls: Set<string>;
}
