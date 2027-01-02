/**
 * Rooms to start from. Everything is placed from the walls rather than by
 * coordinates, so one layout works for a 3 × 3.6 m room and for a 10 × 12 ft one.
 */
import type { Pair } from '../types.ts';
import { CM_PER_INCH, rule, type Unit } from '../units.ts';
import { KINDS, box, settleAll, type Door, type Item, type Opening, type Room, type Turn } from './model.ts';

/** Against the left (or top) wall, centered, or against the right (or bottom) wall. */
type Anchor = 0 | 0.5 | 1;

interface Spot {
  kind: string;
  /** Anchor and distance in from it, across and down. */
  x: [Anchor, number?];
  y: [Anchor, number?];
  turn?: Turn;
  w?: Pair;
  d?: Pair;
}
interface Hole { side: Opening['side']; at: [Anchor, number?]; size: Pair }

export interface RoomPreset {
  id: string;
  name: string;
  w: Pair;
  d: Pair;
  door: Hole & Pick<Door, 'opens' | 'hinge'>;
  window?: Hole;
  spots: Spot[];
}

export const PRESETS: RoomPreset[] = [
  {
    id: 'bedroom',
    name: 'Bedroom',
    w: [300, 120],
    d: [360, 144],
    door: { side: 's', at: [1, 15], size: [80, 32], opens: 'in', hinge: 'end' },
    window: { side: 'e', at: [0.5, -40], size: [120, 48] },
    spots: [
      { kind: 'rug', x: [0.5], y: [0, 75], w: [290, 108], d: [200, 72] },
      { kind: 'queen', x: [0.5], y: [0] },
      { kind: 'nightstand', x: [0.5, -105], y: [0] },
      { kind: 'nightstand', x: [0.5, 105], y: [0] },
      { kind: 'dresser', x: [0, 40], y: [1], turn: 180 },
    ],
  },
  {
    id: 'kids',
    name: 'Kid’s room',
    w: [240, 96],
    d: [300, 120],
    door: { side: 's', at: [0.5], size: [75, 30], opens: 'in', hinge: 'start' },
    window: { side: 'n', at: [1, 20], size: [110, 44] },
    spots: [
      { kind: 'rug', x: [1, 15], y: [0, 95], w: [120, 48], d: [80, 32] },
      { kind: 'twin', x: [0], y: [0] },
      { kind: 'desk', x: [1], y: [0], w: [110, 44], d: [55, 22] },
      { kind: 'chair', x: [1, 32], y: [0, 42], turn: 180 },
      { kind: 'dresser', x: [1], y: [1, 15], turn: 90, w: [80, 32], d: [45, 18] },
    ],
  },
  {
    id: 'living',
    name: 'Living room',
    w: [360, 144],
    d: [420, 168],
    door: { side: 's', at: [0, 15], size: [80, 32], opens: 'in', hinge: 'start' },
    window: { side: 'e', at: [0.5], size: [160, 64] },
    spots: [
      { kind: 'rug', x: [0.5], y: [0.5, 5], w: [290, 108], d: [200, 72] },
      { kind: 'tv', x: [0.5], y: [0] },
      { kind: 'sofa', x: [0.5], y: [1, 95], turn: 180 },
      { kind: 'coffee', x: [0.5], y: [1, 228] },
      { kind: 'armchair', x: [1, 15], y: [0.5, -60], turn: 90 },
      { kind: 'shelf', x: [0], y: [0, 90], turn: 270 },
      { kind: 'plant', x: [1], y: [0] },
    ],
  },
  {
    id: 'studio-25',
    name: 'Studio, 25 m²',
    w: [400, 158],
    d: [625, 246],
    door: { side: 's', at: [0, 130], size: [90, 36], opens: 'in', hinge: 'end' },
    window: { side: 'n', at: [0.5], size: [240, 96] },
    spots: [
      { kind: 'rug', x: [0, 55], y: [0, 65], w: [200, 72], d: [230, 96] },
      { kind: 'daybed', x: [0], y: [0, 80], turn: 270 },
      { kind: 'coffee', x: [0, 132], y: [0, 130], turn: 90 },
      { kind: 'table', x: [1, 50], y: [0, 5], w: [90, 36], d: [70, 28] },
      { kind: 'chair', x: [1, 128], y: [0, 17], turn: 270 },
      { kind: 'chair', x: [1, 12], y: [0, 17], turn: 90 },
      { kind: 'tv', x: [1], y: [0, 170], turn: 90, w: [120, 48] },
      { kind: 'wardrobe', x: [0], y: [1, 205], turn: 270 },
      { kind: 'kitchen', x: [0], y: [1], turn: 270 },
      { kind: 'block', x: [1], y: [1], turn: 90, w: [210, 84], d: [150, 60] },
    ],
  },
  {
    id: 'studio-32',
    name: 'Studio, 32 m²',
    w: [480, 189],
    d: [670, 264],
    door: { side: 's', at: [0, 155], size: [90, 36], opens: 'in', hinge: 'start' },
    window: { side: 'n', at: [0.5], size: [300, 120] },
    spots: [
      { kind: 'rug', x: [1, 5], y: [0, 215], w: [230, 96], d: [160, 60] },
      { kind: 'desk', x: [1, 75], y: [0], turn: 90, w: [130, 52] },
      { kind: 'chair', x: [1, 120], y: [0, 42], turn: 270 },
      { kind: 'plant', x: [1], y: [0] },
      { kind: 'loveseat', x: [1, 40], y: [0, 150] },
      { kind: 'coffee', x: [1, 70], y: [0, 278] },
      { kind: 'round', x: [0, 155], y: [0, 285], w: [75, 30], d: [75, 30] },
      { kind: 'chair', x: [0, 169], y: [0, 240] },
      { kind: 'chair', x: [0, 169], y: [0, 353], turn: 180 },
      { kind: 'kitchen', x: [0], y: [0, 215], turn: 270, w: [220, 88] },
      { kind: 'full', x: [1], y: [1, 60], turn: 90 },
      { kind: 'shelf', x: [1, 205], y: [1, 90], turn: 90 },
      { kind: 'block', x: [0], y: [1], turn: 270, w: [210, 84], d: [150, 60] },
    ],
  },
  {
    id: 'studio-35',
    name: 'Studio, 35 m²',
    w: [520, 205],
    d: [673, 265],
    door: { side: 's', at: [0, 165], size: [90, 36], opens: 'in', hinge: 'start' },
    window: { side: 'n', at: [0.5], size: [320, 126] },
    spots: [
      { kind: 'rug', x: [0, 50], y: [0, 60], w: [160, 60], d: [230, 96] },
      { kind: 'tv', x: [0], y: [0, 90], turn: 270 },
      { kind: 'coffee', x: [0, 85], y: [0, 135], turn: 90 },
      { kind: 'loveseat', x: [0, 180], y: [0, 105], turn: 90 },
      { kind: 'full', x: [1, 50], y: [0] },
      { kind: 'rug', x: [1, 3], y: [0, 70], w: [46, 18], d: [120, 48] },
      { kind: 'shelf', x: [1, 50], y: [0, 278], w: [140, 54] },
      { kind: 'round', x: [0, 195], y: [0, 345], w: [75, 30], d: [75, 30] },
      { kind: 'chair', x: [0, 148], y: [0, 360], turn: 270 },
      { kind: 'chair', x: [0, 267], y: [0, 360], turn: 90 },
      { kind: 'kitchen', x: [0], y: [0, 245], turn: 270, w: [205, 80] },
      { kind: 'wardrobe', x: [1], y: [1, 105], turn: 90, w: [150, 60] },
      { kind: 'block', x: [0], y: [1], turn: 270, w: [210, 84], d: [150, 60] },
    ],
  },
  {
    id: 'studio-45',
    name: 'Studio, 45 m²',
    w: [580, 228],
    d: [775, 305],
    door: { side: 's', at: [0, 185], size: [90, 36], opens: 'in', hinge: 'start' },
    window: { side: 'n', at: [0.5], size: [380, 150] },
    spots: [
      { kind: 'rug', x: [0, 60], y: [0, 70], w: [200, 72], d: [290, 108] },
      { kind: 'tv', x: [0], y: [0, 140], turn: 270 },
      { kind: 'coffee', x: [0, 132], y: [0, 160], turn: 90 },
      { kind: 'sofa', x: [0, 230], y: [0, 105], turn: 90 },
      { kind: 'armchair', x: [0, 120], y: [0, 25] },
      { kind: 'rug', x: [1, 5], y: [0, 90], w: [230, 96], d: [160, 60] },
      { kind: 'queen', x: [1, 48], y: [0] },
      { kind: 'nightstand', x: [1], y: [0] },
      { kind: 'curtain', x: [1, 234], y: [0], turn: 270, w: [270, 106] },
      { kind: 'desk', x: [1, 65], y: [0, 300] },
      { kind: 'chair', x: [1, 102], y: [0, 342], turn: 180 },
      { kind: 'round', x: [0, 200], y: [0, 405], w: [90, 36], d: [90, 36] },
      { kind: 'chair', x: [0, 156], y: [0, 427], turn: 270 },
      { kind: 'chair', x: [0, 284], y: [0, 427], turn: 90 },
      { kind: 'kitchen', x: [0], y: [0, 330], turn: 270, w: [225, 90] },
      { kind: 'wardrobe', x: [1], y: [1, 110], turn: 90, w: [200, 80] },
      { kind: 'block', x: [0], y: [1], turn: 270, w: [210, 84], d: [170, 68] },
    ],
  },
];

/** Distances from a wall are given in centimeters and become whole inches, so the boxes show round numbers in both units. */
export function build(preset: RoomPreset, unit: Unit): Room {
  const w = rule(...preset.w, unit);
  const d = rule(...preset.d, unit);
  const from = (anchor: Anchor, off: number, space: number, size: number) => {
    const away = rule(off, Math.round(off / CM_PER_INCH), unit);
    return anchor === 1 ? space - size - away : anchor * (space - size) + away;
  };
  const hole = ({ side, at: [anchor, off = 0], size }: Hole): Opening => {
    const across = rule(...size, unit);
    return { side, at: from(anchor, off, side === 'n' || side === 's' ? w : d, across), size: across };
  };
  return settleAll({
    w,
    d,
    door: { ...hole(preset.door), opens: preset.door.opens, hinge: preset.door.hinge },
    window: preset.window && hole(preset.window),
    items: preset.spots.map((spot): Item => {
      const kind = KINDS[spot.kind];
      const item: Item = { kind: spot.kind, x: 0, y: 0, w: rule(...(spot.w ?? kind.w), unit), d: rule(...(spot.d ?? kind.d), unit), turn: spot.turn ?? 0 };
      const b = box(item);
      return { ...item, x: from(spot.x[0], spot.x[1] ?? 0, w, b.w), y: from(spot.y[0], spot.y[1] ?? 0, d, b.h) };
    }),
  });
}

export const preset = (id: string) => PRESETS.find((p) => p.id === id);

/** "Studio, 25 m²", or "Studio, 270 sq ft" to someone who measures in inches. */
export const presetName = ({ id, name, w, d }: RoomPreset, unit: Unit) =>
  unit === 'in' && id.startsWith('studio') ? `Studio, ${Math.round((w[1] * d[1]) / 144 / 5) * 5} sq ft` : name;

/** Four walls, a door and a window, and nothing in between. */
export const emptyRoom = (unit: Unit): Room => ({ ...build(PRESETS[0], unit), items: [] });
