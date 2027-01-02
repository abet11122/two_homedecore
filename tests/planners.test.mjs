/**
 * The planners: no nonsense at any size, no promise the room cannot keep, and
 * every guide and page they are wired to. Run with `npm test` (Node 22.18+).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { planners } from '../src/planners/index.ts';
import { defaults } from '../src/planners/types.ts';
import { textWidth } from '../src/planners/draw.ts';
import { tie } from '../src/planners/markup.ts';
import { feet, floorTo, fromField, inches, len, rule, toField } from '../src/planners/units.ts';
import { ROOM, SAMPLE_ROOMS, allPlanners, plannerPages, quickRows, roomPage, roomPlanners } from '../src/data/plannerPages.ts';
import { guidePlanners } from '../src/data/guidePlanners.ts';
import { guidePicks } from '../src/data/guidePicks.ts';

const UNITS = ['cm', 'in'];
const post = (id) => new URL(`../src/content/posts/${id}.md`, import.meta.url);
const read = (id) => readFileSync(post(id), 'utf8');
/** The same seed every time, so a failure can be repeated. */
const random = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

/** The drawing and the words hold real numbers, and every tag is closed. */
function sane(planner, values, unit) {
  const where = `${planner.id} ${unit} ${JSON.stringify(values)}`;
  const result = planner.calc(values, unit);
  assert.match(result.tone, /^(yes|tight|no)$/, where);
  const words = [result.headline, result.alt, ...result.notes, ...result.stats.flatMap(({ label, value, note = '' }) => [label, value, note])].join(' ');
  assert.ok(result.headline && result.alt && result.stats.length, `${where}: something is empty`);
  assert.doesNotMatch(words, /NaN|undefined|null|Infinity|\[object|−|-\d/, `${where}: ${words}`);
  assert.ok(result.notes.length <= 5, `${where}: ${result.notes.length} notes`);

  const drawing = planner.draw(values, result, unit);
  assert.match(drawing, /^<svg [^>]*viewBox="0 0 420 \d+(\.\d+)?"/, where);
  assert.doesNotMatch(drawing, /NaN|undefined|Infinity/, where);
  assert.doesNotMatch(drawing, /(width|height|r)="-/, `${where}: a negative size in the drawing`);
  const open = [];
  for (const [, close, name, rest] of drawing.matchAll(/<(\/?)([a-z]+)([^>]*)>/gi)) {
    if (close) assert.equal(open.pop(), name, `${where}: tags do not match`);
    else if (!rest.endsWith('/')) open.push(name);
  }
  assert.deepEqual(open, [], where);

  // Every word can be read: inside the drawing, and not on top of another one.
  const height = Number(/viewBox="0 0 420 ([\d.]+)"/.exec(drawing)[1]);
  const labels = [...drawing.matchAll(/<text class="[^"]*" x="([\d.-]+)" y="([\d.-]+)" text-anchor="(\w+)">([^<]*)</g)].map(([, x, y, anchor, text]) => {
    const w = textWidth(text);
    return { text, left: Number(x) - (anchor === 'end' ? w : anchor === 'middle' ? w / 2 : 0), w, y: Number(y) };
  });
  assert.ok(labels.length, `${where}: a drawing without a figure`);
  for (const [i, a] of labels.entries()) {
    assert.ok(a.left >= 0 && a.left + a.w <= 420 && a.y >= 9 && a.y <= height, `${where}: "${a.text}" runs off the drawing`);
    for (const b of labels.slice(i + 1)) {
      const across = Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left);
      assert.ok(across < 4 || Math.abs(a.y - b.y) >= 9, `${where}: "${a.text}" is on top of "${b.text}"`);
    }
  }
  return result;
}

for (const planner of Object.values(planners)) {
  test(`${planner.id}: makes sense at every size`, () => {
    for (const unit of UNITS) {
      const start = defaults(planner, unit);
      assert.equal(sane(planner, start, unit).tone, 'yes', `${planner.id}: the starting sizes should fit`);
      for (const field of planner.fields) {
        const tries = field.kind === 'choice' ? field.options.map(({ value }) => value) : [field.min, field.max];
        for (const value of tries) sane(planner, { ...start, [field.id]: value, ...defaultsFor(planner, field.id, { ...start, [field.id]: value }, unit) }, unit);
      }
      const next = random(7);
      for (let i = 0; i < 400; i++) {
        const values = Object.fromEntries(planner.fields.map((field) => {
          if (field.kind === 'choice') return [field.id, field.options[Math.floor(next() * field.options.length)].value];
          const value = field.min + next() * (field.max - field.min);
          return [field.id, field.kind === 'count' ? Math.round(value) : field.kind === 'length' ? fromField(toField(value, unit), unit) : value];
        }));
        sane(planner, values, unit);
      }
    }
  });
}
/** A choice can fill in the usual sizes for it, as it does in the browser. */
function defaultsFor(planner, id, values, unit) {
  const patch = planner.patch?.(id, values);
  if (!patch) return {};
  const filled = defaults(planner, unit, patch);
  return Object.fromEntries(Object.keys(patch).map((key) => [key, filled[key]]));
}

test('an answer never promises more room than there is', () => {
  const next = random(11);
  const between = (low, high) => low + next() * (high - low);
  for (const unit of UNITS) {
    for (let i = 0; i < 500; i++) {
      const desk = { ...defaults(planners['desk-fit'], unit), wall: between(60, 300), depth: between(80, 400) };
      const { plan: d } = planners['desk-fit'].calc(desk, unit);
      if (d.ok) assert.ok(d.w <= desk.wall + 0.2 && d.d + rule(75, 30, unit) <= desk.depth + 0.2, `desk ${JSON.stringify(desk)}`);

      const hall = { ...defaults(planners['hallway-table'], unit), hall: between(70, 200) };
      const h = planners['hallway-table'].calc(hall, unit);
      if (h.plan.best > 0 && h.tone !== 'no') assert.ok(h.plan.best + rule(75, 30, unit) <= hall.hall + 0.2, `hall ${hall.hall}`);

      const boxes = { ...defaults(planners['storage-box-fit'], unit), where: 'shelf', sw: between(30, 200), sd: between(20, 120), sh: between(10, 80), bw: between(10, 60), bd: between(10, 80), bh: between(8, 50) };
      const b = planners['storage-box-fit'].calc(boxes, unit);
      assert.ok(b.plan.count * boxes.bw * boxes.bd * boxes.bh <= boxes.sw * boxes.sd * boxes.sh + 1, `boxes ${JSON.stringify(boxes)}`);

      const tree = { ...defaults(planners['tree-size'], unit), ceil: between(210, 400) };
      const t = planners['tree-size'].calc(tree, unit);
      if (t.tone !== 'no') assert.ok(t.plan.height <= tree.ceil - rule(20, 8, unit) + 0.2, `tree under ${tree.ceil}`);
    }
  }
});

test('lengths read the way people say them', () => {
  assert.equal(len(75, 'cm'), '75 cm');
  assert.equal(len(74.93, 'in'), '29½ in');
  assert.equal(len(0.64, 'in'), '¼ in');
  assert.equal(inches(76.2), '30');
  assert.equal(feet(320.04), '10 ft 6 in');
  assert.equal(feet(365.76), '12 ft');
  assert.equal(feet(229.87, true), '7 ft 6½ in');
  assert.equal(feet(243.84, true), '8 ft');
  assert.equal(tie('Hang it 84½ in up. A 230 × 160 cm rug is 7 ft 6 in by 5 ft.'), 'Hang it 84½\u00a0in up. A 230\u00a0×\u00a0160\u00a0cm rug is 7\u00a0ft 6\u00a0in by 5\u00a0ft.');
  for (let cm = 0; cm < 400; cm += 0.7) {
    for (const unit of UNITS) {
      assert.ok(floorTo(cm, unit) <= cm + 1e-3, `${cm} was rounded up`);
      assert.ok(Math.abs(fromField(toField(cm, unit), unit) - cm) <= (unit === 'cm' ? 0.251 : 0.32));
    }
  }
});

test('every planner has a page, and every page is complete', () => {
  assert.deepEqual(Object.keys(plannerPages).sort(), Object.keys(planners).sort());
  assert.equal(allPlanners.length, Object.keys(planners).length + 1);
  for (const [id, page] of [...Object.entries(plannerPages), [ROOM, roomPage]]) {
    assert.ok(page.title.length <= 62, `${id}: the title is ${page.title.length} characters`);
    assert.ok(page.description.length >= 90 && page.description.length <= 165, `${id}: the description is ${page.description.length} characters`);
    assert.ok(page.measure.length >= 2 && page.method.length >= 3, `${id} is missing something`);
    // A number has a source, or the page says it is a rule of thumb.
    assert.ok(page.sources.length || /rules? of thumb/.test(JSON.stringify(page.method)), `${id} has no source and does not say so`);
    for (const { url, says } of page.sources) assert.ok(url.startsWith('https://') && says, `${id}: ${url}`);
    assert.equal(new Set(page.guides).size, page.guides.length, id);
    for (const guide of page.guides) assert.ok(listed(guide), `${id} links to "${guide}", which is not listed`);
  }
  for (const key of ['title', 'description', 'blurb', 'lede']) {
    const all = [...Object.values(plannerPages), roomPage].map((page) => page[key]);
    assert.equal(new Set(all).size, all.length, `two planners share a ${key}`);
  }
});

/** A post readers can find: it exists, and it is not paused, hidden or taken off the lists. */
function listed(id) {
  if (!existsSync(post(id))) return false;
  return !/^(paused|noindex|excludeFromListings): true/m.test(read(id).split(/^---\s*$/m)[1]);
}

test('the quick tables agree with the planner', () => {
  for (const [id, page] of Object.entries(plannerPages)) {
    for (const table of page.tables) {
      const rows = quickRows(planners[id], table, (unit, preset) => defaults(planners[id], unit, preset));
      for (const row of rows) {
        assert.equal(row.length, table.head.length, `${id}: "${table.caption}" has a row of ${row.length}`);
        for (const cell of row) assert.ok(cell && !/NaN|undefined/.test(cell), `${id}: "${cell}"`);
      }
    }
  }
});

test('every room page names planners that exist', () => {
  const ids = new Set(allPlanners.map(({ id }) => id));
  const rooms = new Set([...readFileSync(new URL('../src/site.ts', import.meta.url), 'utf8').matchAll(/slug: '([a-z-]+)'/g)].map(([, slug]) => slug));
  for (const [room, list] of Object.entries(roomPlanners)) {
    assert.ok(rooms.has(room), `there is no room "${room}"`);
    for (const id of list) assert.ok(ids.has(id), `${room}: there is no planner "${id}"`);
  }
});

test('planners in guides start from sizes that work', () => {
  for (const [id, slots] of Object.entries(guidePlanners)) {
    assert.ok(listed(id), `${id} is not a listed guide`);
    for (const slot of slots) {
      if ('room' in slot) continue;
      const planner = planners[slot.planner];
      assert.ok(planner, `${id}: there is no planner "${slot.planner}"`);
      for (const unit of UNITS) {
        const values = defaults(planner, unit, slot.preset);
        for (const field of planner.fields) {
          if (field.kind === 'choice') assert.ok(field.options.some(({ value }) => value === values[field.id]), `${id}: ${field.id} = ${values[field.id]}`);
          else assert.ok(values[field.id] >= field.min - 0.01 && values[field.id] <= field.max + 0.01, `${id}: ${field.id} = ${values[field.id]} is outside ${field.min} to ${field.max}`);
        }
        assert.notEqual(sane(planner, values, unit).tone, 'no', `${id}: the guide's own example does not fit`);
      }
    }
  }
});

/** The id a heading gets on the page. */
const slug = (text) => text.toLowerCase().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/²/g, '').trim().replace(/\s/g, '-');

test('planners and product picks point at headings that exist', () => {
  for (const [id, afters] of [
    ...Object.entries(guidePlanners).map(([key, slots]) => [key, slots.map(({ after }) => after)]),
    ...Object.entries(guidePicks).map(([key, { after }]) => [key, [after]]),
  ]) {
    const ids = new Set([...read(id).matchAll(/^#{2,3} (.+?)\s*$/gm)].map(([, text]) => slug(text)));
    for (const after of afters) assert.ok(ids.has(after), `${id} has no heading "${after}". It has: ${[...ids].join(', ')}`);
  }
});

test('the sample rooms on the planner page exist', async () => {
  const { preset } = await import('../src/planners/room/presets.ts');
  for (const { id } of SAMPLE_ROOMS) assert.ok(preset(id), id);
});
