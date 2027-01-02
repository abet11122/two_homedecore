import { circle, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { len, rule } from '../units.ts';

const planner: Planner = {
  id: 'bunk-bed',
  title: 'Is the ceiling high enough for a bunk or loft bed?',
  name: 'Bunk bed height',
  fields: [
    { id: 'ceil', kind: 'length', label: 'Ceiling height', min: 200, max: 350, value: [244, 96] },
    { id: 'mat', kind: 'length', label: 'Floor to the top of the upper mattress', min: 80, max: 230, value: [150, 59], help: 'The height in the product details, with the thickest mattress it allows.' },
    { id: 'rail', kind: 'length', label: 'Floor to the top of the guardrail', min: 80, max: 260, value: [168, 66] },
    {
      id: 'age', kind: 'choice', label: 'Who sleeps on top?', value: 'six',
      options: [{ value: 'six', label: 'Child of 6 or older' }, { value: 'young', label: 'Child under 6' }],
    },
  ],

  calc(values, unit) {
    const ceil = num(values, 'ceil');
    const mat = num(values, 'mat');
    const rail = num(values, 'rail') - mat;
    const room = ceil - mat;
    const good = rule(90, 36, unit);
    const least = rule(75, 30, unit);
    const railMin = rule(13, 5, unit);
    const young = values.age === 'young';
    const railLow = rail < railMin - 0.5;

    const notes: string[] = [];
    let tone: 'yes' | 'tight' | 'no';
    let headline: string;
    if (young) {
      tone = 'no';
      headline = 'Not yet. A child under 6 should not sleep on top.';
      notes.push('That is the advice of the American Academy of Pediatrics, whatever the ceiling height. A low bed with drawers saves floor in the meantime.');
    } else if (room < least - 0.01) {
      tone = 'no';
      headline = `No. Only ${len(Math.max(0, room), unit)} is left above the mattress.`;
      notes.push(`A child needs about ${len(least, unit)} to sit up at all. Under this ceiling the top of the mattress can be ${len(ceil - least, unit)} from the floor at most: look for a low loft or a mid-height bed.`);
    } else if (room < good - 0.01) {
      tone = 'tight';
      headline = `It works for now, with ${len(room, unit)} above the mattress.`;
      notes.push(`That is enough for a younger child to sit up, not for a teenager. ${len(good, unit)} is comfortable, which means a mattress top at ${len(ceil - good, unit)} or lower.`);
    } else {
      tone = 'yes';
      headline = `Yes. There is ${len(room, unit)} to sit up in.`;
    }
    if (railLow) {
      if (tone === 'yes') tone = 'tight';
      notes.push(`The guardrail is only ${len(Math.max(0, rail), unit)} above the mattress. The US safety standard asks for at least ${len(railMin, unit)}. A thinner mattress is often the fix.`);
    }
    notes.push('Guardrails go on both sides, even against a wall, and the bed stays clear of ceiling fans and windows.');
    return {
      tone,
      headline,
      stats: [
        { label: 'Above the mattress', value: len(Math.max(0, room), unit), note: `${len(least, unit)} to sit up, ${len(good, unit)} in comfort` },
        { label: 'Guardrail above the mattress', value: len(Math.max(0, rail), unit), note: `at least ${len(railMin, unit)}` },
        { label: 'Highest mattress for this ceiling', value: len(ceil - good, unit) },
      ],
      notes,
      alt: `Side view of a high bed in a room with a ceiling ${len(ceil, unit)} high, to scale: mattress top at ${len(mat, unit)}, ${len(Math.max(0, room), unit)} above it. ${headline}`,
      plan: { room, good, least, railLow },
    };
  },

  draw(values, result, unit) {
    const { room, least, railLow } = result.plan;
    const ceil = num(values, 'ceil');
    const above = Math.max(num(values, 'rail') - num(values, 'mat'), 0);
    // A bed taller than the room is in the answer, not in the drawing.
    const mat = Math.min(num(values, 'mat'), ceil);
    const railTop = Math.min(mat + above, ceil);
    const s = Math.min((WIDTH - 170) / 215, 310 / ceil);
    const y0 = 18;
    const floor = y0 + ceil * s;
    const Y = (cm: number) => floor - cm * s;
    const x = (WIDTH - 200 * s) / 2;
    const X = (cm: number) => x + cm * s;
    const left = x - 14;
    const right = X(200) + 14;

    let out = rect(left, y0, right - left, ceil * s, 'pl-floor');
    out += rect(left - 6, y0 - 7, right - left + 12, 7, 'pl-wall') + rect(left - 6, floor, right - left + 12, 7, 'pl-wall');
    out += rect(X(4), Y(Math.min(ceil, mat + Math.max(room, 0))), 192 * s, Math.max(0, room) * s, room < least ? 'pl-clash' : 'pl-zone');
    // Someone sitting up: about 75 cm from the seat to the top of the head.
    const cx = X(128);
    const seat = Y(mat);
    out += path(p`M${cx - 9 * s} ${seat}V${seat - 38 * s}Q${cx - 9 * s} ${seat - 50 * s} ${cx} ${seat - 50 * s}Q${cx + 9 * s} ${seat - 50 * s} ${cx + 9 * s} ${seat - 38 * s}V${seat - 12 * s}H${cx + 44 * s}V${seat}Z`, 'pl-person');
    out += circle(cx, seat - 63 * s, 11 * s, 'pl-head');
    // Bed frame, mattress, guardrail, ladder.
    out += rect(X(0), Y(railTop + 6), 6 * s, (railTop + 6) * s, 'pl-wood', 1) + rect(X(194), Y(railTop + 6), 6 * s, (railTop + 6) * s, 'pl-wood', 1);
    out += rect(X(6), Y(mat - 14), 188 * s, 10 * s, 'pl-wood', 1);
    out += rect(X(6), Y(mat), 188 * s, 15 * s, 'pl-key', 2 * s);
    out += rect(X(12), Y(mat + 9), 34 * s, 10 * s, 'pl-key', 4 * s);
    if (railTop - mat > 1) {
      out += rect(X(6), Y(railTop), 150 * s, 4.5 * s, railLow ? 'pl-clash' : 'pl-wood', 1);
      for (const at of [54, 102, 150]) out += rect(X(at), Y(railTop), 4 * s, (railTop - mat + 8) * s, railLow ? 'pl-clash' : 'pl-wood', 1);
    }
    out += path(p`M${X(166)} ${Y(railTop)}V${floor}M${X(186)} ${Y(railTop)}V${floor}`, 'pl-leg');
    for (let step = 28; step < mat - 8; step += 28) out += line(X(166), Y(step), X(186), Y(step), 'pl-leg');
    out += label(X(86), Y(Math.max(14, (mat - 14) / 2)), 'desk, drawers or second bed', 'pl-t pl-soft-t');

    out += dimV(Y(mat), floor, left - 32, len(num(values, 'mat'), unit), 'left');
    if (room > 0) out += dimV(y0, Y(mat), left - 32, len(room, unit), 'left');
    out += line(left - 26, Y(mat), X(6), Y(mat), 'pl-guide');
    out += dimV(Y(railTop), Y(mat), right + 14, len(above, unit));
    out += line(X(156), Y(railTop), right + 14, Y(railTop), 'pl-guide') + line(X(194), Y(mat), right + 14, Y(mat), 'pl-guide');
    out += label(WIDTH / 2, floor + 26, `ceiling ${len(ceil, unit)}`, 'pl-t pl-soft-t');
    return svg(floor + 36, out, result.alt);
  },
};

export default planner;
