import { dimH, dimV, ellipse, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { floorTo, len, range, rule, size } from '../units.ts';

const planner: Planner = {
  id: 'over-toilet',
  title: 'What fits over the toilet?',
  name: 'Over-toilet storage',
  fields: [
    { id: 'wall', kind: 'length', label: 'Clear wall width', min: 40, max: 160, value: [76, 30], help: 'Between the nearest things on each side: vanity, towel bar, window frame.' },
    { id: 'tank', kind: 'length', label: 'Floor to the top of the tank lid', min: 55, max: 110, value: [78, 31] },
    { id: 'td', kind: 'length', label: 'Wall to the front of the tank', min: 10, max: 40, value: [20, 8] },
    { id: 'ceil', kind: 'length', label: 'Ceiling height', min: 190, max: 400, value: [240, 96] },
  ],

  calc(values, unit) {
    const wall = num(values, 'wall');
    const tank = num(values, 'tank');
    const td = num(values, 'td');
    const ceil = num(values, 'ceil');
    const gap = rule(60, 24, unit);
    const most = rule(75, 30, unit);
    const width = floorTo(wall - rule(10, 4, unit), unit);
    const depth = Math.min(td, rule(23, 9, unit));
    const bottom = tank + gap;
    const spacing = rule(30, 12, unit);
    // The last shelf still has to be within reach and clear of the ceiling.
    const reach = Math.min(ceil - rule(25, 10, unit), rule(185, 73, unit));
    const shelves = bottom > ceil - rule(25, 10, unit) ? 0 : Math.min(3, 1 + Math.max(0, Math.floor((reach - bottom) / spacing + 1e-6)));
    const tall = Math.max(0, ceil - bottom - rule(5, 2, unit));
    const narrow = width < rule(30, 12, unit);

    const notes: string[] = [];
    let tone: 'yes' | 'tight' | 'no' = 'yes';
    let headline = `A unit up to ${size(width, depth, unit)} fits.`;
    if (shelves === 0) {
      tone = 'no';
      headline = 'There is no room above this tank.';
      notes.push('A shelf this low would stop the tank lid from lifting. Use the back of the door or the side wall.');
    } else if (narrow) {
      tone = 'tight';
      headline = `Only a narrow ledge fits: about ${len(Math.max(rule(15, 6, unit), width), unit)} wide.`;
      notes.push(`Cabinets and frames start at about ${len(rule(50, 20, unit), unit)} wide. Put up one small shelf for spare rolls, and use the back of the door for the rest.`);
    } else {
      notes.push(`Keep it no deeper than the tank, ${len(depth, unit)}. Your head comes forward of the tank when you stand up, so a unit that stays behind it cannot catch you.`);
      if (width < rule(60, 24, unit)) notes.push(`Most freestanding frames are about ${range(rule(60, 24, unit), rule(68, 27, unit), unit)} wide, so look at wall shelves for this width.`);
      notes.push(`Lift the lid straight up before you drill. If it needs more than ${len(gap, unit)}, go higher.`);
    }
    return {
      tone,
      headline,
      stats: [
        { label: 'Width × depth, at most', value: shelves ? size(Math.max(width, 0), depth, unit) : 'none' },
        { label: 'Bottom edge, from the floor', value: shelves ? range(bottom, tank + most, unit) : 'none', note: shelves ? `${range(gap, most, unit)} above the lid` : undefined },
        { label: 'Shelves within reach', value: String(shelves), note: shelves > 1 ? `${len(spacing, unit)} apart` : undefined },
      ],
      notes,
      alt: `Toilet wall from the front and from the side, to scale: wall ${len(wall, unit)} wide, tank lid at ${len(tank, unit)}. ${headline}`,
      plan: { width: Math.max(width, rule(15, 6, unit)), depth, bottom, shelves, spacing, gap, tall },
    };
  },

  draw(values, result, unit) {
    const { width, depth, bottom, shelves, spacing, gap } = result.plan;
    const wall = num(values, 'wall');
    const tank = num(values, 'tank');
    const td = num(values, 'td');
    const ceil = num(values, 'ceil');
    const side = Math.max(75, td + 52);
    const s = Math.min((WIDTH - 150) / (wall + side), 315 / ceil);
    const y0 = 34;
    const floor = y0 + ceil * s;
    const Y = (cm: number) => floor - cm * s;
    const x0 = 60;
    const mid = x0 + (wall / 2) * s;
    const x1 = WIDTH - 50 - side * s;
    const tw = Math.min(42, wall - 8);

    // From the front.
    let out = label(x0, y0 - 16, 'From the front', 'pl-t pl-b', 'start') + label(x1, y0 - 16, 'From the side', 'pl-t pl-b', 'start');
    out += rect(x0, y0, wall * s, ceil * s, 'pl-floor') + rect(x1, y0, side * s, ceil * s, 'pl-floor');
    out += path(p`M${x0} ${y0}V${floor}M${x0 + wall * s} ${y0}V${floor}`, 'pl-edge');
    out += rect(x0 - 8, y0 - 6, wall * s + 16, 6, 'pl-wall') + rect(x0 - 8, floor, wall * s + 16, 6, 'pl-wall');
    out += rect(x1 - 7, y0 - 6, 7, ceil * s + 12, 'pl-wall') + rect(x1, floor, side * s, 6, 'pl-wall') + rect(x1, y0 - 6, side * s, 6, 'pl-wall');
    out += rect(mid - (tw / 2) * s, Y(tank), tw * s, 36 * s, 'pl-key', 3) + rect(mid - (tw / 2 + 1) * s, Y(tank), (tw + 2) * s, 4 * s, 'pl-key', 2);
    out += path(p`M${mid - 11 * s} ${Y(38)}L${mid - 9 * s} ${floor}H${mid + 9 * s}L${mid + 11 * s} ${Y(38)}Z`, 'pl-key');
    out += ellipse(mid, Y(41), 19 * s, 5 * s, 'pl-key');
    // From the side: tank against the wall, bowl in front of it.
    out += rect(x1 + 1, Y(tank), (td - 1) * s, 36 * s, 'pl-key', 3) + rect(x1, Y(tank), (td + 1) * s, 4 * s, 'pl-key', 2);
    out += path(p`M${x1 + 4 * s} ${Y(40)}H${x1 + (td + 46) * s}Q${x1 + (td + 42) * s} ${Y(20)} ${x1 + (td + 22) * s} ${Y(14)}L${x1 + (td + 24) * s} ${floor}H${x1 + 10 * s}V${Y(40)}Z`, 'pl-key');
    out += rect(x1 + (td - 1) * s, Y(44), 48 * s, 4 * s, 'pl-key', 2);

    const zone = shelves ? 'pl-zone' : 'pl-clash';
    out += rect(mid - (tw / 2) * s, Y(Math.min(ceil, tank + gap)), tw * s, Math.min(ceil - tank, gap) * s, zone);
    out += rect(x1, Y(Math.min(ceil, tank + gap)), td * s, Math.min(ceil - tank, gap) * s, zone);
    for (let i = 0; i < shelves; i++) {
      const top = bottom + i * spacing + 2;
      out += rect(mid - (width / 2) * s, Y(top), width * s, 2.2 * s, 'pl-wood', 1) + rect(x1, Y(top), depth * s, 2.2 * s, 'pl-wood', 1);
      // Spare rolls and folded towels.
      const rolls = Math.max(1, Math.min(3, Math.floor((width - 4) / 14)));
      if (i % 2 === 0) for (let r = 0; r < rolls; r++) out += rect(mid + (-width / 2 + 3 + r * 13) * s, Y(top + 10), 11 * s, 10 * s, 'pl-key', 3);
      else for (let r = 0; r < 3; r++) out += rect(mid + (-width / 2 + 4) * s, Y(top + 5 * (r + 1)), Math.min(30, width - 8) * s, 4.6 * s, 'pl-soft', 2);
      out += i % 2 === 0 ? rect(x1 + 2 * s, Y(top + 10), Math.min(11, depth - 3) * s, 10 * s, 'pl-key', 3) : rect(x1 + 2 * s, Y(top + 15), (depth - 4) * s, 15 * s, 'pl-soft', 2);
    }
    out += dimV(Y(tank), floor, x0 - 30, len(tank, unit), 'left');
    if (shelves) {
      out += dimV(Y(tank + gap), Y(tank), x0 - 30, len(gap, unit), 'left');
      out += line(x0 - 24, Y(tank + gap), mid - (width / 2) * s, Y(tank + gap), 'pl-guide');
      out += dimH(mid - (width / 2) * s, mid + (width / 2) * s, Y(Math.min(ceil - 8, bottom + (shelves - 1) * spacing + 27)), len(width, unit));
      out += dimH(x1, x1 + depth * s, floor + 40, len(depth, unit)) + path(p`M${x1 + depth * s} ${Y(tank + gap)}V${floor + 18}`, 'pl-guide');
    }
    out += line(x0 - 24, Y(tank), mid - (tw / 2) * s, Y(tank), 'pl-guide');
    out += dimH(x0, x0 + wall * s, floor + 26, len(wall, unit));
    return svg(floor + 52, out, result.alt);
  },
};

export default planner;
