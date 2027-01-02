/**
 * Small SVG vocabulary for the planner drawings.
 *
 * Every drawing is built from a string so that the same function can run at
 * build time (the page arrives with a finished drawing) and in the browser
 * (the drawing follows the numbers). Colours live in planner.css.
 */
const n = (value: number) => Math.round(value * 10) / 10;

export const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const rect = (x: number, y: number, w: number, h: number, c: string, r = 0) =>
  `<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}"${r ? ` rx="${n(r)}"` : ''}/>`;

export const line = (x1: number, y1: number, x2: number, y2: number, c: string) =>
  `<path class="${c}" d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}"/>`;

export const circle = (x: number, y: number, r: number, c: string) =>
  `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;

export const ellipse = (x: number, y: number, rx: number, ry: number, c: string) =>
  `<ellipse class="${c}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"/>`;

/** Path data with every number rounded: p`M${x} ${y}L…`. */
export const p = (parts: TemplateStringsArray, ...values: number[]) =>
  parts.reduce((out, part, i) => out + part + (i < values.length ? n(values[i]) : ''), '');

export const path = (d: string, c: string) => `<path class="${c}" d="${d}"/>`;

export type Anchor = 'start' | 'middle' | 'end';

/** Width of every planner drawing in its own units; heights vary. */
export const WIDTH = 420;

/** Inter at 13 units, by group of letters: close enough to know whether a label fits. */
export function textWidth(text: string): number {
  let w = 0;
  for (const c of text) w += /[mwMW¼½¾]/.test(c) ? 11.6 : /[\s.,:ijlI]/.test(c) ? 3.6 : /[tfr()1–-]/.test(c) ? 5.2 : /[A-Z×]/.test(c) ? 9.2 : 8;
  return w;
}

/** A word or a figure. One that would run off the side of the drawing is moved back in. */
export function label(x: number, y: number, text: string, c = 'pl-t', anchor: Anchor = 'middle', width = WIDTH): string {
  const w = textWidth(text);
  const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  const at = x + Math.max(0, 3 - left) - Math.max(0, left + w - width + 3);
  return `<text class="${c}" x="${n(at)}" y="${n(y)}" text-anchor="${anchor}">${escape(text)}</text>`;
}

const TICK = 4;

/** A horizontal dimension: ticks at both ends, the figure sitting in a gap. */
export function dimH(x1: number, x2: number, y: number, text: string, width = WIDTH): string {
  const [a, b] = x1 < x2 ? [x1, x2] : [x2, x1];
  const mid = (a + b) / 2;
  const w = textWidth(text) + 7;
  const fits = b - a >= w + 8;
  const ticks =
    path(p`M${a - TICK} ${y + TICK}L${a + TICK} ${y - TICK}M${b - TICK} ${y + TICK}L${b + TICK} ${y - TICK}`, 'pl-tick');
  return fits
    ? line(a, y, mid - w / 2, y, 'pl-dim') + line(mid + w / 2, y, b, y, 'pl-dim') + ticks + label(mid, y + 4.5, text, 'pl-d', 'middle', width)
    : line(a, y, b, y, 'pl-dim') + ticks + label(mid, y - 8, text, 'pl-d', 'middle', width);
}

/** A vertical dimension. When the gap is too small for the figure it goes to one `side`, or above if there is no room there. */
export function dimV(y1: number, y2: number, x: number, text: string, side: 'left' | 'right' = 'right', width = WIDTH): string {
  const [a, b] = y1 < y2 ? [y1, y2] : [y2, y1];
  const mid = (a + b) / 2;
  const ticks =
    path(p`M${x - TICK} ${a + TICK}L${x + TICK} ${a - TICK}M${x - TICK} ${b + TICK}L${x + TICK} ${b - TICK}`, 'pl-tick');
  if (b - a >= 30) return line(x, a, x, mid - 10, 'pl-dim') + line(x, mid + 10, x, b, 'pl-dim') + ticks + label(x, mid + 4.5, text, 'pl-d', 'middle', width);
  const w = textWidth(text) + 9;
  const beside = side === 'right' ? x + w <= width + 1 : x - w >= -1;
  return line(x, a, x, b, 'pl-dim') + ticks + (beside
    ? label(side === 'right' ? x + 9 : x - 9, mid + 4.5, text, 'pl-d', side === 'right' ? 'start' : 'end', width)
    : label(x, a >= 18 ? a - 8 : b + 17, text, 'pl-d', 'middle', width));
}

/** A door and the floor its swing sweeps, hinged at (x, y). Angles in degrees, clockwise from east. */
export function door(x: number, y: number, r: number, from: number, to: number): string {
  const at = (deg: number): [number, number] => [x + r * Math.cos((deg * Math.PI) / 180), y + r * Math.sin((deg * Math.PI) / 180)];
  const [ax, ay] = at(from);
  const [bx, by] = at(to);
  const sweep = to > from ? 1 : 0;
  return (
    path(p`M${x} ${y}L${ax} ${ay}A${r} ${r} 0 0 ${sweep} ${bx} ${by}Z`, 'pl-swing') +
    path(p`M${x} ${y}L${bx} ${by}`, 'pl-door')
  );
}

/** Someone seen from above, shoulders about 46 cm across. `s` is units per centimeter. */
export const personTop = (x: number, y: number, s: number, turn = 0) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${turn})">` +
  ellipse(0, 0, 23 * s, 13 * s, 'pl-person') +
  circle(0, 0, 9.5 * s, 'pl-head') +
  '</g>';

export interface Fit {
  /** Drawing units per centimeter. */
  s: number;
  w: number;
  h: number;
}

/** The largest scale at which a space of w × h cm fits inside a box. */
export function fit(w: number, h: number, boxW: number, boxH: number): Fit {
  const s = Math.min(boxW / w, boxH / h);
  return { s, w: w * s, h: h * s };
}

export const svg = (height: number, body: string, alt: string, width = WIDTH) =>
  `<svg viewBox="0 0 ${width} ${Math.round(height)}" role="img" aria-label="${escape(alt)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
