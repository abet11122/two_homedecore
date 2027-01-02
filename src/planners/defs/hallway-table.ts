import { dimV, label, line, path, p, personTop, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { floorTo, len, rule } from '../units.ts';

/** Width to keep clear, in centimeters and inches. 36 in is the accessible route in the ADA standards. */
const ROUTE: Record<string, { min: [number, number]; good: [number, number]; who: string }> = {
  walk: { min: [75, 30], good: [90, 36], who: 'people' },
  wheels: { min: [91.5, 36], good: [105, 42], who: 'a stroller, a bike or a wheelchair' },
};

/** Typical depths, shallowest first. */
const PIECES: Array<{ name: string; size: [number, number]; floor: boolean }> = [
  { name: 'Wall hooks and a flat mirror', size: [8, 3], floor: false },
  { name: 'Picture ledge or slim shelf', size: [12, 5], floor: false },
  { name: 'Tip-out shoe cabinet', size: [18, 7], floor: true },
  { name: 'Slim console table', size: [25, 10], floor: true },
  { name: 'Standard console table', size: [35, 14], floor: true },
  { name: 'Storage bench', size: [40, 16], floor: true },
];

const planner: Planner = {
  id: 'hallway-table',
  title: 'What fits in my hallway?',
  name: 'Hallway furniture',
  fields: [
    { id: 'hall', kind: 'length', label: 'Hall width', min: 70, max: 220, value: [115, 46], help: 'At the narrowest point: between the baseboards, or from a radiator to the wall.' },
    {
      id: 'use', kind: 'choice', label: 'What has to get past?', value: 'walk',
      options: [{ value: 'walk', label: 'Just people' }, { value: 'wheels', label: 'Stroller, bike or wheelchair' }],
    },
  ],

  calc(values, unit) {
    const hall = num(values, 'hall');
    const kind = ROUTE[String(values.use)];
    const route = { min: rule(...kind.min, unit), good: rule(...kind.good, unit), who: kind.who };
    const max = hall - route.min;
    const comfy = hall - route.good;
    const fits = PIECES.map((piece) => {
      const d = rule(...piece.size, unit);
      return { ...piece, d, state: d <= comfy + 0.01 ? 'yes' : d <= max + 0.01 ? 'tight' : 'no' };
    });
    const best = [...fits].reverse().find((piece) => piece.state === 'yes' && piece.floor)
      ?? [...fits].reverse().find((piece) => piece.state !== 'no');

    const tone = !best ? 'no' : !best.floor ? 'tight' : best.state === 'yes' ? 'yes' : 'tight';
    const headline = !best
      ? `Keep this hall clear. It is only ${len(hall, unit)} wide.`
      : !best.floor
        ? 'Use the walls here, not the floor.'
        : `Yes. Anything up to ${len(floorTo(max, unit), unit)} deep leaves room to pass.`;

    const notes: string[] = [];
    if (!best) {
      notes.push(`A clear route for ${route.who} needs about ${len(route.min, unit)}. Hang a mirror flat on the wall at the end of the hall instead.`);
    } else if (!best.floor) {
      notes.push(`Anything standing on the floor would leave less than ${len(route.min, unit)} to walk. Hooks, a ledge and a mirror do the job of a table here.`);
    } else {
      notes.push(
        comfy >= 17
          ? `For an easy walk with bags in both hands, stop at ${len(floorTo(comfy, unit), unit)}. That keeps ${len(route.good, unit)} clear.`
          : `That leaves the minimum of ${len(route.min, unit)}. Round corners and nothing hanging off the front will save your hips.`
      );
      notes.push('Keep furniture out of the full swing of any door that opens into the hall, and fix anything tall to the wall.');
    }
    return {
      tone,
      headline,
      stats: [
        { label: 'Deepest piece', value: max >= 8 ? len(floorTo(max, unit), unit) : 'none', note: `keeps ${len(route.min, unit)} to walk` },
        { label: 'More comfortable', value: comfy >= 8 ? len(floorTo(comfy, unit), unit) : 'none', note: `keeps ${len(route.good, unit)} to walk` },
      ],
      notes,
      alt: `Plan of a hall ${len(hall, unit)} wide, seen from above and to scale${best ? `, with a ${best.name.toLowerCase()} ${len(best.d, unit)} deep along one wall and ${len(hall - best.d, unit)} left to walk` : ''}. ${headline}`,
      plan: { best, fits },
    };
  },

  draw(values, result, unit) {
    const hall = num(values, 'hall');
    const { best, fits } = result.plan;
    const s = Math.min(1.5, 215 / hall);
    const left = 62;
    const right = WIDTH - 80;
    const top = 26;
    const end = top + hall * s;
    const depth = best ? best.d * s : 0;
    const x = left + 26;
    const w = Math.min(100 * s, right - left - 110);

    let out = rect(left, top, right - left, hall * s, 'pl-floor');
    out += rect(left, top - 9, right - left, 9, 'pl-wall') + rect(left, end, right - left, 9, 'pl-wall');
    const mid = top + depth + (end - top - depth) / 2;
    out += path(p`M${left + 10} ${mid}H${right - 16}m-9 -6l9 6l-9 6`, 'pl-way');
    out += personTop(right - 72, mid, s, 90);
    if (best) {
      if (best.floor) out += rect(x, top, w, depth, 'pl-wood', 2);
      else for (let i = 0; i < 5; i++) out += rect(x + i * (w / 5) + 4, top, 6, depth, 'pl-wood', 2);
      out += dimV(top, top + depth, right + 28, len(best.d, unit));
      out += dimV(top + depth, end, right + 28, len(hall - best.d, unit));
    }
    out += dimV(top, end, left - 30, len(hall, unit), 'left');

    // What fits, one line each, under the drawing and at the same scale.
    let y = end + 42;
    out += label(left, y - 2, 'Typical depths', 'pl-t pl-b', 'start');
    y += 8;
    for (const piece of fits) {
      y += 21;
      const mark = piece.state === 'yes' ? 'fits' : piece.state === 'tight' ? 'tight' : 'too deep';
      out += rect(left, y - 11, piece.d * s, 11, piece.state === 'no' ? 'pl-ghost' : 'pl-wood', 1);
      out += label(left + 40 * s + 12, y - 1, `${piece.name}, ${len(piece.d, unit)}`, piece.state === 'no' ? 'pl-t pl-soft-t' : 'pl-t', 'start');
      out += label(WIDTH - 4, y - 1, mark, `pl-t pl-mark-${piece.state}`, 'end');
    }
    out += line(left, end + 20, WIDTH - 4, end + 20, 'pl-hair');
    return svg(y + 12, out, result.alt);
  },
};

export default planner;
