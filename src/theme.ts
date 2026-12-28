// Light and dark theme. `auto` follows the operating system, as COYPU does; the settings can override it.
import { store } from './state';

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const EVENT = 'coypu-theme';

export function isDark(): boolean {
  const mode = store.info?.settings.theme ?? 'auto';
  return mode === 'auto' ? systemDark.matches : mode === 'dark';
}

/** Set the theme on the document; drawings are told only when it really changed. */
export function applyTheme() {
  const theme = isDark() ? 'dark' : 'light';
  if (document.documentElement.dataset.theme === theme) return;
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(EVENT));
}

systemDark.addEventListener('change', applyTheme);

/** Call `fn` after every change of the theme, until it returns false. */
export function onTheme(fn: () => boolean) {
  const listener = () => { if (!fn()) window.removeEventListener(EVENT, listener); };
  window.addEventListener(EVENT, listener);
}

/** The present value of a colour from the stylesheet, for drawing on a canvas. */
export function color(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/** The interface font, for text on a canvas. */
export const canvasFont = (size: number, weight = 400) => `${weight} ${size}px ${color('font')}`;
