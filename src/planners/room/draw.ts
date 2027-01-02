/** Draws a room plan. The page and the editor share it, so both always look the same. */
import { circle, dimH, dimV, door as doorArc, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { feet, len, type Unit } from '../units.ts';
import { KINDS, box, swing, type Item, type Opening, type Report, type Room } from './model.ts';

const n = (value: number) => Math.round(value * 10) / 10;

export interface Options {
  unit: Unit;
  /** Width of the drawing in its own units. The editor matches it to the screen, so words stay readable. */
  width?: number;
  /** Tallest it may get. */
  tallest?: number;
  selected?: number;
  /** Adds a wide, unseen strip over the door and the window to take hold of. */
  grips?: boolean;
}

export interface Drawing {
  width: number;
  height: number;
  /** Drawing units per centimeter, and where the room starts. */
  s: number;
  x0: number;
  y0: number;
  under: string;
  window: string;
  door: string;
  over: string;
  items: Array<{ transform: string; className: string; art: string }>;
}

/** One piece of furniture around its own center, back at the top. */
function art(item: Item, s: number): string {
  const kind = KINDS[item.kind];
  const w = item.w * s;
  const d = item.d * s;
  const x = -w / 2;
  const y = -d / 2;
  const cm = (value: number) => value * s;
  switch (kind.art) {
    case 'bed': {
      const pillows = item.w > 125 ? 2 : 1;
      const each = (w - cm(6) * (pillows + 1)) / pillows;
      let out = rect(x, y, w, d, 'pl-key', 3);
      for (let i = 0; i < pillows; i++) out += rect(x + cm(6) + i * (each + cm(6)), y + cm(8), each, cm(36), 'pl-key', cm(8));
      return out + rect(x, y + cm(58), w, d - cm(58), 'pl-soft', 3) + line(x, y + cm(76), x + w, y + cm(76), 'pl-fold');
    }
    case 'sofa': {
      const arm = Math.min(cm(15), w * 0.16);
      const back = Math.min(cm(22), d * 0.3);
      const seats = Math.max(1, Math.round(item.w / 80));
      let out = rect(x, y, w, d, 'pl-soft', cm(7));
      for (let i = 0; i < seats; i++) out += rect(x + arm + (i * (w - 2 * arm)) / seats, y + back, (w - 2 * arm) / seats, d - back - cm(2), 'pl-soft', cm(5));
      return out;
    }
    case 'chair':
      return rect(x, y + d * 0.12, w, d * 0.88, 'pl-soft', cm(7)) + rect(x + w * 0.06, y, w * 0.88, d * 0.17, 'pl-soft', cm(3));
    case 'round':
      return `<ellipse class="pl-wood" rx="${n(w / 2)}" ry="${n(d / 2)}"/>`;
    case 'drawers':
      return rect(x, y, w, d, 'pl-wood', 2) + line(x, y + d - Math.min(cm(6), d * 0.3), x + w, y + d - Math.min(cm(6), d * 0.3), 'pl-leg');
    case 'doors':
      return rect(x, y, w, d, 'pl-wood', 1) + line(x, y + d - cm(7), x + w, y + d - cm(7), 'pl-leg') + line(0, y + d - cm(7), 0, y + d, 'pl-leg');
    case 'shelf': {
      let out = rect(x, y, w, d, 'pl-wood', 1);
      for (let at = cm(9); at < w - 2; at += cm(9)) out += line(x + at, y + d * 0.22, x + at, y + d * 0.78, 'pl-spine');
      return out;
    }
    case 'desk':
      return rect(x, y, w, d, 'pl-wood', 2) + rect(-cm(27), y + cm(12), cm(54), cm(4), 'pl-dark', 1) + rect(-cm(9), y + cm(7), cm(18), cm(5), 'pl-dark', 1);
    case 'tv':
      return rect(x, y, w, d, 'pl-wood', 2) + rect(-w * 0.42, y + d * 0.32, w * 0.84, Math.max(2.5, cm(6)), 'pl-dark', 1);
    case 'kitchen': {
      const sink = Math.min(cm(50), w * 0.26);
      let out = rect(x, y, w, d, 'pl-key', 1) + rect(x + cm(14), y + d * 0.22, sink, d * 0.56, 'pl-glass', cm(5));
      for (const [dx, dy, r] of [[-46, -12, 8], [-22, -12, 6.5], [-46, 12, 6.5], [-22, 12, 8]]) out += circle(w / 2 + cm(dx), cm(dy), cm(r), 'pl-ring');
      return out;
    }
    case 'fridge':
      return rect(x, y, w, d, 'pl-key', 2) + line(x, y + d - cm(8), x + w, y + d - cm(8), 'pl-fold');
    case 'plant': {
      const r = Math.min(w, d) / 2;
      let out = circle(0, 0, r * 0.55, 'pl-pot');
      for (let i = 0; i < 6; i++) out += circle(Math.cos((i * Math.PI) / 3) * r * 0.58, Math.sin((i * Math.PI) / 3) * r * 0.58, r * 0.42, 'pl-leaf');
      return out;
    }
    case 'rug':
      return rect(x, y, w, d, 'pl-rug', 1) + rect(x + cm(7), y + cm(7), w - cm(14), d - cm(14), 'pl-rug-in');
    case 'block':
      return rect(x, y, w, d, 'pl-block') + path(p`M${x} ${y + d}H${x + w}V${y}H${x}Z`, 'pl-partition') + rect(-cm(38), y + d - 3, cm(76), 6, 'pl-gap') + line(-cm(38), y + d, cm(38), y + d, 'pl-door');
    case 'curtain': {
      const waves = Math.max(4, Math.round(item.w / 14));
      const step = w / waves;
      let d2 = `M${n(x)} 0`;
      for (let i = 0; i < waves; i++) d2 += `q${n(step / 2)} ${i % 2 ? 5 : -5} ${n(step)} 0`;
      return path(d2, 'pl-curtain');
    }
    default:
      return rect(x, y, w, d, 'pl-wood', 3);
  }
}

/** The name, kept level whichever way the piece is turned, and left out when it does not fit. */
function caption(item: Item, s: number): string {
  const text = KINDS[item.kind].short;
  if (!text) return '';
  const b = box(item);
  const long = text.length * 6.4 + 6;
  const level = b.w * s >= long && b.h * s >= 13;
  const upright = b.h * s >= long && b.w * s >= 13;
  if (!level && !upright) return '';
  const kind = KINDS[item.kind];
  // Beds and rugs are named where nothing else is drawn.
  const drop = kind.art === 'bed' ? item.d * s * 0.16 : kind.art === 'rug' ? (item.d / 2) * s - 11 : 0;
  const spin = -item.turn + (level ? 0 : -90);
  return `<text class="pl-name" transform="translate(0 ${n(drop)}) rotate(${spin})" y="4" text-anchor="middle">${text}</text>`;
}

/** Where an opening sits on the outside of the walls. */
function hole(x0: number, y0: number, room: Room, s: number, { side, at, size }: Opening, thick: number, c: string): string {
  const along = at * s;
  if (side === 'n') return rect(x0 + along, y0 - thick, size * s, thick, c);
  if (side === 's') return rect(x0 + along, y0 + room.d * s, size * s, thick, c);
  if (side === 'w') return rect(x0 - thick, y0 + along, thick, size * s, c);
  return rect(x0 + room.w * s, y0 + along, thick, size * s, c);
}

/** The strip a finger can take hold of: the opening itself is only as thick as the wall. */
function grip(x0: number, y0: number, room: Room, s: number, { side, at, size }: Opening): string {
  const reach = 15;
  const along = at * s;
  const edge = side === 's' ? y0 + room.d * s : side === 'n' ? y0 : side === 'w' ? x0 : x0 + room.w * s;
  return side === 'n' || side === 's'
    ? rect(x0 + along, edge - reach, size * s, 2 * reach, 'pl-grip', 4)
    : rect(edge - reach, y0 + along, 2 * reach, size * s, 'pl-grip', 4);
}

/** Feet and inches read better than 146 in once it is a whole room. */
const roomSize = (cm: number, unit: Unit) => (unit === 'cm' ? len(cm, unit) : feet(cm));

export function drawRoom(room: Room, report: Report, { unit, width = WIDTH, tallest = width * 1.12, selected, grips }: Options): Drawing {
  const WALL = 7;
  const left = 62;
  const top = WALL + 7;
  const s = Math.min((width - left - WALL - 12) / room.w, tallest / room.d);
  const w = room.w * s;
  const d = room.d * s;
  const x0 = left + Math.max(0, (width - left - WALL - 12 - w) / 2 - 12);
  const y0 = top;

  let under = rect(x0 - WALL, y0 - WALL, w + 2 * WALL, d + 2 * WALL, 'pl-wall') + rect(x0, y0, w, d, 'pl-floor');
  // The middle line of every route, drawn as thick as a person is wide.
  if (report.path) under += `<path class="pl-walk" transform="translate(${n(x0)} ${n(y0)}) scale(${s.toFixed(4)})" stroke-width="${n(report.wide - 4)}" d="${report.path}"/>`;
  const pane = room.window ? hole(x0, y0, room, s, room.window, WALL, 'pl-window') + (grips ? grip(x0, y0, room, s, room.window) : '') : '';

  const flagged = new Map<number, string>();
  for (const issue of [...report.issues].reverse()) for (const i of issue.items) flagged.set(i, issue.level);
  const items = room.items.map((item, i) => {
    const b = box(item);
    return {
      transform: `translate(${n(x0 + (b.x + b.w / 2) * s)} ${n(y0 + (b.y + b.h / 2) * s)}) rotate(${item.turn})`,
      className: ['pl-item', KINDS[item.kind].flat && 'is-flat', flagged.has(i) && `is-${flagged.get(i)}`, i === selected && 'is-selected'].filter(Boolean).join(' '),
      art: art(item, s) + `<rect class="pl-outline" x="${n((-item.w / 2) * s - 2)}" y="${n((-item.d / 2) * s - 2)}" width="${n(item.w * s + 4)}" height="${n(item.d * s + 4)}" rx="4"/>` + caption(item, s),
    };
  });

  const { door } = room;
  let doorway = hole(x0, y0, room, s, door, WALL, 'pl-gap');
  const hinge = swing(room, door);
  const r = door.size * s;
  const hx = x0 + hinge.x * s;
  const hy = y0 + hinge.y * s;
  const along = door.hinge === 'start' ? 1 : -1;
  // Shut, the door lies along the wall; open, it stands square to it, inside or outside.
  const shut = door.side === 'n' || door.side === 's' ? (along === 1 ? 0 : 180) : along === 1 ? 90 : 270;
  const inward = { n: 90, s: 270, w: 0, e: 180 }[door.side];
  let open = door.opens === 'in' ? inward : (inward + 180) % 360;
  if (open - shut > 180) open -= 360;
  if (shut - open > 180) open += 360;
  if (door.opens === 'in') doorway += doorArc(hx, hy, r, shut, open);
  else doorway += line(hx, hy, hx + r * Math.cos((shut * Math.PI) / 180), hy + r * Math.sin((shut * Math.PI) / 180), 'pl-door');

  if (grips) doorway += grip(x0, y0, room, s, door);

  let over = dimV(y0, y0 + d, x0 - WALL - 30, roomSize(room.d, unit), 'left', width);
  over += dimH(x0, x0 + w, y0 + d + WALL + 20, roomSize(room.w, unit), width);
  return { width, height: y0 + d + WALL + 34, s, x0, y0, under, window: pane, door: doorway, over, items };
}

/** The whole plan as one picture, for pages without the editor. */
export function roomSvg(room: Room, report: Report, alt: string, options: Options): string {
  const plan = drawRoom(room, report, options);
  const order = plan.items.map((item, i) => ({ item, flat: KINDS[room.items[i].kind].flat }));
  const group = ({ item }: (typeof order)[number]) => `<g class="${item.className}" transform="${item.transform}">${item.art}</g>`;
  const body = plan.under + plan.window + order.filter((o) => o.flat).map(group).join('') + order.filter((o) => !o.flat).map(group).join('') + plan.door + plan.over;
  return svg(plan.height, body, alt, plan.width);
}
