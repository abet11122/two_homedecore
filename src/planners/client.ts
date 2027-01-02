/** Makes the planners on a page answer. Each one fetches only its own sums. */
import { inFeet, limitText, limits, shown, step, suffix, typed, unitWord, type NumberField } from './fields.ts';
import { facts, mark, tie } from './markup.ts';
import { defaults, native, type Planner, type Preset, type Values } from './types.ts';
import { announceUnit, onUnit, preferredUnit } from './unit-choice.ts';
import type { Unit } from './units.ts';

const definitions = import.meta.glob<{ default: Planner }>('./defs/*.ts');

type Gtag = (command: string, event: string, params: Record<string, string>) => void;

export function watch() {
  const ready = new WeakSet<Element>();
  const start = (root: HTMLElement) => {
    if (ready.has(root)) return;
    ready.add(root);
    const load = definitions[`./defs/${root.dataset.planner}.ts`];
    load?.().then(({ default: planner }) => mount(root, planner)).catch(() => ready.delete(root));
  };
  const roots = document.querySelectorAll<HTMLElement>('.planner[data-planner]');
  if (!('IntersectionObserver' in window)) {
    roots.forEach(start);
    return;
  }
  const near = new IntersectionObserver(
    (entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      near.unobserve(target);
      start(target as HTMLElement);
    }),
    { rootMargin: '700px' }
  );
  roots.forEach((root) => near.observe(root));
}

function mount(root: HTMLElement, planner: Planner) {
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const sheet = find<HTMLElement>('.planner-sheet');
  const headline = find<HTMLElement>('.planner-headline');
  const sign = find<HTMLElement>('.planner-mark');
  const facing = find<HTMLElement>('.planner-facts');
  const say = find<HTMLElement>('[data-say]');
  const form = find<HTMLFormElement>('.planner-form');
  const preset = JSON.parse(root.dataset.preset || '{}') as Preset;
  const boxes = new Map(planner.fields.map((field) => [field.id, form.querySelector<HTMLElement>(`[data-field="${field.id}"]`)!]));

  let unit: Unit = preferredUnit();
  let values: Values = defaults(planner, unit, preset);
  /** Fields someone has set. The rest move to the other unit's own round number. */
  const touched = new Set<string>();
  /** Sizes a choice filled in, kept as pairs so they stay round in both units. */
  const patched: Preset = {};
  let frame = 0;
  let quiet = 0;
  let used = false;

  /** Puts the values into the form. `skip` is the box being typed in, which is left alone. */
  function fill(skip?: HTMLInputElement) {
    for (const field of planner.fields) {
      const box = boxes.get(field.id)!;
      box.hidden = field.show ? !field.show(values) : false;
      if (field.kind === 'choice') {
        box.querySelectorAll<HTMLInputElement>('input').forEach((input) => { input.checked = input.value === values[field.id]; });
        continue;
      }
      const [min, max] = limits(field, unit);
      const value = shown(field, Number(values[field.id]), unit);
      for (const input of box.querySelectorAll<HTMLInputElement>('input')) {
        input.min = String(min);
        input.max = String(max);
        if (input.type === 'range') {
          input.step = String(step(field, unit));
          input.style.setProperty('--fill', `${((value - min) / (max - min)) * 100}%`);
        }
        if (input !== skip) input.value = String(value);
      }
      if (!skip) box.querySelector('[data-limit]')!.textContent = '';
      const mine = box.querySelector('[data-suffix]');
      if (mine) mine.textContent = suffix(field, unit);
      const word = box.querySelector('[data-word]');
      if (word) word.textContent = unitWord(field, unit);
      const long = box.querySelector('[data-feet]');
      if (long) long.textContent = inFeet(Number(values[field.id]), unit);
    }
  }

  function show() {
    frame = 0;
    const result = planner.calc(values, unit);
    root.dataset.tone = result.tone;
    sheet.innerHTML = planner.draw(values, result, unit);
    sign.innerHTML = mark(result.tone);
    headline.textContent = tie(result.headline);
    facing.innerHTML = facts(result.stats, result.notes);
    // Read out once the sizes stop changing, not at every step of a slider.
    clearTimeout(quiet);
    if (used) quiet = window.setTimeout(() => { say.textContent = result.headline; }, 900);
  }
  const refresh = () => { if (!frame) frame = requestAnimationFrame(show); };

  function touch(id: string) {
    touched.add(id);
    if (used) return;
    used = true;
    (window as Window & { gtag?: Gtag }).gtag?.('event', 'planner_used', { planner: planner.id });
  }

  form.addEventListener('submit', (event) => event.preventDefault());

  form.addEventListener('input', ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    const box = target.closest<HTMLElement>('[data-field]');
    const field = planner.fields.find(({ id }) => id === box?.dataset.field);
    if (!box || !field) return;
    if (field.kind === 'choice') {
      values = { ...values, [field.id]: target.value };
      touch(field.id);
      for (const [id, value] of Object.entries(planner.patch?.(field.id, values) ?? {})) {
        const other = planner.fields.find((candidate) => candidate.id === id)!;
        values[id] = native(other, value, unit);
        touched.delete(id);
        patched[id] = value;
      }
      fill();
      refresh();
      return;
    }
    const number: NumberField = field;
    const [min, max] = limits(number, unit);
    const entered = target.valueAsNumber;
    const limit = box.querySelector('[data-limit]')!;
    if (!(entered >= min && entered <= max)) {
      // Half-typed numbers are not wrong yet: wait, and say what is allowed.
      limit.textContent = target.value === '' ? '' : limitText(number, unit);
      return;
    }
    limit.textContent = '';
    values = { ...values, [field.id]: typed(number, field.kind === 'count' ? Math.round(entered) : entered, unit) };
    touch(field.id);
    fill(target);
    refresh();
  });

  // Leaving a box empty or out of range puts the nearest allowed size back.
  form.addEventListener('change', ({ target }) => {
    if (!(target instanceof HTMLInputElement) || target.type !== 'number') return;
    const field = planner.fields.find(({ id }) => id === target.closest<HTMLElement>('[data-field]')?.dataset.field);
    if (!field || field.kind === 'choice') return;
    const number: NumberField = field;
    const [min, max] = limits(number, unit);
    const entered = target.valueAsNumber;
    if (Number.isFinite(entered) && !(entered >= min && entered <= max)) {
      values = { ...values, [field.id]: typed(number, Math.min(max, Math.max(min, entered)), unit) };
      touch(field.id);
      refresh();
    }
    fill();
  });

  function setUnit(next: Unit) {
    root.querySelectorAll<HTMLInputElement>('.planner-units input').forEach((input) => { input.checked = input.value === next; });
    if (next === unit) return;
    unit = next;
    const fresh = defaults(planner, unit, { ...preset, ...patched });
    for (const field of planner.fields) if (!touched.has(field.id)) values[field.id] = fresh[field.id];
    fill();
    refresh();
  }

  find<HTMLElement>('.planner-units').addEventListener('change', ({ target }) => {
    if (target instanceof HTMLInputElement) announceUnit(target.value === 'in' ? 'in' : 'cm');
  });
  onUnit(setUnit);

  root.querySelectorAll<HTMLInputElement>('.planner-units input').forEach((input) => { input.checked = input.value === unit; });
  fill();
  // The page already shows the centimeter answer; only the other unit needs drawing.
  if (unit !== 'cm') show();
  root.dataset.ready = '';
}
