import { dimH, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { len, rule } from '../units.ts';

const planner: Planner = {
  id: 'shelf-spacing',
  title: 'Where do the shelves and brackets go?',
  name: 'Shelf heights and studs',
  fields: [
    { id: 'base', kind: 'length', label: 'Top of whatever is below', min: 0, max: 150, value: [90, 36], help: 'Counter, desk or sofa back. Use 0 for the floor.' },
    { id: 'first', kind: 'length', label: 'Clear space above it', min: 20, max: 120, value: [45, 18] },
    {
      id: 'n', kind: 'choice', label: 'Shelves', value: '2',
      options: [{ value: '1', label: 'One' }, { value: '2', label: 'Two' }, { value: '3', label: 'Three' }, { value: '4', label: 'Four' }],
    },
    { id: 'item', kind: 'length', label: 'Tallest thing on a shelf', min: 8, max: 60, value: [27, 11] },
    { id: 'ceil', kind: 'length', label: 'Ceiling height', min: 200, max: 400, value: [240, 96] },
    { id: 'sw', kind: 'length', label: 'Shelf width', min: 30, max: 240, value: [90, 36] },
    {
      id: 'wall', kind: 'choice', label: 'Wall', value: '16',
      options: [{ value: '16', label: 'Studs 16 in (40 cm) apart' }, { value: '24', label: 'Studs 24 in (60 cm) apart' }, { value: 'solid', label: 'Brick or concrete' }],
    },
    { id: 's0', kind: 'length', label: 'Left end of the shelf to the first stud', min: 0, max: 60, value: [23, 9], help: 'Find the studs with a detector or a strong magnet, which catches the screws.', show: (v) => v.wall !== 'solid' },
  ],

  calc(values, unit) {
    const base = num(values, 'base');
    const n = Number(values.n);
    const item = num(values, 'item');
    const ceil = num(values, 'ceil');
    const sw = num(values, 'sw');
    const thick = rule(3, 1, unit);
    const lift = rule(5, 2, unit);
    const clear = item + lift;
    const tops = Array.from({ length: n }, (_, i) => base + num(values, 'first') + thick + i * (clear + thick));
    const last = tops[n - 1];
    const fitting = tops.filter((top) => top + clear <= ceil + 0.01).length;

    const solid = values.wall === 'solid';
    const gap = values.wall === '24' ? 61 : 40.6;
    const edge = rule(5, 2, unit);
    const studs: number[] = [];
    if (!solid) for (let at = num(values, 's0') % gap; at <= sw; at += gap) studs.push(at);
    const usable = studs.filter((at) => at >= edge - 0.01 && at <= sw - edge + 0.01);

    // The smallest sideways move that brings two studs behind the shelf.
    let shift: number | undefined;
    if (!solid && usable.length < 2 && sw - 2 * edge >= gap) {
      for (let move = 0.5; move < gap && shift === undefined; move += 0.5) {
        for (const dir of [1, -1]) {
          const start = (((num(values, 's0') - dir * move) % gap) + gap) % gap;
          let count = 0;
          for (let at = start; at <= sw - edge + 0.01; at += gap) if (at >= edge - 0.01) count++;
          if (count >= 2 && shift === undefined) shift = dir * move;
        }
      }
    }

    const notes: string[] = [];
    let tone: 'yes' | 'tight' | 'no' = 'yes';
    let headline = n === 1 ? `Put the shelf ${len(tops[0], unit)} above the floor.` : `Shelf tops at ${tops.map((top) => len(top, unit).replace(/ (cm|in)$/, '')).join(', ')} ${unit}.`;
    if (fitting < n) {
      tone = 'no';
      headline = fitting ? `Only ${fitting === 1 ? 'one shelf fits' : `${fitting} shelves fit`} under this ceiling.` : 'No shelf fits between the two heights.';
      notes.push(`Each shelf needs ${len(clear, unit)} of clear space for something ${len(item, unit)} tall and a hand to lift it. Use fewer shelves or move the tallest things elsewhere.`);
    }
    if (solid) {
      notes.push('Brick and concrete take masonry plugs anywhere. Drill into the brick, not the mortar, and check for pipes and cables first.');
    } else if (usable.length >= 2) {
      notes.push(`${usable.length === 2 ? 'Two' : usable.length} studs sit behind the shelf, ${usable.map((at) => len(at, unit)).join(' and ')} from its left end. Screw the brackets into those.`);
    } else {
      if (tone === 'yes') tone = 'tight';
      notes.push(
        shift !== undefined
          ? `Only ${usable.length === 1 ? 'one stud sits' : 'the edge of a stud sits'} behind the shelf. Move it ${len(Math.abs(shift), unit)} to the ${shift > 0 ? 'right' : 'left'} and it reaches two.`
          : `A shelf needs to be about ${len(gap + 2 * edge, unit)} wide to reach two studs here. This one relies on wall anchors, so keep it for light things and follow the rating on the pack.`
      );
    }
    if (fitting === n && last > rule(183, 72, unit)) notes.push(`The top shelf is above ${len(rule(183, 72, unit), unit)}. Most people need a step to reach it, so keep it for things you rarely use.`);
    return {
      tone,
      headline,
      stats: [
        { label: 'Between shelves', value: n > 1 ? len(clear, unit) : 'one shelf', note: n > 1 ? `tallest item plus ${len(lift, unit)}` : undefined },
        { label: 'Top shelf to ceiling', value: len(Math.max(0, ceil - last), unit) },
        { label: 'Studs behind it', value: solid ? 'not needed' : String(usable.length) },
      ],
      notes,
      alt: `Wall seen from the front, to scale, with ${n === 1 ? 'one shelf' : `${n} shelves`} ${len(sw, unit)} wide at ${tops.map((top) => len(top, unit)).join(', ')} from the floor. ${headline}`,
      plan: { tops, studs, usable, clear, fitting, thick },
    };
  },

  draw(values, result, unit) {
    const { studs, usable, clear, fitting, thick } = result.plan;
    // A shelf that would sit above the ceiling is in the answer, not in the drawing.
    const tops: number[] = result.plan.tops.filter((top: number) => top <= num(values, 'ceil'));
    const base = num(values, 'base');
    const ceil = num(values, 'ceil');
    const sw = num(values, 'sw');
    const item = num(values, 'item');
    const wide = Math.max(sw + 30, 110);
    const s = Math.min((WIDTH - 156) / wide, 320 / ceil);
    const mid = WIDTH / 2;
    const y0 = 20;
    const floor = y0 + ceil * s;
    const Y = (cm: number) => floor - cm * s;
    const x = mid - (sw / 2) * s;
    const left = mid - (wide / 2) * s;

    let out = rect(left, y0, wide * s, ceil * s, 'pl-floor');
    out += rect(left - 8, y0 - 7, wide * s + 16, 7, 'pl-wall') + rect(left - 8, floor, wide * s + 16, 7, 'pl-wall');
    for (const at of studs) out += rect(x + (at - 1.9) * s, y0, 3.8 * s, ceil * s, usable.includes(at) ? 'pl-stud' : 'pl-stud-off');
    if (base > 0) {
      out += rect(left + 6, Y(base), wide * s - 12, 4 * s, 'pl-wood', 1);
      out += rect(left + 10, Y(base - 4), wide * s - 20, Math.max(0, base - 4) * s, 'pl-key');
      const doors = Math.max(1, Math.round(wide / 50));
      for (let i = 1; i < doors; i++) out += line(left + 10 + ((wide * s - 20) * i) / doors, Y(base - 4), left + 10 + ((wide * s - 20) * i) / doors, floor, 'pl-fold');
    }
    tops.forEach((top, i) => {
      const good = i < fitting;
      out += rect(x, Y(top), sw * s, thick * s, good ? 'pl-wood' : 'pl-clash', 1);
      if (!good) return;
      // A few things at the height that was asked for, in two groups with a gap between them.
      const shapes: Array<[number, number, number, string]> = [[6, 11, 1, 'pl-soft'], [18, 9, 0.72, 'pl-key'], [28, 9, 0.86, 'pl-wood'], [-26, 18, 0.45, 'pl-key'], [-14, 9, 0.9, 'pl-soft']];
      for (const [from, w, tall, c] of i % 2 ? shapes.slice().reverse() : shapes) {
        const at = from < 0 ? sw + from : from;
        if (at > 2 && at + w < sw - 2 && (from < 0 ? at > 42 : at + w < sw - 2)) out += rect(x + at * s, Y(top + item * tall), w * s, item * tall * s, c, 1.5);
      }
      for (const at of usable) out += path(p`M${x + at * s - 4} ${Y(top - thick) + 7}h8M${x + at * s} ${Y(top - thick) + 3}v8`, 'pl-nail');
    });
    tops.forEach((top, i) => {
      out += line(left - 18, Y(top), x, Y(top), 'pl-guide');
      out += label(left - 22, Y(top) + 4.5, len(top, unit), 'pl-d', 'end');
      if (i > 0) out += dimV(Y(tops[i - 1]), Y(top - thick), left + wide * s + 18, len(clear, unit));
    });
    if (tops.length) out += dimV(Y(base), Y(tops[0] - thick), left + wide * s + 18, len(num(values, 'first'), unit));
    if (base > 0) out += label(left - 22, Y(base) + 4.5, len(base, unit), 'pl-t pl-soft-t', 'end') + line(left - 18, Y(base), left + 6, Y(base), 'pl-guide');
    out += dimH(x, x + sw * s, floor + 26, len(sw, unit));
    return svg(floor + 42, out, result.alt);
  },
};

export default planner;
