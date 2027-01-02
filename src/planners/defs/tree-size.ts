import { circle, dimH, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { feet, len, rule, type Unit } from '../units.ts';

/** Width as a share of height, from the sizes printed on artificial trees. */
const SHAPES: Record<string, { ratio: number; name: string }> = {
  full: { ratio: 0.62, name: 'full' },
  slim: { ratio: 0.42, name: 'slim' },
  pencil: { ratio: 0.3, name: 'pencil' },
};

const STEP: Record<Unit, number> = { cm: 15, in: 6 * 2.54 };

const planner: Planner = {
  id: 'tree-size',
  title: 'How big a Christmas tree fits?',
  name: 'Christmas tree size',
  fields: [
    { id: 'ceil', kind: 'length', label: 'Ceiling height', min: 200, max: 400, value: [240, 96] },
    { id: 'spot', kind: 'length', label: 'Free width of the spot', min: 50, max: 250, value: [110, 44], help: 'Wall to furniture, or to the edge of the walkway.' },
    {
      id: 'shape', kind: 'choice', label: 'Shape', value: 'slim',
      options: [{ value: 'full', label: 'Full' }, { value: 'slim', label: 'Slim' }, { value: 'pencil', label: 'Pencil' }],
    },
  ],

  calc(values, unit) {
    const ceil = num(values, 'ceil');
    const spot = num(values, 'spot');
    const shape = SHAPES[String(values.shape)];
    const top = rule(20, 8, unit);
    const byCeiling = ceil - top;
    const bySpot = spot / shape.ratio;
    const step = STEP[unit];
    const height = Math.floor(Math.min(byCeiling, bySpot, rule(300, 120, unit)) / step + 1e-6) * step;
    const across = height * shape.ratio;
    const fits = height >= rule(120, 48, unit) - 0.01;
    const lights = Math.round(height / 30.48) * 100;
    const tall = (cm: number) => (unit === 'cm' ? len(cm, unit) : feet(cm));

    const notes: string[] = [];
    if (bySpot < byCeiling - step && values.shape !== 'pencil') {
      const slimmer = values.shape === 'full' ? 'slim' : 'pencil';
      const more = Math.floor(Math.min(byCeiling, spot / SHAPES[slimmer].ratio) / step + 1e-6) * step;
      if (more > height) notes.push(`The width is what stops you, not the ceiling. A ${slimmer} tree could be ${tall(more)} here.`);
    }
    notes.push(`That leaves ${len(ceil - height, unit)} under the ceiling, enough for a topper. Measure the stand too, because tree heights are quoted with or without it.`);
    notes.push(`${lights} mini lights is the usual guide, about 100 for every foot (30 cm) of height.`);
    notes.push('Keep it at least 3 feet (1 m) from fireplaces, radiators, heaters and candles, and out of the way to the door.');
    return {
      tone: fits ? 'yes' : 'tight',
      headline: fits ? `A ${shape.name} tree up to ${tall(height)} tall fits.` : 'Only a tabletop tree fits in this spot.',
      stats: [
        { label: 'Tallest tree', value: tall(height) },
        { label: 'Width at the bottom', value: `about ${len(Math.round(across), unit)}` },
        { label: 'Mini lights', value: String(lights) },
      ],
      notes,
      alt: `A ${shape.name} tree ${tall(height)} tall under a ceiling ${len(ceil, unit)} high, in a spot ${len(spot, unit)} wide, drawn to scale.`,
      plan: { height, across },
    };
  },

  draw(values, result, unit) {
    const { height, across } = result.plan;
    const ceil = num(values, 'ceil');
    const spot = num(values, 'spot');
    const wide = Math.max(spot, across) + 60;
    const s = Math.min((WIDTH - 150) / wide, 310 / ceil);
    const y0 = 18;
    const floor = y0 + ceil * s;
    const Y = (cm: number) => floor - cm * s;
    const mid = WIDTH / 2;
    const left = mid - (wide / 2) * s;
    const right = mid + (wide / 2) * s;

    let out = rect(left, y0, wide * s, ceil * s, 'pl-floor');
    out += rect(mid - (spot / 2) * s, y0, spot * s, ceil * s, 'pl-zone');
    out += rect(left - 7, y0 - 7, wide * s + 14, 7, 'pl-wall') + rect(left - 7, floor, wide * s + 14, 7, 'pl-wall');
    const base = height * 0.11;
    out += rect(mid - 4 * s, Y(base + 4), 8 * s, base * s, 'pl-wood') + rect(mid - 16 * s, Y(5), 32 * s, 5 * s, 'pl-dark', 2);
    const green = height - base;
    for (let tier = 0; tier < 4; tier++) {
      const low = base + green * tier * 0.2;
      const half = (across / 2) * (1 - tier * 0.2);
      out += path(p`M${mid} ${Y(Math.min(height, low + green * 0.42))}L${mid + half * s} ${Y(low)}Q${mid} ${Y(low - 5)} ${mid - half * s} ${Y(low)}Z`, 'pl-tree');
    }
    for (const [dx, h] of [[-0.3, 0.2], [0.28, 0.24], [0, 0.33], [-0.2, 0.44], [0.2, 0.47], [0.03, 0.58], [-0.1, 0.68], [0.09, 0.76]]) out += circle(mid + dx * across * s, Y(height * h), 2.6, 'pl-light');
    out += dimV(Y(height), floor, left - 32, unit === 'cm' ? len(height, unit) : feet(height), 'left') + line(left - 26, Y(height), mid, Y(height), 'pl-guide');
    out += dimV(y0, Y(height), right + 14, len(ceil - height, unit));
    out += dimH(mid - (across / 2) * s, mid + (across / 2) * s, floor + 24, len(Math.round(across), unit));
    out += label(mid, floor + 48, `spot ${len(spot, unit)} wide`, 'pl-t pl-soft-t');
    return svg(floor + 58, out, result.alt);
  },
};

export default planner;
