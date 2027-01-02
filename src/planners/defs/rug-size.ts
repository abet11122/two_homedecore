import { dimH, dimV, label, rect, svg, WIDTH } from '../draw.ts';
import { num, type Pair, type Planner } from '../types.ts';
import { floorTo, len, rule, size, type Unit } from '../units.ts';

interface Rug { short: number; long: number; name: string }

const FT = 30.48;
/** The sizes shops stock: metric ones in Europe, whole feet in the US. Smallest first. */
const RUGS: Record<Unit, Rug[]> = {
  cm: [[120, 170], [140, 200], [160, 230], [200, 300], [240, 340], [300, 400]].map(([short, long]) => ({ short, long, name: `${short} × ${long} cm` })),
  in: [[4, 6], [5, 8], [6, 9], [8, 10], [9, 12], [10, 14]].map(([short, long]) => ({ short: short * FT, long: long * FT, name: `${short} × ${long} ft` })),
};

const BEDS: Record<string, { name: string; w: Pair; l: Pair }> = {
  twin: { name: 'twin or single bed', w: [90, 38], l: [200, 75] },
  full: { name: 'full or double bed', w: [140, 54], l: [200, 75] },
  queen: { name: 'queen bed', w: [160, 60], l: [200, 80] },
  king: { name: 'king bed', w: [180, 76], l: [200, 80] },
};

const planner: Planner = {
  id: 'rug-size',
  title: 'What size rug fits?',
  name: 'Rug size',
  fields: [
    {
      id: 'room', kind: 'choice', label: 'Which room?', value: 'living',
      options: [{ value: 'living', label: 'Living room' }, { value: 'bedroom', label: 'Bedroom' }],
    },
    { id: 'sofa', kind: 'length', label: 'Sofa width', min: 120, max: 320, value: [190, 76], show: (v) => v.room === 'living' },
    {
      id: 'bed', kind: 'choice', label: 'Bed', value: 'queen', show: (v) => v.room === 'bedroom',
      options: [{ value: 'twin', label: 'Twin' }, { value: 'full', label: 'Full' }, { value: 'queen', label: 'Queen' }, { value: 'king', label: 'King' }],
    },
    { id: 'rw', kind: 'length', label: 'Room, along the wall behind it', min: 150, max: 700, value: [360, 144] },
    { id: 'rl', kind: 'length', label: 'Room, out from that wall', min: 200, max: 700, value: [400, 156] },
  ],

  patch: (id, values) =>
    id !== 'room' ? undefined : values.room === 'bedroom' ? { rw: [300, 120], rl: [330, 132] } : { rw: [360, 144], rl: [400, 156] },

  calc(values, unit) {
    const living = values.room === 'living';
    const bed = BEDS[String(values.bed)];
    const width = living ? num(values, 'sofa') : rule(...bed.w, unit);
    const length = living ? 90 : rule(...bed.l, unit);
    const thing = living ? 'sofa' : bed.name;
    const rw = num(values, 'rw');
    const rl = num(values, 'rl');
    const bare = rule(20, 8, unit);
    // The rug starts under the front of the sofa, or a third of the way down the bed.
    const start = living ? 5 + length - rule(25, 10, unit) : length / 3;
    const beside = living ? rule(15, 6, unit) : rule(45, 18, unit);
    // Living room: front legs, the gap, a coffee table and room for feet. Bedroom: two thirds of the bed and a step.
    const goodShort = living ? rule(190, 72, unit) : length - start + rule(40, 15, unit);
    const minShort = living ? rule(150, 58, unit) : length - start + rule(15, 6, unit);
    const goodLong = width + 2 * beside;

    // Floor on each side of the bed, and the widest runner that lies flat in it.
    const aisle = (rw - width) / 2;
    const widest = Math.min(floorTo(aisle - rule(5, 2, unit), unit), rule(60, 24, unit));
    const runner = widest >= rule(40, 16, unit) - 0.01 ? widest : 0;

    const room = { long: rw - 2 * bare, short: rl - start - bare };
    const all = RUGS[unit].map((rug) => ({
      ...rug,
      fits: rug.long <= room.long + 1 && rug.short <= room.short + 1,
      good: rug.long >= goodLong - 1 && rug.short >= goodShort - 1,
      enough: rug.long >= width + (living ? 0 : beside) - 1 && rug.short >= minShort - 1,
    }));
    const pick = all.find((rug) => rug.fits && rug.good) ?? [...all].reverse().find((rug) => rug.fits && rug.enough);
    const largest = [...all].reverse().find((rug) => rug.fits);
    const wanted = all.find((rug) => rug.good);

    const notes: string[] = [];
    let headline: string;
    let tone: 'yes' | 'tight' | 'no';
    if (pick?.good) {
      tone = 'yes';
      headline = `Buy the ${pick.name} rug.`;
      const next = all[all.indexOf(pick) + 1];
      if (next?.fits) notes.push(`The ${next.name} fits the room as well. If the budget allows, the bigger one usually looks better.`);
    } else if (pick) {
      tone = 'tight';
      headline = `A ${pick.name} rug is the most this room takes.`;
      const short = pick.short < goodShort - 1;
      const why = pick.long < goodLong - 1
        ? living ? 'it stops close to the ends of the sofa' : 'the strip beside the bed is narrow'
        : living && short ? 'little of it is left in front of the coffee table' : 'little of it shows past the foot of the bed';
      notes.push(`It works, but ${why}.${wanted ? ` The size that would suit the ${thing} is ${wanted.name}, and it leaves too little bare floor here.` : ''}`);
    } else {
      tone = 'no';
      headline = living
        ? 'This room is too small for a rug under the sofa.'
        : runner ? 'Use runners here instead of one big rug.' : 'Leave the floor beside this bed bare.';
      notes.push(
        living
          ? `${largest ? `The largest that leaves bare floor around it is ${largest.name}. ` : ''}A round rug under the coffee table, clear of the sofa legs, looks deliberate. A small rectangle looks lost.`
          : runner
            ? `Two runners about ${size(runner, rule(150, 60, unit), unit)}, one on each side, put something warm where your feet land.`
            : `There is only ${len(Math.max(0, aisle), unit)} on each side, and a mat that narrow slides and catches your feet. A bed against the wall would give one side enough floor for a runner.`
      );
    }
    notes.push(
      living
        ? 'At least the front legs of every seat stand on the rug. That is what ties the group together.'
        : 'Lay it across the bed, under the lower two thirds. The part under the pillows is money you never see.'
    );
    notes.push(`Keep about ${len(bare, unit)} of bare floor at the walls, and tape the outline on the floor before you order.`);
    return {
      tone,
      headline,
      stats: [
        { label: 'Rug', value: pick ? pick.name : 'none' },
        { label: living ? 'Past each end of the sofa' : 'On each side of the bed', value: pick ? len((pick.long - width) / 2, unit) : 'none' },
        { label: living ? 'Out into the room' : 'Past the foot of the bed', value: pick ? len(living ? pick.short - rule(25, 10, unit) : start + pick.short - length, unit) : 'none' },
      ],
      notes,
      alt: `Room seen from above, to scale: ${size(rw, rl, unit)} with a ${thing}. ${headline}`,
      plan: { pick, start, width, length, living, runner },
    };
  },

  draw(values, result, unit) {
    const { pick, start, width, length, living, runner } = result.plan;
    const rw = num(values, 'rw');
    const rl = num(values, 'rl');
    const s = Math.min((WIDTH - 128) / rw, 340 / rl);
    const x0 = (WIDTH - rw * s) / 2;
    const y0 = 16;
    const mid = WIDTH / 2;
    const at = (cm: number) => y0 + cm * s;

    let out = rect(x0 - 7, y0 - 7, rw * s + 14, rl * s + 14, 'pl-wall') + rect(x0, y0, rw * s, rl * s, 'pl-floor');
    if (pick) {
      out += rect(mid - (pick.long / 2) * s, at(start), pick.long * s, pick.short * s, 'pl-rug', 1);
      out += rect(mid - (pick.long / 2) * s + 5, at(start) + 5, pick.long * s - 10, pick.short * s - 10, 'pl-rug-in');
    } else if (!living && runner) {
      const aisle = (rw - width) / 2;
      for (const side of [-1, 1]) out += rect(mid + side * (width / 2 + aisle / 2) * s - (runner / 2) * s, at(45), runner * s, Math.min(150, rl - 50) * s, 'pl-rug', 1);
    }
    const left = mid - (width / 2) * s;
    if (living) {
      const arm = 16 * s;
      out += rect(left, at(5), width * s, 24 * s, 'pl-soft', 5 * s);
      out += rect(left, at(5), arm, length * s, 'pl-soft', 5 * s) + rect(left + width * s - arm, at(5), arm, length * s, 'pl-soft', 5 * s);
      const seat = (width * s - 2 * arm) / 2;
      out += rect(left + arm, at(27), seat, (length - 24) * s, 'pl-soft', 4 * s) + rect(left + arm + seat, at(27), seat, (length - 24) * s, 'pl-soft', 4 * s);
      const table = Math.min((width * 2) / 3, 130);
      const ty = 5 + length + rule(42, 16, unit);
      if (ty + 55 < rl) out += rect(mid - (table / 2) * s, at(ty), table * s, 55 * s, 'pl-wood', 5 * s);
      if (ty + 55 < rl) out += dimV(at(5 + length), at(ty), mid, len(rule(42, 16, unit), unit));
    } else {
      out += rect(left, at(0), width * s, length * s, 'pl-key', 3);
      const pillow = width > 120 ? 2 : 1;
      for (let i = 0; i < pillow; i++) out += rect(left + (i * width * s) / pillow + 6 * s, at(8), (width * s) / pillow - 12 * s, 38 * s, 'pl-key', 5 * s);
      out += rect(left, at(62), width * s, (length - 62) * s, 'pl-soft', 3);
      for (const side of [-1, 1]) {
        const nx = mid + side * (width / 2 + 24) * s - 20 * s;
        if (nx > x0 && nx + 40 * s < x0 + rw * s) out += rect(nx, at(2), 40 * s, 38 * s, 'pl-wood', 2);
      }
    }
    if (pick) {
      const y = at(start + pick.short) - 15;
      out += dimH(left + width * s, mid + (pick.long / 2) * s, y, len((pick.long - width) / 2, unit));
      out += dimV(at(start), at(start + pick.short), x0 - 36, len(pick.short, unit), 'left');
      out += dimH(mid - (pick.long / 2) * s, mid + (pick.long / 2) * s, at(rl) + 27, len(pick.long, unit));
    }
    out += dimV(y0, at(rl), x0 + rw * s + 36, len(rl, unit));
    out += label(mid, at(rl) + (pick ? 52 : 28), `room ${len(rw, unit)} wide`, 'pl-t pl-soft-t');
    return svg(at(rl) + (pick ? 62 : 38), out, result.alt);
  },
};

export default planner;
