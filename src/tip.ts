// Tooltips: after half a second under the pointer, at once with the keyboard focus, Esc hides them
// (COYPU_UI, docs/handoff.md, "Tooltip"). The system draws a title only for the pointer, so the text is taken over here.

const DELAY = 500;
const GAP = 6;

const tip = document.createElement('div');
tip.className = 'tip';
tip.setAttribute('role', 'tooltip');

let owner: HTMLElement | null = null;
let timer = 0;

/** The element that has a tooltip, and its text. The title moves to `data-tip`, so the system does not draw a second one. */
function find(target: EventTarget | null): HTMLElement | null {
  const el = target instanceof Element ? target.closest<HTMLElement>('[title], [data-tip]') : null;
  if (!el || el instanceof SVGElement) return null;
  if (el.title) {
    el.dataset.tip = el.title;
    if (el.title !== el.getAttribute('aria-label')) el.setAttribute('aria-description', el.title);
    el.removeAttribute('title');
  }
  return el.dataset.tip ? el : null;
}

function hide(): void {
  clearTimeout(timer);
  owner = null;
  tip.remove();
}

function show(el: HTMLElement): void {
  clearTimeout(timer);
  if (!el.isConnected) return hide();
  owner = el;
  tip.textContent = el.dataset.tip ?? '';
  // An open dialog covers the page, so the tooltip belongs inside it
  (el.closest('dialog') ?? document.body).append(tip);
  const at = el.getBoundingClientRect();
  const { width, height } = tip.getBoundingClientRect();
  const below = at.bottom + GAP + height <= innerHeight;
  tip.style.left = `${Math.max(GAP, Math.min(innerWidth - width - GAP, at.left + at.width / 2 - width / 2))}px`;
  tip.style.top = `${below ? at.bottom + GAP : Math.max(GAP, at.top - GAP - height)}px`;
}

export function initTips(): void {
  document.addEventListener('pointerover', (e) => {
    const el = find(e.target);
    if (el === owner && el) return;
    hide();
    if (el) timer = window.setTimeout(() => show(el), DELAY);
  });
  document.addEventListener('pointerleave', hide);
  // A command that is not available answers a click with its reason
  document.addEventListener('click', (e) => {
    const el = find(e.target);
    if (el?.getAttribute('aria-disabled') === 'true') show(el);
    else hide();
  }, true);
  document.addEventListener('focusin', (e) => {
    const el = find(e.target);
    if (el && el === e.target && el.matches(':focus-visible, [data-keys] *')) show(el);
    else hide();
  });
  document.addEventListener('focusout', hide);
  document.addEventListener('scroll', hide, true);
  // Esc hides the tooltip first and only then closes the window under it
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !owner) return;
    hide();
    e.preventDefault();
    e.stopPropagation();
  }, true);
}
