// The icons, the signs of a state and the badges of the tools, all from the COYPU design manual (src/coypu).
import academy from './coypu/icons/academy.svg?raw';
import add from './coypu/icons/add.svg?raw';
import alignment from './coypu/icons/alignment.svg?raw';
import check from './coypu/icons/check.svg?raw';
import close from './coypu/icons/close.svg?raw';
import copy from './coypu/icons/copy.svg?raw';
import del from './coypu/icons/delete.svg?raw';
import down from './coypu/icons/down.svg?raw';
import edit from './coypu/icons/edit.svg?raw';
import exportIcon from './coypu/icons/export.svg?raw';
import file from './coypu/icons/file.svg?raw';
import fitIcon from './coypu/icons/fit.svg?raw';
import guide from './coypu/icons/guide.svg?raw';
import help from './coypu/icons/help.svg?raw';
import home from './coypu/icons/home.svg?raw';
import importIcon from './coypu/icons/import.svg?raw';
import layers from './coypu/icons/layers.svg?raw';
import link from './coypu/icons/link.svg?raw';
import model from './coypu/icons/model.svg?raw';
import open from './coypu/icons/open.svg?raw';
import play from './coypu/icons/play.svg?raw';
import project from './coypu/icons/project.svg?raw';
import remove from './coypu/icons/remove.svg?raw';
import right from './coypu/icons/right.svg?raw';
import search from './coypu/icons/search.svg?raw';
import settings from './coypu/icons/settings.svg?raw';
import tools from './coypu/icons/tools.svg?raw';
import done from './coypu/signs/done.svg?raw';
import error from './coypu/signs/error.svg?raw';
import ok from './coypu/signs/ok.svg?raw';
import outdated from './coypu/signs/outdated.svg?raw';
import waiting from './coypu/signs/waiting.svg?raw';
import warning from './coypu/signs/warning.svg?raw';
import builder16 from './coypu/logo/icon-16/builder.svg';
import cadastre16 from './coypu/logo/icon-16/cadastre.svg';
import designer16 from './coypu/logo/icon-16/designer.svg';
import feeder16 from './coypu/logo/icon-16/feeder.svg';
import karto16 from './coypu/logo/icon-16/karto.svg';
import speed16 from './coypu/logo/icon-16/speed.svg';
import builder24 from './coypu/logo/icon-small/builder.svg';
import cadastre24 from './coypu/logo/icon-small/cadastre.svg';
import designer24 from './coypu/logo/icon-small/designer.svg';
import feeder24 from './coypu/logo/icon-small/feeder.svg';
import karto24 from './coypu/logo/icon-small/karto.svg';
import speed24 from './coypu/logo/icon-small/speed.svg';
import logoLight from './coypu/logo/icon-window/launcher.svg';
import logoDark from './coypu/logo/icon-window-on-dark/launcher.svg';
import headLight from './coypu/logo/mark/head.svg';
import headDark from './coypu/logo/mark/head-on-dark.svg';

/** Icons the manual does not have yet, drawn by its rules: a grid of 24, a line of 1.75 with round ends */
const own = (path: string) => `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`;

const ICONS = {
  academy, add, alignment, check, close, copy, delete: del, down, edit, export: exportIcon, file, fit: fitIcon, guide, help, home,
  import: importIcon, layers, link, model, open, play, project, remove, right, search, settings, tools,
  code: own('M8 7l-5 5 5 5M16 7l5 5-5 5'),
  info: own('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16v-5M12 8h.01'),
  lock: own('M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4'),
  map: own('M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'),
  refresh: own('M20 11a8 8 0 0 0-14.8-4M4 4v4h4M4 13a8 8 0 0 0 14.8 4M20 20v-4h-4'),
  verify: own('M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4'),
};

/** Filled shapes on a grid of 16, always beside the words they belong to */
const SIGNS = { done, error, ok, outdated, waiting, warning };

export type IconName = keyof typeof ICONS | keyof typeof SIGNS;

export function icon(name: IconName, size = 18): SVGSVGElement {
  const template = document.createElement('template');
  template.innerHTML = name in SIGNS ? SIGNS[name as keyof typeof SIGNS] : ICONS[name as keyof typeof ICONS];
  const svg = template.content.firstElementChild as SVGSVGElement;
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  if (name in SIGNS) {
    svg.setAttribute('class', 'icon sign');
    // A sign keeps its 16 px and stands in the middle of a bigger icon
    const edge = Math.max(0, size - 16) / 2;
    svg.setAttribute('viewBox', `${-edge} ${-edge} ${16 + 2 * edge} ${16 + 2 * edge}`);
  } else {
    svg.setAttribute('class', size > 16 ? 'icon' : 'icon small');
  }
  return svg;
}

/** The badge of each tool, by its id in the catalogue: the simplest drawing at 16 px, the one for lists at 24 and 32 px */
const BADGES: Record<string, { 16: string; 24: string }> = {
  feeder: { 16: feeder16, 24: feeder24 },
  coypu: { 16: speed16, 24: speed24 },
  karto: { 16: karto16, 24: karto24 },
  builder: { 16: builder16, 24: builder24 },
  designer: { 16: designer16, 24: designer24 },
  tdu: { 16: cadastre16, 24: cadastre24 },
};

/** The badge of a tool. Its name always stands beside it, so a reader hears only the name. */
export function badge(toolId: string, size: 16 | 24 | 32): HTMLImageElement {
  const img = document.createElement('img');
  img.src = BADGES[toolId][size === 16 ? 16 : 24];
  img.alt = '';
  img.width = img.height = size;
  img.className = 'badge';
  return img;
}

/** The badge of the Launcher in its two drawings; the stylesheet shows the one for the theme. */
export const logo = (size: number) => twoDrawings(logoLight, logoDark, size);

/** The head of the coypu, with the orange teeth. It belongs only to the About screen. */
export const head = (size: number) => twoDrawings(headLight, headDark, size);

function twoDrawings(light: string, dark: string, size: number): HTMLElement {
  const box = document.createElement('span');
  box.className = 'logo';
  for (const [src, name] of [[light, 'on-light'], [dark, 'on-dark']]) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.width = img.height = size;
    img.className = name;
    box.append(img);
  }
  return box;
}
