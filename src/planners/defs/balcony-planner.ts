import { circle, dimH, dimV, door, label, path, p, personTop, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { len, rule, size, volume, weight } from '../units.ts';

/** Floor each layout takes along the wall, chairs and table side by side. */
const LAYOUTS = {
  set: { wide: 150, deep: 90, text: 'a bistro set, or a bench with storage inside' },
  pair: { wide: 138, deep: 60, text: 'two folding chairs and a small round table' },
  one: { wide: 92, deep: 60, text: 'one folding chair and a small round table' },
  chair: { wide: 46, deep: 42, text: 'one folding chair' },
  bench: { wide: 46, deep: 30, text: 'a narrow bench or a low shelf along the wall' },
} as const;
type Layout = keyof typeof LAYOUTS | 'rail';

/** The first layout that fits, largest first. */
const layoutFor = (deep: number, wide: number): Layout =>
  (Object.keys(LAYOUTS) as Array<keyof typeof LAYOUTS>).find((id) => deep >= LAYOUTS[id].deep && wide >= LAYOUTS[id].wide) ?? 'rail';

const planner: Planner = {
  id: 'balcony-planner',
  title: 'What fits on my balcony?',
  name: 'Balcony layout',
  fields: [
    { id: 'depth', kind: 'length', label: 'Depth, wall to railing', min: 50, max: 300, value: [130, 52], help: 'To the inside of the railing.' },
    { id: 'width', kind: 'length', label: 'Width', min: 100, max: 600, value: [300, 120] },
    {
      id: 'door', kind: 'choice', label: 'How does the door open?', value: 'in',
      options: [{ value: 'in', label: 'Into the room, or it slides' }, { value: 'out', label: 'Out onto the balcony' }],
    },
    { id: 'dw', kind: 'length', label: 'Door width', min: 55, max: 180, value: [80, 32] },
    { id: 'pots', kind: 'count', label: 'Large planters', min: 0, max: 6, value: 2 },
    { id: 'soil', kind: 'volume', label: 'Soil in each', min: 5, max: 100, value: [20, 5], help: 'The pot label gives its volume.', show: (v) => Number(v.pots) > 0 },
  ],

  calc(values, unit) {
    const depth = num(values, 'depth');
    const width = num(values, 'width');
    const dw = num(values, 'dw');
    const pots = num(values, 'pots');
    const soil = num(values, 'soil');
    const walk = rule(60, 24, unit);
    const free = depth - walk;
    const out = values.door === 'out';
    // Furniture goes beside the door, clear of its frame or its swing. Planters take the far end.
    const beside = width - dw - rule(12, 5, unit);
    const potSize = Math.max(22, Math.min(40, Math.cbrt(soil * 1000) * 1.1));
    const potsFit = pots > 0 && free >= potSize;
    const left = beside - (potsFit ? pots * (potSize + 4) : 0);
    const layout = layoutFor(free + 0.01, left);
    const without = layoutFor(free + 0.01, beside);

    const notes: string[] = [];
    const tone: 'yes' | 'tight' = layout === 'rail' || layout === 'bench' ? 'tight' : 'yes';
    const headline = layout === 'rail'
      ? 'Keep to the railing here: a fold-down table and standing room.'
      : `Room for ${LAYOUTS[layout].text}.`;
    if (layout === 'rail') {
      notes.push(
        free < 30
          ? `Once you keep ${len(walk, unit)} to walk, ${free > 0 ? `only ${len(free, unit)} of depth is left` : 'no depth is left'}. A table that folds off the railing takes no floor.`
          : `Only ${len(Math.max(0, left), unit)} of wall is free beside the door${potsFit ? ' and the planters' : ''}. A table that folds off the railing takes no floor.`
      );
    } else {
      notes.push(`Furniture up to ${len(free, unit)} deep leaves the ${len(walk, unit)} you need to walk past. Folding pieces give the floor back when you go in.`);
    }
    if (potsFit && without !== layout && without !== 'rail') notes.push(`The planters take the space of a seat. Hung on the railing instead, they would leave room for ${LAYOUTS[without].text}.`);
    if (out && depth < dw) notes.push(`The door is ${len(dw, unit)} wide and the balcony is ${len(depth, unit)} deep, so it cannot open square. Check what it touches before you put anything near it.`);
    if (pots > 0) {
      const weigh = `${weight(pots * soil * 1.12, unit)} to ${weight(pots * soil * 1.44, unit)}`;
      notes.push(`${pots === 1 ? 'One planter' : `${pots} planters`} of ${volume(soil, unit)} ${pots === 1 ? 'weighs' : 'weigh'} about ${weigh} once watered, before the pots themselves. ${potsFit ? 'Stand them against the building wall, and ask' : 'At this depth they would stand in your way, so choose narrow railing planters. Ask'} the building manager about the load limit if the balcony is old or the total is high.`);
    }
    return {
      tone,
      headline,
      stats: [
        { label: 'Depth for furniture', value: free > 0 ? len(free, unit) : 'none', note: `after ${len(walk, unit)} to walk` },
        { label: 'Wall beside the door', value: len(Math.max(0, beside), unit) },
        { label: 'Wet soil', value: pots ? `${weight(pots * soil * 1.12, unit).replace(/ .*/, '')}–${weight(pots * soil * 1.44, unit)}` : 'none' },
      ],
      notes,
      alt: `Balcony seen from above, to scale: ${size(width, depth, unit)}. ${headline}`,
      plan: { layout, walk, free, out, potSize, potsFit, left },
    };
  },

  draw(values, result, unit) {
    const { layout, walk, free, out: swings, potSize, potsFit, left: room } = result.plan;
    const depth = num(values, 'depth');
    const width = num(values, 'width');
    const dw = num(values, 'dw');
    const pots = num(values, 'pots');
    const s = Math.min((WIDTH - 148) / width, 270 / depth);
    const x0 = (WIDTH - width * s) / 2 - 8;
    const y0 = 34;
    const end = y0 + depth * s;
    const X = (cm: number) => x0 + cm * s;
    const Y = (cm: number) => y0 + cm * s;
    const doorX = 6;
    const start = doorX + dw + 6;

    let out = rect(x0, y0, width * s, depth * s, 'pl-deck');
    for (let i = 30; i < width; i += 30) out += path(p`M${X(i)} ${y0}V${end}`, 'pl-hair');
    for (let i = 30; i < depth; i += 30) out += path(p`M${x0} ${Y(i)}H${X(width)}`, 'pl-hair');
    out += rect(x0 - 9, y0 - 9, doorX * s + 9, 9, 'pl-wall') + rect(X(doorX + dw), y0 - 9, (width - doorX - dw) * s + 9, 9, 'pl-wall');
    out += rect(X(doorX), y0 - 7, dw * s, 4, 'pl-key');

    if (free > 0 && width > start) out += rect(X(start), y0, (width - start) * s, Math.min(free, 110) * s, 'pl-zone');
    if (swings) out += door(X(doorX), y0, dw * s, 0, 90);

    // Seating beside the door; planters at the far end, against the building.
    const chair = (cx: number, cy: number) => rect(X(cx), Y(cy - 20), 40 * s, 40 * s, 'pl-soft', 5) + rect(X(cx), Y(cy - 21), 40 * s, 6 * s, 'pl-soft', 2);
    const cy = Math.max(22, Math.min(free, 90) / 2);
    if (layout === 'set' || layout === 'pair') {
      const side = Math.min(room - 4, 165);
      out += chair(start + 2, cy) + chair(start + side - 42, cy) + circle(X(start + side / 2), Y(cy), Math.min(30, (side - 90) / 2) * s, 'pl-wood');
    } else if (layout === 'one') out += chair(start + 2, cy) + circle(X(start + 68), Y(cy), 21 * s, 'pl-wood');
    else if (layout === 'chair') out += chair(start + 2, cy);
    else if (layout === 'bench') out += rect(X(start + 2), Y(2), Math.min(110, room - 6) * s, Math.min(28, free - 2) * s, 'pl-wood', 2);

    if (potsFit) {
      for (let i = 0; i < pots; i++) {
        const px = width - (i + 1) * (potSize + 4);
        if (px < start - 2) break;
        out += rect(X(px), Y(2), potSize * s, potSize * s, 'pl-pot', 3);
        for (const [dx, dy, r] of [[0.32, 0.36, 0.2], [0.66, 0.34, 0.22], [0.5, 0.66, 0.24]]) out += circle(X(px + potSize * dx), Y(2 + potSize * dy), potSize * r * s, 'pl-leaf');
      }
    }
    if (layout === 'rail') {
      const deep = Math.min(28, depth * 0.3);
      out += rect(X(width * 0.55), Y(depth - deep), width * 0.35 * s, deep * s, 'pl-wood', 2);
    }
    const way = layout === 'rail' ? depth * 0.38 : depth - walk / 2;
    if (!swings) out += path(p`M${X(doorX + dw / 2)} ${Y(way)}H${X(width - 12)}`, 'pl-way') + personTop(X(doorX + dw / 2), Y(way), s, 90);
    else if (depth >= dw + walk * 0.5) out += path(p`M${X(doorX + 10)} ${Y(way)}H${X(width - 12)}`, 'pl-way');
    else out += path(p`M${X(start)} ${Y(way)}H${X(width - 12)}`, 'pl-way');
    // The railing.
    out += rect(x0 - 5, end, width * s + 10, 5, 'pl-dark', 1);
    for (let i = 0; i <= width; i += 20) out += rect(X(i) - 1.5, end - 1.5, 3, 8, 'pl-dark', 1);
    out += path(p`M${x0 - 2} ${y0}V${end}M${X(width) + 2} ${y0}V${end}`, 'pl-edge');

    out += dimV(y0, end, x0 - 34, len(depth, unit), 'left');
    const right = X(width) + 24;
    if (free > 0) out += dimV(y0, Y(free), right + (free * s >= 30 ? 6 : 0), len(free, unit));
    out += dimV(Y(Math.max(0, free)), end, right + (free * s >= 30 || free <= 0 ? 6 : 0), len(Math.min(walk, depth), unit));
    out += dimH(x0, X(width), end + 28, len(width, unit));
    out += label(X(doorX + dw / 2), y0 - 15, 'door', 'pl-t pl-soft-t');
    out += label(X(width / 2), end + 52, 'railing side', 'pl-t pl-soft-t');
    return svg(end + 62, out, result.alt);
  },
};

export default planner;
