import { dimH, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Pair, type Planner } from '../types.ts';
import { len, rule } from '../units.ts';

/** Usual sizes of what stands below, filled in when the choice changes. */
const FURNITURE: Record<string, { name: string; w: Pair; h: Pair }> = {
  sofa: { name: 'sofa', w: [200, 80], h: [85, 34] },
  bed: { name: 'bed', w: [150, 60], h: [110, 44] },
  table: { name: 'table', w: [100, 40], h: [76, 30] },
};

const planner: Planner = {
  id: 'picture-height',
  title: 'Where does the nail go?',
  name: 'Picture and mirror height',
  fields: [
    {
      id: 'over', kind: 'choice', label: 'What is under it?', value: 'sofa',
      options: [
        { value: 'sofa', label: 'Sofa' },
        { value: 'bed', label: 'Bed' },
        { value: 'table', label: 'Table' },
        { value: 'none', label: 'Nothing' },
      ],
    },
    { id: 'fw', kind: 'length', label: 'Width of the furniture', min: 60, max: 300, value: [200, 80], show: (v) => v.over !== 'none' },
    { id: 'fh', kind: 'length', label: 'Height of the furniture', min: 30, max: 150, value: [85, 34], help: 'To the top of the sofa back, headboard or tabletop.', show: (v) => v.over !== 'none' },
    { id: 'w', kind: 'length', label: 'Frame width', min: 10, max: 200, value: [60, 24] },
    { id: 'h', kind: 'length', label: 'Frame height', min: 10, max: 200, value: [80, 32] },
    {
      id: 'n', kind: 'choice', label: 'How many, side by side?', value: '2',
      options: [{ value: '1', label: 'One' }, { value: '2', label: 'Two' }, { value: '3', label: 'Three' }],
    },
    { id: 'drop', kind: 'length', label: 'Top of the frame to the hook', min: 0, max: 30, value: [5, 2], help: 'Pull the wire up tight, then measure from the top edge down to it.' },
  ],

  patch(id, values) {
    const piece = id === 'over' ? FURNITURE[String(values.over)] : undefined;
    return piece && { fw: piece.w, fh: piece.h };
  },

  calc(values, unit) {
    const over = FURNITURE[String(values.over)];
    const w = num(values, 'w');
    const h = num(values, 'h');
    const n = Number(values.n);
    const gap = rule(20, 8, unit);
    const between = rule(5, 2, unit);
    const centerLine = rule(145, 57, unit);
    const bottom = over ? num(values, 'fh') + gap : centerLine - h / 2;
    const nail = bottom + h - num(values, 'drop');
    const group = n * w + (n - 1) * between;
    const step = w + between;
    const fw = num(values, 'fw');
    const ratio = over ? group / fw : 0;
    const center = bottom + h / 2;

    const notes: string[] = [];
    let tone: 'yes' | 'tight' | 'no' = 'yes';
    if (over && ratio < 0.5) {
      tone = 'tight';
      notes.push(`At ${len(group, unit)} wide it will look small over a ${len(fw, unit)} ${over.name}. About two thirds of the width, ${len((fw * 2) / 3, unit)}, looks settled: add a second frame or choose a larger one.`);
    } else if (over && ratio > 1) {
      tone = 'tight';
      notes.push(`At ${len(group, unit)} it is wider than the ${over.name} below it. Aim for about two thirds of the width, ${len((fw * 2) / 3, unit)}.`);
    }
    if (bottom < 0) {
      tone = 'no';
      notes.push('This frame is taller than twice the usual center height. Stand it on the floor, lean it and fix the top to the wall.');
    }
    if (n > 1) {
      const offsets = n === 2
        ? `The nails go ${len(step / 2, unit)} to the left and right of that mark.`
        : `One nail goes on that mark and the other two ${len(step, unit)} to each side.`;
      notes.push(`Mark the middle of the ${over ? over.name : 'wall'} first. ${offsets} That leaves ${len(between, unit)} between the frames.`);
    }
    notes.push(
      over
        ? `The gap of ${len(gap, unit)} keeps the picture and the ${over.name} reading as one group. Anything from ${len(rule(15, 6, unit), unit)} to ${len(rule(25, 10, unit), unit)} works.`
        : `The middle of the picture sits ${len(centerLine, unit)} from the floor, about eye level for someone standing. In a room where people sit, go a little lower.`
    );
    const many = n > 1 ? 'nails' : 'nail';
    return {
      tone,
      headline: tone === 'no' ? 'Too tall to hang at the usual height.' : `Put the ${many} ${len(nail, unit)} above the floor.`,
      stats: [
        { label: n > 1 ? 'Nails, from the floor' : 'Nail, from the floor', value: len(Math.max(0, nail), unit) },
        { label: 'Bottom edge', value: len(Math.max(0, bottom), unit), note: over ? `${len(gap, unit)} above the ${over.name}` : undefined },
        n > 1
          ? { label: 'Between the nails', value: len(step, unit) }
          : { label: 'Middle of the picture', value: len(center, unit) },
      ],
      notes,
      alt: `Wall seen from the front, to scale: ${n === 1 ? 'one frame' : `${n} frames`} ${len(w, unit)} wide and ${len(h, unit)} high${over ? ` above a ${over.name} ${len(fw, unit)} wide` : ''}. Nail height ${len(Math.max(0, nail), unit)} from the floor.`,
      plan: { bottom: Math.max(0, bottom), nail, group, step, n, gap },
    };
  },

  draw(values, result, unit) {
    const { bottom, nail, group, step, n, gap } = result.plan;
    const over = FURNITURE[String(values.over)];
    const w = num(values, 'w');
    const h = num(values, 'h');
    const fw = over ? num(values, 'fw') : 0;
    const fh = num(values, 'fh');
    const tall = Math.max(215, bottom + h + 12);
    const wide = Math.max(fw, group, 120);
    const s = Math.min((WIDTH - 130) / wide, 300 / tall);
    const floor = 34 + tall * s;
    const mid = WIDTH / 2 + 12;
    const Y = (cm: number) => floor - cm * s;
    const X = (cm: number) => mid + cm * s;

    let out = rect(62, 10, WIDTH - 72, floor - 10, 'pl-floor');
    out += rect(62, floor, WIDTH - 72, 7, 'pl-wall');
    if (values.over === 'sofa') {
      out += rect(X(-fw / 2 + 8), Y(fh), (fw - 16) * s, (fh - 30) * s, 'pl-soft', 8 * s);
      out += rect(X(-fw / 2), Y(Math.min(62, fh)), 18 * s, (Math.min(62, fh) - 12) * s, 'pl-soft', 6 * s);
      out += rect(X(fw / 2 - 18), Y(Math.min(62, fh)), 18 * s, (Math.min(62, fh) - 12) * s, 'pl-soft', 6 * s);
      out += rect(X(-fw / 2 + 16), Y(Math.min(45, fh - 4)), (fw - 32) * s, 31 * s, 'pl-soft', 5 * s);
      out += path(p`M${X(-fw / 2 + 8)} ${Y(12)}V${floor}M${X(fw / 2 - 8)} ${Y(12)}V${floor}`, 'pl-leg');
    } else if (values.over === 'bed') {
      out += rect(X(-fw / 2), Y(fh), fw * s, (fh - 20) * s, 'pl-wood', 5 * s);
      out += rect(X(-fw / 2 + 2), Y(58), (fw - 4) * s, 46 * s, 'pl-key', 6 * s);
      out += rect(X(-fw / 2 + 10), Y(72), (fw / 2 - 14) * s, 20 * s, 'pl-key', 7 * s);
      out += rect(X(4), Y(72), (fw / 2 - 14) * s, 20 * s, 'pl-key', 7 * s);
      out += rect(X(-fw / 2 + 2), Y(46), (fw - 4) * s, 34 * s, 'pl-soft', 4 * s);
    } else if (values.over === 'table') {
      out += rect(X(-fw / 2), Y(fh), fw * s, 4 * s, 'pl-wood', 1);
      out += path(p`M${X(-fw / 2 + 4)} ${Y(fh - 4)}V${floor}M${X(fw / 2 - 4)} ${Y(fh - 4)}V${floor}`, 'pl-leg');
    }
    for (let i = 0; i < n; i++) {
      const at = (i - (n - 1) / 2) * step;
      const mat = Math.min(w, h) * 0.13;
      out += rect(X(at - w / 2), Y(bottom + h), w * s, h * s, 'pl-frame', 1);
      if (Math.min(w, h) > 18) out += rect(X(at - w / 2 + mat), Y(bottom + h - mat), (w - 2 * mat) * s, (h - 2 * mat) * s, 'pl-art');
      if (result.tone !== 'no') out += path(p`M${X(at) - 6} ${Y(nail)}h12M${X(at)} ${Y(nail) - 6}v12`, 'pl-nail');
    }
    if (result.tone !== 'no') {
      out += line(44, Y(nail), X(-group / 2), Y(nail), 'pl-guide');
      out += dimV(Y(nail), floor, 36, len(nail, unit), 'left');
    }
    if (over) out += dimV(Y(bottom), Y(fh), Math.min(X(fw / 2 - Math.min(20, fw / 6)), WIDTH - 62), len(gap, unit));
    out += dimH(X(-group / 2), X(group / 2), Y(bottom + h) - 14, len(group, unit));
    out += label(mid, floor + 26, over ? `${over.name}, ${len(fw, unit)} wide` : 'floor', 'pl-t pl-soft-t');
    return svg(floor + 36, out, result.alt);
  },
};

export default planner;
