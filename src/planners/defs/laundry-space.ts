import { circle, dimH, dimV, label, line, path, p, rect, svg, WIDTH } from '../draw.ts';
import { num, type Pair, type Planner } from '../types.ts';
import { len, range, rule } from '../units.ts';

/** Slim rolling carts are sold in about these widths. */
const CARTS: Pair[] = [[12, 5], [15, 6], [20, 8], [25, 10], [30, 12], [40, 16]];

const planner: Planner = {
  id: 'laundry-space',
  title: 'Is there room around the washer?',
  name: 'Laundry space',
  fields: [
    {
      id: 'type', kind: 'choice', label: 'Washer', value: 'front',
      options: [{ value: 'front', label: 'Front-loader' }, { value: 'top', label: 'Top-loader' }],
    },
    { id: 'room', kind: 'length', label: 'Wall behind it to whatever is opposite', min: 100, max: 400, value: [200, 80], help: 'The opposite wall, a counter or the closet doors.' },
    { id: 'md', kind: 'length', label: 'Depth of the machine', min: 40, max: 95, value: [70, 28] },
    { id: 'mh', kind: 'length', label: 'Height of the machine', min: 75, max: 130, value: [98, 39], show: (v) => v.type === 'front' },
    { id: 'lid', kind: 'length', label: 'Floor to the top of the open lid', min: 90, max: 170, value: [145, 57], help: 'Open it all the way and measure. Most are between 54 and 58 in (137–148 cm).', show: (v) => v.type === 'top' },
    { id: 'gap', kind: 'length', label: 'Gap beside the machine', min: 0, max: 80, value: [22, 9], help: 'At the narrowest point, past the hose and the baseboard.' },
  ],

  calc(values, unit) {
    const front = values.type === 'front';
    const behind = rule(10, 4, unit);
    const clear = num(values, 'room') - num(values, 'md') - behind;
    const least = front ? rule(105, 42, unit) : rule(75, 30, unit);
    const good = front ? rule(120, 48, unit) : rule(90, 36, unit);
    const shelf = front ? num(values, 'mh') + rule(40, 16, unit) : num(values, 'lid') + rule(3, 1, unit);
    const play = rule(4, 1.5, unit);
    const cart = [...CARTS].reverse().find((width) => rule(...width, unit) <= num(values, 'gap') - play + 0.01);
    const cartWidth = cart ? rule(...cart, unit) : 0;

    const notes: string[] = [];
    let tone: 'yes' | 'tight' | 'no';
    let headline: string;
    if (clear >= good - 0.01) {
      tone = 'yes';
      headline = `Yes. There is ${len(clear, unit)} of clear floor in front.`;
    } else if (clear >= least - 0.01) {
      tone = 'tight';
      headline = `Just enough: ${len(clear, unit)} of clear floor in front.`;
      notes.push(`${len(good, unit)} is comfortable. This works as long as nobody has to walk through while you ${front ? 'crouch at the door' : 'unload'}.`);
    } else {
      tone = 'no';
      headline = `Too tight. Only ${len(Math.max(0, clear), unit)} is left in front.`;
      notes.push(front
        ? `A front-loader needs about ${len(least, unit)} so the door opens and you can crouch in front of it. Taking off the closet doors, or a top-loader, needs less floor.`
        : `You need about ${len(least, unit)} to stand and lift wet washing out.`);
    }
    notes.push(front
      ? `A shelf from ${len(shelf, unit)} up leaves room to stand a basket on top of the machine and still reach the detergent.`
      : `Nothing lower than ${len(shelf, unit)}, or the lid hits it. Add a little if the lid opens past upright.`);
    notes.push(cart
      ? `A cart ${len(cartWidth, unit)} wide rolls in and out of the gap. The other ${len(num(values, 'gap') - cartWidth, unit)} is for the baseboard and the hose.`
      : 'The gap is too narrow for a rolling cart. Use it for the ironing board or a drying rack that folds flat.');
    notes.push(`The sketch leaves ${len(behind, unit)} behind the machine for hoses and air. Your manual has the last word.`);
    return {
      tone,
      headline,
      stats: [
        { label: 'Clear floor in front', value: len(Math.max(0, clear), unit), note: `${range(least, good, unit)} needed` },
        { label: 'Lowest shelf above it', value: len(shelf, unit), note: 'from the floor' },
        { label: 'Cart for the gap', value: cart ? len(cartWidth, unit) : 'none' },
      ],
      notes,
      alt: `A ${front ? 'front-loading' : 'top-loading'} washer from the side and from the front, to scale, with ${len(Math.max(0, clear), unit)} of floor in front of it. ${headline}`,
      plan: { clear, least, shelf, behind, cartWidth, front },
    };
  },

  draw(values, result, unit) {
    const { clear, least, shelf, behind, cartWidth, front } = result.plan;
    const room = num(values, 'room');
    const md = num(values, 'md');
    const gap = num(values, 'gap');
    const body = front ? num(values, 'mh') : Math.min(num(values, 'lid') - 30, 112);
    const high = Math.max(190, shelf + 30);
    const wide = 68;
    const s = Math.min((WIDTH - 128) / (room + wide + gap), 215 / high);
    const y0 = 34;
    const floor = y0 + high * s;
    const Y = (cm: number) => floor - cm * s;
    const a = 60;
    const X = (cm: number) => a + cm * s;
    const b = WIDTH - 14 - (wide + gap) * s;

    // From the side.
    let out = label(a, y0 - 14, 'From the side', 'pl-t pl-b', 'start') + label(b, y0 - 14, 'From the front', 'pl-t pl-b', 'start');
    out += rect(a, y0, room * s, high * s, 'pl-floor') + rect(a - 6, y0, 6, high * s + 6, 'pl-wall') + rect(a, floor, room * s, 6, 'pl-wall');
    out += rect(X(room), y0, 5, high * s + 6, 'pl-block');
    out += rect(X(behind + md), Y(Math.min(high, 170)), Math.max(0, clear) * s, Math.min(high, 170) * s, clear >= least ? 'pl-zone' : 'pl-clash');
    out += rect(X(behind), Y(body), md * s, body * s, 'pl-key', 2);
    if (front) {
      out += path(p`M${X(behind + md)} ${Y(66)}h${46 * s}`, 'pl-door') + path(p`M${X(behind + md)} ${Y(66)}v${-24 * s}m0 ${48 * s}v${-24 * s}`, 'pl-leg');
    } else {
      const lid = num(values, 'lid');
      out += path(p`M${X(behind + 8)} ${Y(body)}V${Y(lid)}`, 'pl-door');
      out += rect(X(behind), Y(body + 10), 9 * s, 10 * s, 'pl-key', 1);
    }
    out += rect(a, Y(shelf + 2.5), 27 * s, 2.5 * s, 'pl-wood') + rect(a + 4 * s, Y(shelf + 22), 10 * s, 19.5 * s, 'pl-soft', 2) + rect(a + 16 * s, Y(shelf + 15), 8 * s, 12.5 * s, 'pl-key', 2);
    out += dimV(Y(shelf), floor, 27, len(shelf, unit), 'left') + line(33, Y(shelf), a, Y(shelf), 'pl-guide');
    if (clear > 0) out += dimH(X(behind + md), X(room), floor + 24, len(clear, unit));
    out += dimH(a, X(behind + md), floor + 24, len(behind + md, unit));

    // From the front.
    out += rect(b, y0, (wide + gap) * s, high * s, 'pl-floor') + rect(b, floor, (wide + gap) * s, 6, 'pl-wall') + rect(b + (wide + gap) * s, y0, 5, high * s + 6, 'pl-wall');
    out += rect(b, Y(body), wide * s, body * s, 'pl-key', 2);
    if (front) out += circle(b + (wide / 2) * s, Y(body * 0.5), 22 * s, 'pl-glass') + circle(b + (wide / 2) * s, Y(body * 0.5), 16 * s, 'pl-key');
    else out += rect(b + 4 * s, Y(num(values, 'lid')), (wide - 8) * s, (num(values, 'lid') - body) * s, 'pl-glass', 2);
    out += line(b + 3 * s, Y(body - 12), b + (wide - 3) * s, Y(body - 12), 'pl-fold');
    out += rect(b, Y(shelf + 2.5), (wide + gap) * s, 2.5 * s, 'pl-wood');
    for (const [at, w, tall, c] of [[5, 12, 20, 'pl-soft'], [20, 9, 14, 'pl-key'], [32, 20, 17, 'pl-wood']] as Array<[number, number, number, string]>) out += rect(b + at * s, Y(shelf + 2.5 + tall), w * s, tall * s, c, 2);
    if (cartWidth) {
      const cx = b + (wide + (gap - cartWidth) / 2) * s;
      out += rect(cx, Y(85), cartWidth * s, 79 * s, 'pl-wood', 1.5);
      for (const at of [60, 35]) out += line(cx, Y(at), cx + cartWidth * s, Y(at), 'pl-leg');
      out += circle(cx + 3 * s, Y(3), 2.6 * s, 'pl-dark') + circle(cx + (cartWidth - 3) * s, Y(3), 2.6 * s, 'pl-dark');
    }
    if (gap > 0) out += dimH(b + wide * s, b + (wide + gap) * s, floor + 36, len(gap, unit));
    return svg(floor + 46, out, result.alt);
  },
};

export default planner;
