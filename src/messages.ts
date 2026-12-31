// What the launcher says. Work and success stand in the status bar; a failure stays above the content until somebody closes
// it or leaves the screen (COYPU_UI, docs/principles.md and docs/handoff.md, "Saving").
import { h } from './dom';
import { t } from './i18n';
import { icon } from './icons';

let said = '';
let timer = 0;
const work: string[] = [];
let changed = () => {};

/** The place for failures, and the words for people who listen. Made once, so both outlive a change of the language. */
let parts: { failures: HTMLElement; spoken: HTMLElement } | null = null;
export function messageParts() {
  return (parts ??= { failures: h('div', { class: 'failures', role: 'alert' }), spoken: h('p', { class: 'sr-only', role: 'status' }) });
}

/** What the status bar shows first now: work that runs, or what has just been done. */
export const statusText = (): string | null => work.at(-1) ?? (said || null);

export function onStatus(fn: () => void): void {
  changed = fn;
}

function update(): void {
  messageParts().spoken.textContent = statusText() ?? '';
  changed();
}

/** Something was done. */
export function say(text: string): void {
  said = text;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    said = '';
    update();
  }, Math.max(4000, text.length * 80));
  update();
}

/** Work that may take a while. What ends within a quarter of a second is not worth a word. */
export async function during<T>(text: string, job: Promise<T>): Promise<T> {
  const wait = window.setTimeout(() => {
    work.push(text);
    update();
  }, 250);
  try {
    return await job;
  } finally {
    clearTimeout(wait);
    const at = work.indexOf(text);
    if (at >= 0) work.splice(at, 1);
    update();
  }
}

/** A message about something that did not work, with a way to go on when there is one. */
export function failure(text: string, ...ways: (HTMLElement | null)[]): HTMLElement {
  return h('div', { class: 'message error' }, icon('error', 16), h('div', { class: 'grow' }, h('p', null, text), ways.some(Boolean) ? h('div', { class: 'actions' }, ...ways) : null));
}

/** Something did not work. The words come from `errorText`, which says what to do next. */
export function fail(text: string): void {
  const dialog = document.querySelector<HTMLElement>('dialog[open]');
  const host = dialog ?? messageParts().failures;
  for (const old of host.querySelectorAll<HTMLElement>('.message.failed')) if (old.dataset.text === text) old.remove();
  const el = failure(text);
  el.classList.add('failed');
  el.dataset.text = text;
  el.append(h('button', { class: 'icon-btn', type: 'button', 'aria-label': t().common.close, title: t().common.close, onclick: () => el.remove() }, icon('close', 16)));
  // A dialog covers the page, so its own failure stands above its buttons
  if (dialog) dialog.querySelector('.modal-actions')?.before(el);
  else host.append(el);
  while (host.querySelectorAll('.message.failed').length > 3) host.querySelector('.message.failed')?.remove();
}

export function clearFailures(): void {
  messageParts().failures.replaceChildren();
}
