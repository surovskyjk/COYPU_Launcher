// The look the person chose: theme, accent and chart colours. The values of each are in src/coypu/coypu.css.
// The theme `auto` follows the operating system, light or dark.
import { store } from './state';

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const EVENT = 'coypu-theme';

/** Set the look on the document; drawings are told only when it really changed. */
export function applyTheme() {
  const { theme = 'auto', accent = 'blue', series = 'calm' } = store.info?.settings ?? {};
  const look = { theme: theme === 'auto' ? (systemDark.matches ? 'dark' : 'light') : theme, accent, series };
  const now = document.documentElement.dataset;
  if (now.theme === look.theme && now.accent === accent && now.series === series) return;
  Object.assign(now, look);
  window.dispatchEvent(new Event(EVENT));
}

systemDark.addEventListener('change', applyTheme);

/** Call `fn` after every change of the look, until it returns false. */
export function onTheme(fn: () => boolean) {
  const listener = () => { if (!fn()) window.removeEventListener(EVENT, listener); };
  window.addEventListener(EVENT, listener);
}

/** The present value of a colour from the stylesheet, for drawing on a canvas. */
export function color(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/** The font of the interface in one of its sizes (`--size-note` and so on), for text on a canvas. */
export function canvasFont(size: 'note' | 'label', weight = 400): string {
  const px = parseFloat(color(`size-${size}`)) * parseFloat(getComputedStyle(document.documentElement).fontSize);
  return `${weight} ${px}px ${color('font-ui')}`;
}
