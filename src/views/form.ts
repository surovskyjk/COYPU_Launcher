// A dialog with a form: stays open until the work succeeds, and shows an error where the user is looking.
import { clear, h } from '../dom';
import { t } from '../i18n';
import { icon } from '../icons';
import { errorText } from '../state';

export interface Field { el: HTMLElement; input: HTMLInputElement | HTMLTextAreaElement; value(): string }

let nextId = 0;

export function field(label: string, opts: {
  value?: string; help?: string; max?: number; multiline?: boolean; required?: boolean; suggestions?: string[] | [string, string][]; mono?: boolean; fixed?: boolean; type?: 'text' | 'date'; onInput?: (v: string) => void;
} = {}): Field {
  const id = `f${++nextId}`;
  const attrs = {
    id, maxlength: opts.max ?? 200, required: opts.required, readonly: opts.fixed, class: opts.mono ? 'mono' : null, spellcheck: opts.mono ? 'false' : null,
    'aria-describedby': opts.help ? `${id}-help` : null, oninput: () => opts.onInput?.(input.value),
  };
  const input: HTMLInputElement | HTMLTextAreaElement = opts.multiline
    ? h('textarea', { ...attrs, rows: 3 })
    : h('input', { ...attrs, type: opts.type ?? 'text', autocomplete: 'off', list: opts.suggestions?.length ? `${id}-list` : null });
  input.value = opts.value ?? '';
  const el = h('div', { class: 'field' },
    h('label', { for: id }, label, opts.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
    input,
    opts.suggestions?.length
      ? h('datalist', { id: `${id}-list` }, ...opts.suggestions.map((s) => (typeof s === 'string' ? h('option', { value: s }) : h('option', { value: s[0] }, s[1]))))
      : null,
    opts.help ? h('small', { id: `${id}-help`, class: 'muted' }, opts.help) : null);
  return { el, input, value: () => input.value };
}

/** Resolves to true when `submit` succeeded, to false when the user cancelled. */
export function formDialog(opts: {
  title: string;
  body: (Node | null)[];
  submitLabel: string;
  submit: () => Promise<void>;
  /** Called after a failed attempt, for example to show new findings */
  failed?: (e: unknown) => void;
  wide?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    const id = `form-title-${++nextId}`;
    const error = h('div', { class: 'form-error', role: 'alert' });
    const busyText = h('span', { class: 'busy', role: 'status' });
    const ok = h('button', { class: 'btn primary', type: 'submit' }, opts.submitLabel);
    const cancel = h('button', { class: 'btn', type: 'button', onclick: () => done(false) }, t().common.cancel);
    let busy = false;
    // Both buttons keep the focus while the work runs; they only do nothing
    const working = (on: boolean) => {
      busy = on;
      busyText.textContent = on ? t().common.working : '';
      for (const b of [ok, cancel]) b.setAttribute('aria-disabled', String(on));
    };
    const done = (v: boolean) => {
      if (busy) return;
      dlg.close();
      dlg.remove();
      resolve(v);
    };
    const form = h('form', {
      novalidate: true,
      onsubmit: async (e: Event) => {
        e.preventDefault();
        if (busy) return;
        clear(error);
        const missing = Array.from(form.querySelectorAll<HTMLInputElement>('[required]')).find((i) => !i.value.trim());
        if (missing) {
          error.append(icon('error', 16), h('span', null, t().errors.text_missing));
          missing.focus();
          return;
        }
        working(true);
        try {
          await opts.submit();
          working(false);
          done(true);
        } catch (err) {
          working(false);
          error.append(icon('error', 16), h('span', null, errorText(err)));
          opts.failed?.(err);
        }
      },
    }, h('div', { class: 'modal-body' }, ...opts.body), error, h('div', { class: 'modal-actions' }, busyText, ok, cancel));
    const dlg = h('dialog', { class: `modal form${opts.wide ? ' wide' : ''}`, 'aria-labelledby': id }, h('h2', { id }, opts.title), form);
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      done(false);
    });
    document.body.append(dlg);
    dlg.showModal();
    form.querySelector<HTMLElement>('input:not([readonly]), textarea')?.focus();
  });
}
