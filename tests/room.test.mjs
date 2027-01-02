/** The room planner: the ready-made rooms work, real problems are found, and a plan survives its link. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, LIMITS, add, box, decode, encode, inspect, settleAll, turned } from '../src/planners/room/model.ts';
import { PRESETS, build, emptyRoom } from '../src/planners/room/presets.ts';
import { roomSvg } from '../src/planners/room/draw.ts';
import { summary } from '../src/planners/room/summary.ts';
import { guidePlanners } from '../src/data/guidePlanners.ts';

const UNITS = ['cm', 'in'];
const room = (...items) => ({
  w: 360, d: 360,
  door: { side: 's', at: 20, size: 80, opens: 'in', hinge: 'start' },
  window: { side: 'n', at: 120, size: 120 },
  items: items.map(([kind, x, y, turn = 0, w = KINDS[kind].w[0], d = KINDS[kind].d[0]]) => ({ kind, x, y, w, d, turn })),
});
const problems = (plan, unit = 'cm') => inspect(plan, unit).issues.map(({ text }) => text).join(' ');

test('every ready-made room works in both units', () => {
  for (const preset of PRESETS) {
    for (const unit of UNITS) {
      const plan = build(preset, unit);
      const report = inspect(plan, unit);
      assert.equal(report.tone, 'yes', `${preset.id} in ${unit}: ${problems(plan, unit)}`);
      assert.ok(report.narrowest >= 59, `${preset.id} in ${unit} narrows to ${report.narrowest}`);
      // Whole centimeters or quarter inches, so nobody has to measure 32.37 inches.
      for (const value of [plan.w, plan.d, plan.door.at, plan.window?.at ?? 0, ...plan.items.flatMap(({ x, y, w, d }) => [x, y, w, d])]) {
        const steps = unit === 'cm' ? value * 2 : (value / 2.54) * 4;
        assert.ok(Math.abs(steps - Math.round(steps)) < 0.02, `${preset.id} in ${unit} has a length of ${value} cm`);
      }
      const words = JSON.stringify(summary(plan, report, unit));
      const drawing = roomSvg(plan, report, 'A room', { unit });
      assert.doesNotMatch(words + drawing, /NaN|undefined|Infinity/, preset.id);
    }
  }
  for (const slots of Object.values(guidePlanners)) for (const slot of slots) if ('room' in slot) assert.ok(PRESETS.some(({ id }) => id === slot.room), slot.room);
});

test('an empty room has nothing to complain about', () => {
  for (const unit of UNITS) assert.equal(inspect(emptyRoom(unit), unit).tone, 'yes');
});

test('the real problems are found', () => {
  assert.match(problems(room(['queen', 20, 150])), /The door runs into the queen bed/);
  assert.match(problems(room(['wardrobe', 200, 0], ['queen', 200, 125])), /wardrobe needs 90 cm of clear floor to open the doors/);
  assert.match(problems(room(['desk', 0, 0], ['sofa', 0, 125])), /desk needs 75 cm of clear floor to push the chair back/);
  assert.match(problems(room(['shelf', 140, 0])), /stands in front of the window/);
  assert.match(problems(room(['queen', 100, 0], ['dresser', 150, 20])), /overlap/);
  assert.match(problems(room(['sofa', 0, 200, 0, 330], ['armchair', 200, 20])), /no way through to|turn sideways/);
  assert.match(problems(room(['queen', 0, 0, 0, 365])), /is longer than the room/);
});

test('things that are fine stay quiet', () => {
  assert.equal(problems(room(['queen', 100, 0])), '', 'a bed in the middle of its wall');
  assert.equal(problems(room(['rug', 60, 100], ['coffee', 120, 150])), '', 'a table on a rug');
  assert.equal(problems(room(['desk', 120, 0], ['chair', 157, 45, 180])), '', 'a desk at the window with its chair pushed in');
});

test('new furniture lands inside the room and starts no trouble in an empty one', () => {
  for (const unit of UNITS) {
    for (const kind of Object.keys(KINDS)) {
      const plan = emptyRoom(unit);
      const item = add(plan, kind, unit);
      const b = box(item);
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= plan.w + 0.1 && b.y + b.h <= plan.d + 0.1, `${kind} is outside the room`);
      const full = { ...plan, items: [item] };
      assert.equal(inspect(full, unit).tone, 'yes', `${kind} in ${unit}: ${problems(full, unit)}`);
      const around = turned(full, turned(full, turned(full, turned(full, item))));
      assert.equal(around.turn, item.turn);
    }
  }
});

test('a plan comes back from its link the way it went in', () => {
  for (const preset of PRESETS) {
    for (const unit of UNITS) {
      const plan = build(preset, unit);
      const back = decode(encode(plan));
      assert.equal(back.items.length, plan.items.length, preset.id);
      assert.deepEqual([back.door.side, back.door.opens, back.door.hinge, back.window?.side], [plan.door.side, plan.door.opens, plan.door.hinge, plan.window?.side]);
      const numbers = ({ w, d, door, window, items }) => [w, d, door.at, door.size, window?.at ?? 0, window?.size ?? 0, ...items.flatMap((item) => [item.x, item.y, item.w, item.d, item.turn])];
      const [before, after] = [numbers(plan), numbers(back)];
      before.forEach((value, i) => assert.ok(Math.abs(value - after[i]) <= 0.11, `${preset.id} ${unit}: ${value} became ${after[i]}`));
      assert.equal(inspect(back, unit).tone, 'yes', `${preset.id} in ${unit} after its link`);
      assert.match(encode(plan), /^[a-z0-9_~.-]+$/i, 'the link needs no escaping');
    }
  }
});

test('an odd link never breaks the page', () => {
  for (const text of ['', 'rubbish', '1x1', '99999x10', 'NaNxNaN', '300x', '~~~~', '<script>x300']) assert.equal(decode(text), undefined, text);
  for (const text of ['300x300', '300x300~d~v', '300x300~d_q_1_1_i_s~v_n_NaN_100', '300x300~d_s_0_80_i_s~v~__proto___1_1_50_50_0', `300x300~d_s_9999_80_i_s~v~queen_-500_9999_160_200_0~queen_0_0_1e9_200_0~sofa_0_0_210_90_45${'~plant_1_1_40_40_0'.repeat(300)}`]) {
    const plan = decode(text);
    assert.ok(plan, text);
    assert.ok(plan.items.length <= 40);
    for (const item of plan.items) {
      const b = box(item);
      assert.ok(Object.hasOwn(KINDS, item.kind) && b.x >= 0 && b.y >= 0 && b.x + b.w <= plan.w + 0.1 && b.y + b.h <= plan.d + 0.1, text.slice(0, 60));
    }
    assert.doesNotMatch(roomSvg(plan, inspect(plan, 'cm'), 'A room', { unit: 'cm' }), /NaN|undefined|Infinity/);
  }
});

test('the largest and the smallest rooms are quick and sane', () => {
  for (const size of LIMITS.room) {
    const plan = settleAll({ ...emptyRoom('cm'), w: size, d: size, items: size > 500 ? Array.from({ length: 40 }, (_, i) => ({ kind: 'chair', x: (i % 8) * 140, y: Math.floor(i / 8) * 200, w: 46, d: 50, turn: 0 })) : [] });
    const start = performance.now();
    const report = inspect(plan, 'cm');
    assert.ok(report.headline);
    assert.ok(performance.now() - start < 1500, `a ${size} cm room took ${Math.round(performance.now() - start)} ms`);
  }
});
