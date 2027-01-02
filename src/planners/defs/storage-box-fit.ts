import { dimH, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner, type Preset } from '../types.ts';
import { len, rule, size, volume } from '../units.ts';

const PLACES: Record<string, { name: string; front: string; sizes: Preset }> = {
  bed: {
    name: 'under the bed', front: 'the side you pull from',
    sizes: { sw: [180, 72], sd: [70, 28], sh: [18, 7], bw: [40, 16], bd: [60, 24], bh: [14, 6], pull: [70, 28] },
  },
  cabinet: {
    name: 'in the cabinet', front: 'the door',
    sizes: { sw: [56, 22], sd: [52, 21], sh: [45, 18], op: [50, 20], bw: [25, 10], bd: [40, 16], bh: [20, 8] },
  },
  shelf: {
    name: 'on the shelf', front: 'the front edge',
    sizes: { sw: [95, 37], sd: [40, 16], sh: [34, 14], bw: [30, 12], bd: [38, 15], bh: [28, 11] },
  },
};

interface Layout { across: number; deep: number; face: number; back: number }

const planner: Planner = {
  id: 'storage-box-fit',
  title: 'How many boxes fit?',
  name: 'Storage box fit',
  fields: [
    {
      id: 'where', kind: 'choice', label: 'Where do they go?', value: 'bed',
      options: [{ value: 'bed', label: 'Under the bed' }, { value: 'cabinet', label: 'In a cabinet' }, { value: 'shelf', label: 'On a shelf' }],
    },
    { id: 'sw', kind: 'length', label: 'Space, side to side', min: 10, max: 220, value: [180, 72], help: 'Between the legs, the walls of the cabinet or the pipes.' },
    { id: 'sd', kind: 'length', label: 'Space, front to back', min: 10, max: 160, value: [70, 28] },
    { id: 'sh', kind: 'length', label: 'Lowest height', min: 6, max: 120, value: [18, 7], help: 'The lowest point decides: a rail, a hinge or the pipe.' },
    { id: 'op', kind: 'length', label: 'Door opening, side to side', min: 10, max: 200, value: [50, 20], help: 'Hinges and the frame make it smaller than the inside.', show: (v) => v.where === 'cabinet' },
    { id: 'pull', kind: 'length', label: 'Clear floor beside the bed', min: 0, max: 200, value: [70, 28], show: (v) => v.where === 'bed' },
    { id: 'bw', kind: 'length', label: 'Box, short side', min: 5, max: 120, value: [40, 16] },
    { id: 'bd', kind: 'length', label: 'Box, long side', min: 5, max: 120, value: [60, 24] },
    { id: 'bh', kind: 'length', label: 'Box height, with the lid', min: 3, max: 80, value: [14, 6] },
  ],

  patch: (id, values) => (id === 'where' ? PLACES[String(values.where)].sizes : undefined),

  calc(values, unit) {
    const where = String(values.where);
    const place = PLACES[where];
    const [sw, sd, sh, bw, bd, bh] = ['sw', 'sd', 'sh', 'bw', 'bd', 'bh'].map((id) => num(values, id));
    // Carpet, wheels and a lid that bulges need a little air above the box.
    const air = where === 'bed' ? rule(2, 1, unit) : rule(2, 0.75, unit);
    const opening = where === 'cabinet' ? num(values, 'op') - rule(1, 0.5, unit) : Infinity;
    const levels = where === 'bed' ? 1 : Math.min(3, Math.floor((sh - air) / bh + 1e-6));
    const tallEnough = sh - bh >= air - 1e-6;

    const layouts: Layout[] = [[bw, bd], [bd, bw]]
      .filter(([face]) => face <= opening + 1e-6)
      .map(([face, back]) => ({ face, back, across: Math.floor(sw / face + 1e-6), deep: Math.floor(sd / back + 1e-6) }));
    // Most boxes first; on a tie, the layout where nothing hides behind another box.
    const best = layouts.sort((a, b) => b.across * b.deep - a.across * a.deep || a.deep - b.deep)[0];
    const perLevel = best ? best.across * best.deep : 0;
    const count = tallEnough ? perLevel * Math.max(1, levels) : 0;

    const notes: string[] = [];
    let tone: 'yes' | 'tight' | 'no' = count ? 'yes' : 'no';
    let headline: string;
    if (!count) {
      headline = !tallEnough
        ? `Too tall. The space takes boxes up to ${len(Math.max(0, sh - air), unit)} high.`
        : !best
          ? `It will not go through the door. The opening takes boxes up to ${len(Math.max(0, opening), unit)} wide.`
          : 'Not one box fits this way round or the other.';
      if (tallEnough && best) notes.push(`The space is ${size(sw, sd, unit)} and the box is ${size(bw, bd, unit)}. Look for a box that is smaller on the side that sticks out.`);
      if (!tallEnough) notes.push(`Leave about ${len(air, unit)} above the box. ${where === 'bed' ? 'Carpet, wheels and a sagging slat use it up quickly.' : 'You need it to lift the box over the front lip.'}`);
    } else {
      headline = `${count === 1 ? 'One box fits' : `${count} boxes fit`} ${place.name}.`;
      if (best.deep > 1) notes.push('There is a second row behind the first. Put what you use once a year at the back.');
      if (levels > 1) notes.push(`They stack ${levels} high. Keep the daily things in the top box so nothing has to come off first.`);
      if (where === 'bed') {
        const pull = num(values, 'pull');
        if (pull < best.back - 0.5) {
          tone = 'tight';
          headline = `${count === 1 ? 'One box fits' : `${count} boxes fit`}, but they will not come all the way out.`;
          notes.push(`Each box is ${len(best.back, unit)} long in the direction you pull and there is ${len(pull, unit)} of clear floor. You can reach the front of the box, not the back.`);
        }
        notes.push('Push a cardboard box of the same size under the bed before you buy a set.');
      }
      if (where === 'cabinet') notes.push('Keep the shutoff valves and any hinges reachable, even if it costs you one box.');
      if (where === 'shelf') notes.push('Heavy boxes go on the lowest shelf. Anything above head height should be light enough to lift down with one hand.');
    }
    return {
      tone,
      headline,
      stats: [
        { label: 'Boxes', value: String(count), note: count && best.face === bd && bd !== bw ? 'long side facing you' : count ? 'short side facing you' : undefined },
        { label: 'They hold about', value: volume((count * bw * bd * bh) / 1000, unit) },
        { label: 'Air above the box', value: tallEnough ? len(sh - bh * Math.max(1, levels), unit) : 'none' },
      ],
      notes,
      alt: `The space from the front and from above, to scale: ${size(sw, sd, unit, sh)}. ${headline}`,
      plan: { best, count, levels: tallEnough ? Math.max(1, levels) : 0, place },
    };
  },

  draw(values, result, unit) {
    const { best, count, levels, place } = result.plan;
    const where = String(values.where);
    const [sw, sd, sh, bw, bd, bh] = ['sw', 'sd', 'sh', 'bw', 'bd', 'bh'].map((id) => num(values, id));
    const pull = where === 'bed' ? Math.min(num(values, 'pull'), Math.max(bd, 60)) : 0;
    const face = best?.face ?? Math.min(bw, bd);
    const back = best?.back ?? Math.max(bw, bd);
    const wide = Math.max(sw, face);
    const s = Math.min((WIDTH - 128) / wide, 320 / (Math.max(sh, bh) + Math.max(sd, back) + pull + 30));
    const x0 = (WIDTH - sw * s) / 2 - 24;
    const rows = count ? best.deep : 1;
    const cols = count ? best.across : 1;
    const gap = count ? (sw - cols * face) / (cols + 1) : (sw - face) / 2;
    const boxClass = count ? 'pl-wood' : 'pl-clash';

    // From the front.
    let y = 26;
    let out = label(x0, y - 9, 'From the front', 'pl-t pl-b', 'start');
    const frontTop = y + Math.max(0, bh - sh) * s + (where === 'bed' ? 12 : 6);
    const base = frontTop + sh * s;
    out += rect(x0, frontTop, sw * s, sh * s, 'pl-floor');
    out += rect(x0 - 7, frontTop - (where === 'bed' ? 12 : 6), sw * s + 14, where === 'bed' ? 12 : 6, where === 'bed' ? 'pl-soft' : 'pl-wall', where === 'bed' ? 3 : 0);
    out += rect(x0 - 7, base, sw * s + 14, 5, 'pl-wall');
    if (where === 'cabinet') {
      const op = Math.min(num(values, 'op'), sw);
      out += rect(x0, frontTop, ((sw - op) / 2) * s, sh * s, 'pl-block') + rect(x0 + ((sw + op) / 2) * s, frontTop, ((sw - op) / 2) * s, sh * s, 'pl-block');
    }
    for (let level = 0; level < Math.max(1, levels); level++)
      for (let c = 0; c < cols; c++)
        out += rect(x0 + (gap + c * (face + gap)) * s, base - (level + 1) * bh * s, face * s, bh * s, boxClass, 1.5);
    const right = Math.max(x0 + sw * s, x0 + (gap + face) * s) + 30;
    out += dimV(frontTop, base, right, len(sh, unit));

    // From above, lined up with the view from the front.
    y = base + 38;
    out += label(x0, y - 9, 'From above', 'pl-t pl-b', 'start');
    out += rect(x0, y, sw * s, sd * s, where === 'bed' ? 'pl-under' : 'pl-floor');
    if (where !== 'bed') out += rect(x0 - 7, y - 5, sw * s + 14, 5, 'pl-wall');
    const edge = y + sd * s;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        out += rect(x0 + (gap + c * (face + gap)) * s, edge - ((r + 1) * back + r * 1) * s, face * s, back * s, boxClass, 1.5);
    out += dimV(y, edge, right, len(sd, unit));
    out += line(x0, edge, x0 + sw * s, edge, 'pl-front');
    let end = edge;
    if (pull > 0) {
      end = edge + pull * s;
      out += rect(x0, edge, sw * s, pull * s, 'pl-zone');
      if (count) {
        const px = x0 + gap * s;
        out += rect(px, edge + Math.max(0, Math.min(back, num(values, 'pull')) - back) * s, face * s, Math.min(back, num(values, 'pull')) * s, 'pl-slide', 1.5);
        out += path(p`M${px + (face * s) / 2} ${edge + 8}v${Math.max(10, Math.min(back, num(values, 'pull')) * s - 20)}m-5 -6l5 6l5 -6`, 'pl-way');
      }
      out += dimV(edge, end, right, len(num(values, 'pull'), unit));
    }
    out += dimH(x0, x0 + sw * s, end + 20, len(sw, unit));
    out += label(x0 + (sw / 2) * s, end + 44, `front: ${place.front}`, 'pl-t pl-soft-t');
    return svg(end + 54, out, result.alt);
  },
};

export default planner;
