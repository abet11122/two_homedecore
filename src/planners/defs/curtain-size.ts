import { dimH, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { len, rule } from '../units.ts';

/** Ready-made panel lengths sold in US stores, in inches. European ones in centimeters. */
const LENGTHS_IN = [63, 72, 84, 95, 108, 120];
const LENGTHS_CM = [137, 145, 160, 183, 213, 228, 245, 250, 274, 300];

const planner: Planner = {
  id: 'curtain-size',
  title: 'What size curtains do I need?',
  name: 'Curtain size',
  fields: [
    { id: 'ww', kind: 'length', label: 'Window width, with the frame', min: 40, max: 400, value: [120, 48] },
    { id: 'wh', kind: 'length', label: 'Window height, with the frame', min: 40, max: 280, value: [120, 48] },
    { id: 'top', kind: 'length', label: 'Floor to the top of the frame', min: 100, max: 320, value: [203, 80] },
    { id: 'ceil', kind: 'length', label: 'Floor to the ceiling', min: 200, max: 400, value: [240, 96] },
    {
      id: 'full', kind: 'choice', label: 'How full should they hang?', value: '2',
      options: [{ value: '1.5', label: 'Flat' }, { value: '2', label: 'Normal' }, { value: '2.5', label: 'Full' }],
    },
  ],

  calc(values, unit) {
    const ww = num(values, 'ww');
    const top = num(values, 'top');
    const ceil = num(values, 'ceil');
    const above = ceil - top;
    if (above < 2) {
      return {
        tone: 'no',
        headline: 'Check the two heights: the frame cannot reach past the ceiling.',
        stats: [{ label: 'Ceiling', value: len(ceil, unit) }, { label: 'Top of the frame', value: len(top, unit) }],
        notes: ['Measure both from the floor.'],
        alt: 'No drawing: the top of the window frame is higher than the ceiling.',
        plan: { rod: ceil - 2, side: 0, panel: ceil - 3, ok: false },
      };
    }
    const nearCeiling = above < rule(30, 12, unit);
    const ideal = nearCeiling ? ceil - Math.min(rule(5, 2, unit), above / 2) : top + rule(12.5, 5, unit);
    const lowest = top + Math.min(rule(7.5, 3, unit), above / 2);
    const highest = ceil - Math.min(rule(4, 1.5, unit), above / 2);
    const clear = rule(1, 0.5, unit);

    // A ready-made length that just misses the floor beats hemming, if the rod can go there.
    const lengths = unit === 'in' ? LENGTHS_IN.map((inch) => inch * 2.54) : LENGTHS_CM;
    const ready = lengths
      .filter((length) => length + clear >= lowest - 0.01 && length + clear <= highest + 0.01)
      .sort((a, b) => Math.abs(a + clear - ideal) - Math.abs(b + clear - ideal))[0];
    const rod = ready ? ready + clear : ideal;
    const exact = rod - clear;
    const longer = lengths.find((length) => length >= exact);

    const side = rule(20, 8, unit);
    const rodWidth = ww + 2 * side;
    const panel = (rodWidth * Number(values.full)) / 2;

    const notes: string[] = [];
    notes.push(
      ready
        ? `No hemming: with the rod at ${len(rod, unit)}, a standard ${len(ready, unit)} panel stops just above the floor.`
        : longer
          ? `No standard length lands on the floor here. Buy ${len(longer, unit)} panels and hem ${len(longer - exact, unit)} off the bottom.`
          : `${len(exact, unit)} is longer than most ready-made panels. Look for extra-long or made-to-measure.`
    );
    notes.push(`The rod reaches ${len(side, unit)} past the frame on each side, so the open curtains hang beside the glass and not in front of it.`);
    notes.push('Measure the drop from where the fabric starts: the eyelet, the rod pocket or the bottom of the ring.');
    return {
      tone: 'yes',
      headline: `Hang the rod ${len(rod, unit)} above the floor.`,
      stats: [
        { label: 'Rod, bracket to bracket', value: len(rodWidth, unit) },
        { label: 'Panel length', value: len(ready ?? exact, unit), note: ready ? 'a standard size' : 'after hemming' },
        { label: 'Two panels, each at least', value: len(panel, unit), note: 'wide, before gathering' },
      ],
      notes,
      alt: `Window wall seen from the front, to scale. Window ${len(ww, unit)} wide, rod ${len(rodWidth, unit)} wide at ${len(rod, unit)} from the floor, curtains to the floor.`,
      plan: { rod, side, panel: exact, ok: true },
    };
  },

  draw(values, result, unit) {
    const { rod, side, ok } = result.plan;
    const ww = num(values, 'ww');
    const wh = num(values, 'wh');
    const top = num(values, 'top');
    const ceil = num(values, 'ceil');
    const wide = ww + 2 * side + 50;
    const s = Math.min((WIDTH - 146) / wide, 285 / ceil);
    const mid = WIDTH / 2 - 4;
    const y0 = 20;
    const floor = y0 + ceil * s;
    const Y = (cm: number) => floor - cm * s;
    const left = mid - (wide / 2) * s;
    const right = mid + (wide / 2) * s;

    let out = rect(left, y0, wide * s, ceil * s, 'pl-floor');
    out += rect(left - 8, y0 - 7, wide * s + 16, 7, 'pl-wall') + rect(left - 8, floor, wide * s + 16, 7, 'pl-wall');
    const sill = Math.max(0, top - wh);
    const wx = mid - (ww / 2) * s;
    out += rect(wx, Y(top), ww * s, (top - sill) * s, 'pl-frame', 1);
    out += rect(wx + 4, Y(top) + 4, ww * s - 8, (top - sill) * s - 8, 'pl-glass');
    out += path(p`M${mid} ${Y(top) + 4}V${Y(sill) - 4}M${wx + 4} ${(Y(top) + Y(sill)) / 2}H${wx + ww * s - 4}`, 'pl-bar');
    if (ok) {
      const rx = mid - (ww / 2 + side) * s;
      const rw = (ww + 2 * side) * s;
      const stack = Math.max(side * 0.95, Math.min((ww + 2 * side) * 0.13, 40)) * s;
      for (const cx of [rx, rx + rw - stack]) {
        out += rect(cx, Y(rod), stack, (rod - 1) * s, 'pl-soft', 1);
        for (let i = 1; i < 5; i++) out += line(cx + (stack * i) / 5, Y(rod) + 2, cx + (stack * i) / 5, floor - 1.5 * s, 'pl-fold');
      }
      out += rect(rx - 5, Y(rod) - 3, rw + 10, 4, 'pl-dark', 2);
      out += dimV(Y(rod), floor, left - 34, len(rod, unit), 'left');
      out += line(left - 26, Y(rod), rx - 5, Y(rod), 'pl-guide');
      out += dimV(Y(rod), Y(top), right + 20, len(rod - top, unit));
      out += line(wx + ww * s, Y(top), right + 20, Y(top), 'pl-guide');
      out += line(rx + rw + 5, Y(rod), right + 20, Y(rod), 'pl-guide');
      out += dimH(rx, rx + rw, floor + 24, len(ww + 2 * side, unit));
    }
    out += label(mid, floor + (ok ? 48 : 26), `window ${len(ww, unit)} wide`, 'pl-t pl-soft-t');
    return svg(floor + 58, out, result.alt);
  },
};

export default planner;
