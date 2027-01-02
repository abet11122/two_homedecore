import { dimH, dimV, fit, label, path, p, personTop, rect, svg, WIDTH } from '../draw.ts';
import { num, type Planner } from '../types.ts';
import { floorTo, len, rule, size } from '../units.ts';

/** Below this the keyboard hangs over the edge, whatever the screen does. */
const MIN_DEPTH = [45, 18] as const;
/** Bigger desks exist, but not for these rooms. */
const MAX = { w: [160, 64], d: [80, 32] } as const;

/** Widths and depths in centimeters and inches: the least that works, and a comfortable width. */
const NEEDS: Record<string, { w: [number, number]; good: [number, number]; d: [number, number]; what: string }> = {
  laptop: { w: [75, 30], good: [100, 40], d: [50, 20], what: 'a laptop' },
  one: { w: [75, 30], good: [100, 40], d: [60, 24], what: 'a monitor' },
  two: { w: [120, 48], good: [140, 55], d: [60, 24], what: 'two monitors' },
};

const planner: Planner = {
  id: 'desk-fit',
  title: 'Will a desk fit here?',
  name: 'Desk fit',
  fields: [
    { id: 'wall', kind: 'length', label: 'Free wall', min: 60, max: 300, value: [120, 48], help: 'Side to side, at the narrowest point.' },
    { id: 'depth', kind: 'length', label: 'Wall to whatever is behind you', min: 90, max: 350, value: [150, 60], help: 'The bed, the sofa or the opposite wall.' },
    {
      id: 'screen', kind: 'choice', label: 'What goes on the desk?', value: 'one',
      options: [{ value: 'laptop', label: 'Laptop' }, { value: 'one', label: 'One monitor' }, { value: 'two', label: 'Two monitors' }],
    },
    {
      id: 'route', kind: 'choice', label: 'Does anyone walk behind the chair?', value: 'no',
      options: [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }],
    },
  ],

  calc(values, unit) {
    const kind = NEEDS[String(values.screen)];
    const need = { w: rule(...kind.w, unit), good: rule(...kind.good, unit), d: rule(...kind.d, unit), what: kind.what };
    const route = values.route === 'yes';
    // Pushing back and standing up takes 75 cm. Someone seated takes about 50, and someone passing 60 more.
    const behind = route ? rule(110, 44, unit) : rule(75, 30, unit);
    // So the desk slides in between two walls.
    const slack = rule(2, 1, unit);
    const minDepth = rule(...MIN_DEPTH, unit);
    const freeDepth = num(values, 'depth') - behind;
    const freeWidth = num(values, 'wall') - slack;
    const w = Math.min(floorTo(freeWidth, unit), rule(...MAX.w, unit));
    const d = Math.min(floorTo(freeDepth, unit), rule(...MAX.d, unit));

    const short = need.d - freeDepth;
    const narrow = need.w - freeWidth;
    // A hair of tolerance: 54 in minus 30 in is not exactly 24 in once it is centimeters.
    const fits = short < 0.1 && narrow < 0.1;
    const shallow = !fits && narrow < 0.1 && freeDepth > minDepth - 0.1;
    const tone = fits ? (w >= need.good - 0.5 ? 'yes' : 'tight') : shallow ? 'tight' : 'no';

    const notes: string[] = [];
    let headline: string;
    if (fits) {
      headline = tone === 'yes'
        ? `Yes. A desk up to ${size(w, d, unit)} fits.`
        : `It fits, but it will be narrow: up to ${size(w, d, unit)}.`;
      if (tone === 'tight') notes.push(`${len(need.good, unit)} is a comfortable width for ${need.what}. Put the printer and the papers on a shelf above, not on the desk.`);
      notes.push(`That leaves about ${len(slack, unit)} of play, so the desk also slides in between two walls.`);
    } else if (shallow) {
      headline = `Only a shallow desk fits: ${size(w, d, unit)}.`;
      notes.push(
        values.screen === 'laptop'
          ? `That is ${len(short, unit)} less than a laptop needs to sit with room for your wrists. Choose one with a keyboard tray, or turn the desk sideways to the wall.`
          : `A monitor on its own stand needs about ${len(need.d, unit)}. On an arm fixed to the wall or the back of the desk, the stand goes and this depth works.`
      );
    } else if (narrow > 0) {
      headline = `No. This wall is ${len(narrow, unit)} too narrow for ${need.what}.`;
      notes.push(
        values.screen === 'two'
          ? `Two 24-inch monitors side by side are about ${len(rule(108, 43, unit), unit)} wide before the gap between them. One monitor fits from ${len(rule(...NEEDS.one.w, unit) + slack, unit)} of wall.`
          : `Look for a corner instead: a desk turned out from the wall only needs its short side here.`
      );
    } else {
      headline = `No. The room is ${len(minDepth - freeDepth, unit)} too shallow for a desk and a chair.`;
      notes.push('A fold-down wall desk, or a stool that goes right under the desktop, takes floor only while you work.');
    }
    if (route) notes.push(`Someone walking past needs about ${len(rule(60, 24, unit), unit)} behind you while you are seated, so the planner keeps ${len(behind, unit)} free.`);

    return {
      tone,
      headline,
      stats: tone === 'no'
        ? [
            { label: 'Needed for desk and chair', value: size(need.w + slack, need.d + behind, unit) },
            { label: 'What you have', value: size(num(values, 'wall'), num(values, 'depth'), unit) },
          ]
        : [
            { label: 'Largest desk', value: size(w, d, unit), note: 'width × depth' },
            { label: 'Left behind the desk', value: len(num(values, 'depth') - d, unit), note: route ? 'for the chair and for walking past' : 'to push the chair back and stand up' },
          ],
      notes,
      alt: `Plan seen from above, to scale: a wall ${len(num(values, 'wall'), unit)} wide and ${len(num(values, 'depth'), unit)} of floor in front of it. ${headline}`,
      plan: { w: tone === 'no' ? need.w : w, d: tone === 'no' ? need.d : d, behind, route, ok: tone !== 'no' },
    };
  },

  draw(values, result, unit) {
    const { w, d, behind, route, ok } = result.plan;
    const wall = num(values, 'wall');
    const depth = num(values, 'depth');
    const reach = Math.max(depth, d + behind);
    const span = Math.max(wall, w);
    const F = fit(span, reach, WIDTH - 124, 300);
    const s = F.s;
    const x0 = (WIDTH - wall * s) / 2;
    const y0 = 48;
    const x = (WIDTH - w * s) / 2;
    const mid = WIDTH / 2;
    const front = y0 + d * s;
    const end = y0 + depth * s;

    let out = rect(x0, y0, wall * s, depth * s, 'pl-floor');
    out += rect(x0 - 8, y0 - 8, wall * s + 16, 8, 'pl-wall');
    out += path(p`M${x0} ${y0}V${end}M${x0 + wall * s} ${y0}V${end}`, 'pl-edge');
    out += rect(x0, end, wall * s, 13, 'pl-block');
    out += rect(x, front, w * s, behind * s, ok ? 'pl-zone' : 'pl-clash');
    out += rect(x, y0, w * s, d * s, ok ? 'pl-wood' : 'pl-ghost', 2);

    const screens = values.screen === 'two' ? [-28.5, 28.5] : values.screen === 'one' ? [0] : [];
    for (const at of screens) {
      out += rect(mid + (at - 27) * s, y0 + 13 * s, 54 * s, 4.5 * s, 'pl-dark', 1);
      out += rect(mid + (at - 9) * s, y0 + 7 * s, 18 * s, 6 * s, 'pl-dark', 1);
    }
    if (values.screen === 'laptop') {
      out += rect(mid - 17 * s, y0 + Math.max(8, d - 36) * s, 34 * s, 24 * s, 'pl-dark', 2);
      out += rect(mid - 14 * s, y0 + (Math.max(8, d - 36) + 9) * s, 28 * s, 9 * s, 'pl-key', 1);
    } else if (d >= 42) {
      out += rect(mid - 21 * s, front - 18 * s, 42 * s, 12 * s, 'pl-key', 1);
    }
    out += rect(mid - 23 * s, front + 7 * s, 46 * s, 42 * s, 'pl-soft', 7 * s);
    out += rect(mid - 20 * s, front + 45 * s, 40 * s, 7 * s, 'pl-soft', 3 * s);
    if (route) {
      const y = front + 82 * s;
      out += path(p`M${x0 + 8} ${y}H${x0 + wall * s - 8}`, 'pl-way');
      out += personTop(x0 + Math.min(34, wall / 4) * s, y, s, 90);
    }

    out += dimH(x, x + w * s, y0 - 26, len(w, unit));
    const right = Math.max(x + w * s, x0 + wall * s) + 32;
    out += dimV(y0, front, right, len(d, unit));
    out += dimV(front, ok ? end : front + behind * s, right, len(ok ? depth - d : behind, unit));
    out += dimV(y0, end, Math.min(x, x0) - 32, len(depth, unit), 'left');
    const bottom = Math.max(end + 13, front + behind * s);
    out += label(mid, bottom + 20, 'bed, sofa or wall behind you', 'pl-t pl-soft-t');
    return svg(bottom + 32, out, result.alt);
  },
};

export default planner;
