/**
 * A room seen from above, in centimeters from its top left corner.
 *
 * Plain arithmetic with no drawing in it: the same code checks the plans in
 * the guides at build time, answers in the browser and runs in the tests.
 */
import type { Pair, Tone } from '../types.ts';
import { len, rule, type Unit } from '../units.ts';

export type Side = 'n' | 'e' | 's' | 'w';
export type Turn = 0 | 90 | 180 | 270;

export interface Opening {
  side: Side;
  /** From the left end of a top or bottom wall, or the top end of a side wall. */
  at: number;
  size: number;
}
export interface Door extends Opening {
  opens: 'in' | 'out';
  /** Hinged at the start or the end of the opening. */
  hinge: 'start' | 'end';
}
export interface Item {
  kind: string;
  x: number;
  y: number;
  /** Along its back, before it is turned. */
  w: number;
  /** From its back to its front. */
  d: number;
  /** Clockwise. At 0 the back is at the top and the front faces down. */
  turn: Turn;
}
export interface Room {
  w: number;
  d: number;
  door: Door;
  window?: Opening;
  items: Item[];
}

export type Art =
  | 'bed' | 'sofa' | 'chair' | 'table' | 'round' | 'drawers' | 'doors' | 'shelf' | 'desk' | 'tv'
  | 'kitchen' | 'fridge' | 'plant' | 'rug' | 'block' | 'curtain';

export interface Kind {
  name: string;
  /** Printed on the plan when there is room for it. */
  short: string;
  group: string;
  w: Pair;
  d: Pair;
  art: Art;
  /** Clear floor it needs in front, and the reason, to finish "needs 90 cm of clear floor…". */
  front?: Pair;
  why?: string;
  /** Long sides of a bed that someone gets out on. */
  sleepers?: 1 | 2;
  /** Tall enough to block a window. */
  tall?: boolean;
  /** Lies flat or hangs: nothing bumps into it. */
  flat?: boolean;
  /** Slides under a table, so it never blocks a route. */
  tucks?: boolean;
  /** Nobody needs a clear route to it. */
  minor?: boolean;
}

export const KINDS: Record<string, Kind> = {
  twin: { name: 'Twin bed', short: 'Bed', group: 'Sleep', w: [90, 38], d: [200, 75], art: 'bed', sleepers: 1 },
  full: { name: 'Full bed', short: 'Bed', group: 'Sleep', w: [140, 54], d: [200, 75], art: 'bed', sleepers: 2 },
  queen: { name: 'Queen bed', short: 'Bed', group: 'Sleep', w: [160, 60], d: [200, 80], art: 'bed', sleepers: 2 },
  king: { name: 'King bed', short: 'Bed', group: 'Sleep', w: [180, 76], d: [200, 80], art: 'bed', sleepers: 2 },
  daybed: { name: 'Daybed', short: 'Daybed', group: 'Sleep', w: [200, 80], d: [90, 38], art: 'sofa' },
  nightstand: { name: 'Nightstand', short: '', group: 'Sleep', w: [45, 18], d: [40, 16], art: 'drawers', minor: true },
  loveseat: { name: 'Two-seat sofa', short: 'Sofa', group: 'Sit', w: [160, 64], d: [85, 34], art: 'sofa' },
  sofa: { name: 'Three-seat sofa', short: 'Sofa', group: 'Sit', w: [210, 84], d: [90, 36], art: 'sofa' },
  armchair: { name: 'Armchair', short: '', group: 'Sit', w: [80, 32], d: [80, 32], art: 'sofa' },
  coffee: { name: 'Coffee table', short: 'Table', group: 'Sit', w: [100, 40], d: [55, 22], art: 'table' },
  tv: { name: 'TV stand', short: 'TV', group: 'Sit', w: [140, 56], d: [40, 16], art: 'tv' },
  desk: { name: 'Desk', short: 'Desk', group: 'Work and eat', w: [120, 48], d: [60, 24], art: 'desk', front: [75, 30], why: 'to push the chair back' },
  table: { name: 'Dining table', short: 'Table', group: 'Work and eat', w: [120, 48], d: [75, 30], art: 'table' },
  round: { name: 'Round table', short: 'Table', group: 'Work and eat', w: [80, 32], d: [80, 32], art: 'round' },
  chair: { name: 'Chair', short: '', group: 'Work and eat', w: [46, 18], d: [50, 20], art: 'chair', tucks: true },
  dresser: { name: 'Dresser', short: 'Dresser', group: 'Store', w: [100, 40], d: [45, 18], art: 'drawers', front: [90, 36], why: 'to pull out a drawer' },
  wardrobe: { name: 'Wardrobe', short: 'Wardrobe', group: 'Store', w: [100, 40], d: [60, 24], art: 'doors', front: [90, 36], why: 'to open the doors', tall: true },
  shelf: { name: 'Bookcase', short: 'Shelf', group: 'Store', w: [80, 32], d: [30, 12], art: 'shelf', front: [60, 24], why: 'to reach the shelves', tall: true },
  kitchen: { name: 'Kitchen counter', short: 'Kitchen', group: 'Kitchen and more', w: [200, 80], d: [62, 25], art: 'kitchen', front: [90, 36], why: 'to open the oven and the cabinets' },
  fridge: { name: 'Refrigerator', short: 'Fridge', group: 'Kitchen and more', w: [70, 30], d: [70, 30], art: 'fridge', front: [90, 36], why: 'to open the door', tall: true },
  block: { name: 'Bathroom or closet', short: 'Bathroom', group: 'Kitchen and more', w: [200, 80], d: [160, 64], art: 'block', front: [75, 30], why: 'to get in and out of it', tall: true },
  rug: { name: 'Rug', short: 'Rug', group: 'Kitchen and more', w: [230, 96], d: [160, 60], art: 'rug', flat: true },
  plant: { name: 'Floor plant', short: '', group: 'Kitchen and more', w: [40, 16], d: [40, 16], art: 'plant', minor: true },
  curtain: { name: 'Curtain on a ceiling track', short: '', group: 'Kitchen and more', w: [240, 96], d: [8, 3], art: 'curtain', flat: true },
};

export const LIMITS = { room: [150, 1200], item: [15, 500], door: [60, 180], window: [40, 500] } as const;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  /** A round table: people walk around the curve, not around its corners. */
  round?: boolean;
}

/** The floor an item covers once it is turned. */
export const box = ({ kind, x, y, w, d, turn }: Item): Box => ({
  x,
  y,
  w: turn % 180 === 0 ? w : d,
  h: turn % 180 === 0 ? d : w,
  round: KINDS[kind].art === 'round' && Math.abs(w - d) < 5,
});

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/** The side its front faces. A quarter turn clockwise takes "down" to "left". */
export const facing = (item: Item): Side => (['s', 'w', 'n', 'e'] as const)[item.turn / 90];

const OPPOSITE: Record<Side, Side> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Keeps an item inside the walls. */
export function settle(room: Room, item: Item): Item {
  const b = box(item);
  return { ...item, x: clamp(item.x, 0, room.w - b.w), y: clamp(item.y, 0, room.d - b.h) };
}

/** The same for a door or a window. */
export function settleOpening<T extends Opening>(room: Room, opening: T): T {
  const wall = opening.side === 'n' || opening.side === 's' ? room.w : room.d;
  const size = Math.min(opening.size, wall);
  return { ...opening, size, at: clamp(opening.at, 0, wall - size) };
}

export const settleAll = (room: Room): Room => ({
  ...room,
  door: settleOpening(room, room.door),
  window: room.window && settleOpening(room, room.window),
  items: room.items.map((item) => settle(room, item)),
});

/** A quarter turn on the spot. */
export function turned(room: Room, item: Item): Item {
  const before = box(item);
  const next: Item = { ...item, turn: ((item.turn + 90) % 360) as Turn };
  const after = box(next);
  return settle(room, { ...next, x: before.x + (before.w - after.w) / 2, y: before.y + (before.h - after.h) / 2 });
}

const overlap = (a: Box, b: Box, by = 0.5) =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > by && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > by;

/** Floor outside one side of a box, `deep` centimeters out. */
function strip(b: Box, side: Side, deep: number): Box {
  if (side === 'n') return { x: b.x, y: b.y - deep, w: b.w, h: deep };
  if (side === 's') return { x: b.x, y: b.y + b.h, w: b.w, h: deep };
  if (side === 'w') return { x: b.x - deep, y: b.y, w: deep, h: b.h };
  return { x: b.x + b.w, y: b.y, w: deep, h: b.h };
}

/** Distance from one side of a box to the next solid thing or the wall. */
function gap(room: Room, b: Box, side: Side, solids: Box[]): number {
  let free = side === 'n' ? b.y : side === 'w' ? b.x : side === 's' ? room.d - b.y - b.h : room.w - b.x - b.w;
  for (const other of solids) {
    const across = side === 'n' || side === 's'
      ? Math.min(b.x + b.w, other.x + other.w) - Math.max(b.x, other.x)
      : Math.min(b.y + b.h, other.y + other.h) - Math.max(b.y, other.y);
    // A corner that only just reaches past does not stop anyone.
    if (across <= 4) continue;
    const at = side === 'n' ? b.y - other.y - other.h : side === 'w' ? b.x - other.x - other.w : side === 's' ? other.y - b.y - b.h : other.x - b.x - b.w;
    if (at >= -1) free = Math.min(free, at);
  }
  return Math.max(0, free);
}

/** The corner a door turns on, and the square its swing stays inside. */
export function swing(room: Room, door: Door): { x: number; y: number; square: Box } {
  const end = door.hinge === 'end' ? door.at + door.size : door.at;
  const r = door.size;
  if (door.side === 'n') return { x: end, y: 0, square: { x: door.at, y: 0, w: r, h: r } };
  if (door.side === 's') return { x: end, y: room.d, square: { x: door.at, y: room.d - r, w: r, h: r } };
  if (door.side === 'w') return { x: 0, y: end, square: { x: 0, y: door.at, w: r, h: r } };
  return { x: room.w, y: end, square: { x: room.w - r, y: door.at, w: r, h: r } };
}

/** Whether a door runs into a box when it swings a quarter circle into the room. */
function hits(room: Room, door: Door, b: Box): boolean {
  const { x, y, square } = swing(room, door);
  if (!overlap(square, b, 1)) return false;
  const left = Math.max(square.x, b.x);
  const top = Math.max(square.y, b.y);
  const right = Math.min(square.x + square.w, b.x + b.w);
  const bottom = Math.min(square.y + square.h, b.y + b.h);
  return Math.hypot(x - clamp(x, left, right), y - clamp(y, top, bottom)) < door.size - 1;
}

/* ------------------------------------------------------------------
   Walking

   How wide a route really is depends on everything around it, so the
   room becomes a grid of points and each point knows how far it is from
   the nearest thing. Someone 60 cm wide can stand wherever that is 30 cm
   or more; where they can walk is every such point connected to the door.
------------------------------------------------------------------- */
const STEP = 2.5;
/** Points do not fall exactly in the middle of a gap. */
const PLAY = 1.3;
const FAR = 50;

interface Grid { nx: number; ny: number; clear: Float32Array }

function grid(room: Room, solids: Box[]): Grid {
  const nx = Math.floor(room.w / STEP) + 1;
  const ny = Math.floor(room.d / STEP) + 1;
  const clear = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    const y = j * STEP;
    const edge = Math.min(y, room.d - y, FAR);
    for (let i = 0; i < nx; i++) clear[j * nx + i] = Math.min(edge, i * STEP, room.w - i * STEP);
  }
  for (const b of solids) {
    const from = Math.max(0, Math.ceil((b.y - FAR) / STEP));
    const to = Math.min(ny - 1, Math.floor((b.y + b.h + FAR) / STEP));
    const left = Math.max(0, Math.ceil((b.x - FAR) / STEP));
    const right = Math.min(nx - 1, Math.floor((b.x + b.w + FAR) / STEP));
    for (let j = from; j <= to; j++) {
      const y = j * STEP;
      const dy = Math.max(b.y - y, 0, y - b.y - b.h);
      for (let i = left; i <= right; i++) {
        const x = i * STEP;
        const dx = Math.max(b.x - x, 0, x - b.x - b.w);
        const away = b.round
          ? Math.max(0, Math.hypot(x - b.x - b.w / 2, y - b.y - b.h / 2) - b.w / 2)
          : dx === 0 ? dy : dy === 0 ? dx : Math.hypot(dx, dy);
        const at = j * nx + i;
        if (away < clear[at]) clear[at] = away;
      }
    }
  }
  return { nx, ny, clear };
}

/** Every point someone `wide` centimeters across can walk to from the door. */
function walk(room: Room, { nx, ny, clear }: Grid, wide: number): Uint8Array {
  const r = wide / 2 - PLAY;
  const seen = new Uint8Array(nx * ny);
  const queue: number[] = [];
  const { door } = room;
  const visit = (i: number, j: number) => {
    const at = j * nx + i;
    if (i < 0 || j < 0 || i >= nx || j >= ny || seen[at] || clear[at] < r) return;
    seen[at] = 1;
    queue.push(at);
  };
  // Just inside the door, anywhere across its width.
  for (let along = door.at; along <= door.at + door.size; along += STEP) {
    for (let deep = r; deep <= r + 20; deep += STEP) {
      const x = door.side === 'w' ? deep : door.side === 'e' ? room.w - deep : along;
      const y = door.side === 'n' ? deep : door.side === 's' ? room.d - deep : along;
      visit(Math.round(x / STEP), Math.round(y / STEP));
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head] % nx;
    const j = (queue[head] - i) / nx;
    visit(i + 1, j);
    visit(i - 1, j);
    visit(i, j + 1);
    visit(i, j - 1);
  }
  return seen;
}

/** Whether any walkable point is within arm's reach of one side of a box. */
function reaches(seen: Uint8Array, { nx, ny }: Grid, b: Box, side: Side, wide: number): boolean {
  const area = strip(b, side, wide / 2 + 18);
  const from = Math.max(0, Math.ceil(area.y / STEP));
  const to = Math.min(ny - 1, Math.floor((area.y + area.h) / STEP));
  const left = Math.max(0, Math.ceil(area.x / STEP));
  const right = Math.min(nx - 1, Math.floor((area.x + area.w) / STEP));
  for (let j = from; j <= to; j++) for (let i = left; i <= right; i++) if (seen[j * nx + i]) return true;
  return false;
}

/** The walkable points as rectangles, in centimeters. Equal rows are joined, so the path stays short. */
function outline(seen: Uint8Array, { nx, ny }: Grid): string {
  const open = new Map<string, number>();
  let out = '';
  const close = (key: string, from: number, to: number) => {
    const [a, b] = key.split(' ').map(Number);
    out += `M${a * STEP - 1} ${from * STEP - 1}H${b * STEP + 1}V${(to - 1) * STEP + 1}H${a * STEP - 1}Z`;
  };
  for (let j = 0; j <= ny; j++) {
    const row = new Set<string>();
    for (let i = 0; j < ny && i < nx; i++) {
      if (!seen[j * nx + i]) continue;
      const start = i;
      while (i + 1 < nx && seen[j * nx + i + 1]) i++;
      row.add(`${start} ${i}`);
    }
    for (const [key, from] of open) {
      if (row.has(key)) continue;
      close(key, from, j);
      open.delete(key);
    }
    for (const key of row) if (!open.has(key)) open.set(key, j);
  }
  return out;
}

export interface Issue {
  level: 'no' | 'tight';
  text: string;
  items: number[];
}
export interface Report {
  tone: Tone;
  headline: string;
  issues: Issue[];
  /** Share of the floor with nothing standing on it, 0 to 1. */
  free: number;
  /** The narrowest stretch on the way from the door to anything, in centimeters. */
  narrowest?: number;
  /** Where someone 60 cm wide can walk, as path data in centimeters. */
  path: string;
  /** Width of that route. */
  wide: number;
}

/** "the queen bed", "the TV stand". */
const the = ({ kind }: Item) => {
  const { name } = KINDS[kind];
  return `the ${/^[A-Z]{2}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1)}`;
};
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function inspect(room: Room, unit: Unit): Report {
  const { items } = room;
  const kinds = items.map((item) => KINDS[item.kind]);
  const boxes = items.map(box);
  const issues: Issue[] = [];
  const solid = items.map((_, i) => i).filter((i) => !kinds[i].flat && !kinds[i].tucks);
  const solids = (except: number) => solid.filter((i) => i !== except).map((i) => boxes[i]);

  // Things that cannot be.
  items.forEach((item, i) => {
    const b = boxes[i];
    if (kinds[i].flat) return;
    if (b.w > room.w + 0.5 || b.h > room.d + 0.5) issues.push({ level: 'no', text: `${sentence(the(item))} is longer than the room.`, items: [i] });
  });
  const pairs: Array<[number, number]> = [];
  solid.forEach((a, n) => solid.slice(n + 1).forEach((b) => overlap(boxes[a], boxes[b], 1) && pairs.push([a, b])));
  for (const [a, b] of pairs) issues.push({ level: 'no', text: `${sentence(the(items[a]))} and ${the(items[b])} overlap.`, items: [a, b] });
  for (const i of solid) {
    if (room.door.opens === 'in' ? hits(room, room.door, boxes[i]) : overlap(boxes[i], strip(doorLine(room), OPPOSITE[room.door.side], 50), 1)) {
      issues.push({ level: 'no', text: room.door.opens === 'in' ? `The door runs into ${the(items[i])}.` : `${sentence(the(items[i]))} stands in the doorway.`, items: [i] });
    }
  }

  // Ways through. Each thing is measured by the widest route that still gets there.
  const widths = [rule(90, 36, unit), rule(75, 30, unit), rule(60, 24, unit), rule(50, 20, unit)];
  const wide = widths[2];
  const map = grid(room, solids(-1));
  const routes = widths.map((width) => walk(room, map, width));
  const targets = solid.filter((i) => !kinds[i].minor);
  let narrowest: number | undefined;
  const shut = new Set(issues.flatMap((issue) => issue.items));
  const far: number[] = [];
  const squeeze: number[] = [];
  for (const i of targets) {
    const sides: Side[] = kinds[i].front ? [facing(items[i])] : ['n', 'e', 's', 'w'];
    const best = widths.findIndex((width, n) => sides.some((side) => reaches(routes[n], map, boxes[i], side, width)));
    if (best !== -1) narrowest = Math.min(narrowest ?? Infinity, widths[best]);
    if (best === -1 && !shut.has(i)) far.push(i);
    else if (best === 3) squeeze.push(i);
  }
  const list = (which: number[]) => {
    const names = [...new Set(which.map((i) => the(items[i])))];
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
  };
  if (far.length) issues.push({ level: 'no', text: `There is no way through to ${list(far)} that is ${len(widths[3], unit)} wide.`, items: far });
  if (squeeze.length) issues.push({ level: 'tight', text: `On the way to ${list(squeeze)} you would turn sideways: the route narrows to about ${len(widths[3], unit)}.`, items: squeeze });

  // Room to use each thing.
  items.forEach((item, i) => {
    const kind = kinds[i];
    if (shut.has(i) || far.includes(i)) return;
    if (kind.front) {
      const need = rule(...kind.front, unit);
      const has = gap(room, boxes[i], facing(item), solids(i));
      if (has < need - 2) issues.push({ level: 'tight', text: `${sentence(the(item))} needs ${len(need, unit)} of clear floor ${kind.why}. It has ${len(has, unit)}.`, items: [i] });
    }
    if (kind.sleepers) {
      // From below the pillows to the foot: a nightstand at the head is in nobody's way.
      const b = boxes[i];
      const head = 55;
      const foot = facing(item);
      const body: Box = foot === 's' ? { ...b, y: b.y + head, h: b.h - head } : foot === 'n' ? { ...b, h: b.h - head } : foot === 'e' ? { ...b, x: b.x + head, w: b.w - head } : { ...b, w: b.w - head };
      const sides: Side[] = foot === 's' || foot === 'n' ? ['w', 'e'] : ['n', 's'];
      const need = rule(45, 18, unit);
      const open = sides.filter((side) => gap(room, body, side, solids(i)) >= need - 1).length;
      if (open < kind.sleepers) {
        issues.push({
          level: 'tight',
          text: kind.sleepers === 2
            ? open ? `One side of ${the(item)} has less than ${len(need, unit)}, so one of you climbs over the other.` : `Neither side of ${the(item)} has ${len(need, unit)} to stand, so you get in from the foot.`
            : `There is less than ${len(need, unit)} beside ${the(item)}, so you get in from the foot.`,
          items: [i],
        });
      }
    }
    if (kind.tall && kind.art !== 'block' && room.window && overlap(boxes[i], strip(windowLine(room, room.window), OPPOSITE[room.window.side], 40), 10)) {
      issues.push({ level: 'tight', text: `${sentence(the(item))} stands in front of the window and takes the light.`, items: [i] });
    }
  });

  const covered = solid.reduce((sum, i) => sum + boxes[i].w * boxes[i].h, 0);
  const tone: Tone = issues.some((issue) => issue.level === 'no') ? 'no' : issues.length ? 'tight' : 'yes';
  const headline = !solid.length
    ? 'An empty room. Put the biggest piece in first.'
    : tone === 'no'
      ? 'This does not work yet.'
      : tone === 'tight'
        ? `It fits, with ${issues.length === 1 ? 'one thing' : `${issues.length} things`} to look at.`
        : 'It works. You can walk to everything.';
  return {
    tone,
    headline,
    issues: issues.sort((a, b) => Number(a.level === 'tight') - Number(b.level === 'tight')),
    free: Math.max(0, 1 - covered / (room.w * room.d)),
    narrowest,
    path: outline(routes[2], map),
    wide,
  };
}

/** A zero-depth box on the wall where an opening is. */
function lineBox(room: Room, opening: Opening): Box {
  if (opening.side === 'n') return { x: opening.at, y: 0, w: opening.size, h: 0 };
  if (opening.side === 's') return { x: opening.at, y: room.d, w: opening.size, h: 0 };
  if (opening.side === 'w') return { x: 0, y: opening.at, w: 0, h: opening.size };
  return { x: room.w, y: opening.at, w: 0, h: opening.size };
}
const doorLine = (room: Room) => lineBox(room, room.door);
const windowLine = lineBox;

/** A new item where it is in nobody's way: backed against a wall if it can be. */
export function add(room: Room, kind: string, unit: Unit): Item {
  const { w, d, flat } = KINDS[kind];
  const size = { kind, w: rule(...w, unit), d: rule(...d, unit) };
  const middle = (turn: Turn): Item => {
    const b = box({ ...size, x: 0, y: 0, turn });
    return settle(room, { ...size, x: Math.round((room.w - b.w) / 2 / 5) * 5, y: Math.round((room.d - b.h) / 2 / 5) * 5, turn });
  };
  if (flat) return middle(0);
  const solids = room.items.filter((item) => !KINDS[item.kind].flat).map(box);
  const clear = (item: Item) => {
    const b = box(item);
    if (b.w > room.w || b.h > room.d || solids.some((other) => overlap(b, other, 0.5))) return false;
    if (room.door.opens === 'in' && hits(room, room.door, b)) return false;
    return !overlap(b, strip(doorLine(room), OPPOSITE[room.door.side], 60), 1);
  };
  const before = inspect(room, unit).issues.length;
  let spare: Item | undefined;
  let tries = 0;
  for (const turn of [0, 90, 270, 180] as Turn[]) {
    const b = box({ ...size, x: 0, y: 0, turn });
    const along = turn % 180 === 0 ? room.w - b.w : room.d - b.h;
    for (let at = 0; at <= along; at += 5) {
      const item: Item = {
        ...size,
        turn,
        x: turn === 0 || turn === 180 ? at : turn === 270 ? 0 : room.w - b.w,
        y: turn === 90 || turn === 270 ? at : turn === 0 ? 0 : room.d - b.h,
      };
      if (!clear(item)) continue;
      spare ??= item;
      // Prefer a place that leaves the plan without new problems, but do not search for ever.
      if (++tries > 30) return spare;
      if (inspect({ ...room, items: [...room.items, item] }, unit).issues.length <= before) return item;
      at += 15;
    }
  }
  return spare ?? middle(0);
}

/* ------------------------------------------------------------------
   Plans as short text, for the link and for the browser's memory
------------------------------------------------------------------- */
const int = (value: number) => String(Math.round(value * 10) / 10);
const SIDES = 'nesw';

export function encode(room: Room): string {
  const { door, window } = room;
  return [
    `${int(room.w)}x${int(room.d)}`,
    ['d', door.side, int(door.at), int(door.size), door.opens === 'in' ? 'i' : 'o', door.hinge === 'start' ? 's' : 'e'].join('_'),
    window ? ['v', window.side, int(window.at), int(window.size)].join('_') : 'v',
    ...room.items.map((item) => [item.kind, int(item.x), int(item.y), int(item.w), int(item.d), item.turn].join('_')),
  ].join('~');
}

/** Reads a plan back. Anything odd in it is dropped, and anything that is not a plan gives undefined. */
export function decode(text: string): Room | undefined {
  const [size, doorText = '', windowText = '', ...rest] = text.slice(0, 4000).split('~');
  const [w, d] = size.split('x').map(Number);
  const [low, high] = LIMITS.room;
  if (!(w >= low && w <= high && d >= low && d <= high)) return undefined;
  const opening = (parts: string[], [min, max]: readonly [number, number]): Opening | undefined => {
    const [side, at, across] = [parts[1], Number(parts[2]), Number(parts[3])];
    return side?.length === 1 && SIDES.includes(side) && Number.isFinite(at) && across >= min && across <= max ? { side: side as Side, at, size: across } : undefined;
  };
  const doorParts = doorText.split('_');
  const doorway = opening(doorParts, LIMITS.door) ?? { side: 's' as Side, at: 0, size: 80 };
  const items: Item[] = [];
  for (const part of rest.slice(0, 40)) {
    const [kind, ...numbers] = part.split('_');
    const [x, y, iw, id, turn] = numbers.map(Number);
    const fits = (value: number) => value >= LIMITS.item[0] / 3 && value <= LIMITS.item[1];
    if (!Object.hasOwn(KINDS, kind) || ![x, y].every(Number.isFinite) || !fits(iw) || !fits(id) || ![0, 90, 180, 270].includes(turn)) continue;
    items.push({ kind, x, y, w: iw, d: id, turn: turn as Turn });
  }
  return settleAll({
    w,
    d,
    door: { ...doorway, opens: doorParts[4] === 'o' ? 'out' : 'in', hinge: doorParts[5] === 's' ? 'start' : 'end' },
    window: opening(windowText.split('_'), LIMITS.window),
    items,
  });
}
