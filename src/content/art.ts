// The COYPU family: one app icon per tool and one mascot per tool, drawn by the project's author.
// TrackDesignUtility has no artwork of its own yet and gets a plain monogram tile.
import launcherIcon from '../assets/icons/launcher.webp';
import feederIcon from '../assets/icons/feeder.webp';
import coypuIcon from '../assets/icons/coypu.webp';
import kartoIcon from '../assets/icons/karto.webp';
import builderIcon from '../assets/icons/builder.webp';
import designerIcon from '../assets/icons/designer.webp';
import feederMascot from '../assets/mascots/feeder.webp';
import coypuMascot from '../assets/mascots/coypu.webp';
import kartoMascot from '../assets/mascots/karto.webp';
import builderMascot from '../assets/mascots/builder.webp';
import designerMascot from '../assets/mascots/designer.webp';
import { h } from '../dom';

export const LAUNCHER_ICON = launcherIcon;

const ICONS: Record<string, string> = {
  feeder: feederIcon,
  coypu: coypuIcon,
  karto: kartoIcon,
  builder: builderIcon,
  designer: designerIcon,
};

const MASCOTS: Record<string, string> = {
  feeder: feederMascot,
  coypu: coypuMascot,
  karto: kartoMascot,
  builder: builderMascot,
  designer: designerMascot,
};

/** Tools in the order the mascots line up (the chain, then the planned Designer). */
export const MASCOT_ORDER = ['feeder', 'coypu', 'karto', 'builder', 'designer'] as const;

export function hasMascot(id: string): boolean {
  return id in MASCOTS;
}

/** A tool's app icon. Decorative: the tool's name is always printed next to it. */
export function toolIcon(id: string, size: number, monogram = ''): HTMLElement {
  const src = ICONS[id];
  if (src) return h('img', { class: 'tool-icon', src, alt: '', width: size, height: size, draggable: 'false', decoding: 'async' });
  return h('span', { class: 'tool-icon monogram', 'aria-hidden': 'true', style: `--s:${size}px` }, monogram || id.slice(0, 3).toUpperCase());
}

/** A tool's mascot. `alt` is empty when the figure only decorates text that names the tool. */
export function mascot(id: string, height: number, alt = ''): HTMLElement | null {
  const src = MASCOTS[id];
  return src ? h('img', { class: 'mascot', src, alt, height, draggable: 'false', decoding: 'async', loading: 'lazy' }) : null;
}
