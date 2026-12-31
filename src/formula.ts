// Formulas in the articles: symbols in italics, numbers, units and functions upright (COYPU_UI, docs/language.md).

/** A piece of code in an article is a formula, or it is a name from a file such as `railway=halt` or `CoordGeom`. */
export function isFormula(s: string): boolean {
  return /^\p{L}(_\p{L}+|[₁₂])?$/u.test(s) || /[√²·]| [=≈+] |− ?\p{L}|^\d\/\p{L}$|\p{L} \/ |^\p{L}(_\p{L})?\(\p{L}\)/u.test(s);
}

export type Piece = [kind: 'symbol' | 'index' | 'text', text: string];

/** Splits a formula: symbols, their indices, and everything that stands upright. */
export function pieces(s: string): Piece[] {
  const out: Piece[] = [];
  const add = (kind: Piece[0], text: string) => {
    const last = out.at(-1);
    if (last && kind === 'text' && last[0] === 'text') last[1] += text;
    else if (text) out.push([kind, text]);
  };
  // A unit stands after a number; sin and tan are words
  const parts = /(\d\s(?:km\/h|m\/s²|mm|m)(?![\p{L}]))|\b(sin|cos|tan)\b|(\p{L}+)(?:_(\p{L}+))?|([^\p{L}])/gu;
  for (const [, unit, word, symbol, index, other] of s.matchAll(parts)) {
    if (symbol) {
      add('symbol', symbol);
      add('index', index ?? '');
    } else add('text', unit ?? word ?? other);
  }
  return out;
}

export function formula(s: string): HTMLElement {
  const el = document.createElement('span');
  // A long formula may break at a space, a short one stays on one line
  el.className = s.length > 26 ? 'formula' : 'formula short';
  for (const [kind, text] of pieces(s)) {
    if (kind === 'text') el.append(text);
    else el.append(Object.assign(document.createElement(kind === 'symbol' ? 'i' : 'sub'), { textContent: text }));
  }
  return el;
}
