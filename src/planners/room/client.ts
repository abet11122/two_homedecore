/**
 * The room planner in the browser: drag, turn, resize, undo, remember, share.
 *
 * There is one plan, and everything on screen is painted from it. A change makes
 * a new plan; nothing edits the drawing or the form directly.
 */
import { facts, mark, tie } from '../markup.ts';
import { announceUnit, onUnit, preferredUnit } from '../unit-choice.ts';
import { CM_PER_INCH, fromField, len, toField, type Unit } from '../units.ts';
import { drawRoom, type Drawing } from './draw.ts';
import { KINDS, LIMITS, add, box, decode, encode, inspect, settle, settleAll, settleOpening, turned, type Door, type Item, type Opening, type Report, type Room, type Side } from './model.ts';
import { build, emptyRoom, preset } from './presets.ts';
import { summary } from './summary.ts';

const KEY = 'hearth-room-plan';
const GRID = 5;

type Picked = number | 'door' | 'window' | null;
type Gtag = (command: string, event: string, params: Record<string, string>) => void;

const level = (side: Side) => side === 'n' || side === 's';
const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
const within = (value: number, [low, high]: readonly [number, number]) => value >= low - 0.01 && value <= high + 0.01;

export function mount(root: HTMLElement) {
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const input = (name: string) => find<HTMLInputElement | HTMLSelectElement>(`[name="room-${name}"]`);
  const sheet = find<HTMLElement>('.room-sheet');
  const svg = find<SVGSVGElement>('.room-sheet svg');
  const list = find<HTMLElement>('[data-pieces]');
  const panel = find<HTMLElement>('[data-panel]');
  const say = find<HTMLElement>('[data-say]');
  const shared = find<HTMLElement>('[data-shared]');

  let unit = preferredUnit();
  let room!: Room;
  let picked: Picked = null;
  /** The ready-made room on screen while nobody has changed it, so it can move to the other unit's round sizes. */
  let untouched: string | null = null;
  /** The box being typed in. It is left alone until the reader leaves it. */
  let typing: EventTarget | null = null;
  let drag: { what: Exclude<Picked, null>; id: number; x: number; y: number; item?: Item; before: string; moved: boolean } | null = null;

  /* ------------------------------------------------------- where to start */
  const open = (id: string): Room | undefined => {
    const known = preset(id);
    return id === 'empty' ? emptyRoom(unit) : known && build(known, unit);
  };
  const fromLink = () => new URLSearchParams(location.hash.slice(1)).get('plan');
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  /** Takes the name of a ready-made room or a whole plan written as text. */
  function load(text: string | null): boolean {
    const known = text ? open(text) : undefined;
    const next = known ?? (text ? decode(text) : undefined);
    if (!next) return false;
    untouched = known ? text : null;
    room = next;
    return true;
  }
  // A shared link first, then the last plan on this device, then a bedroom that works.
  if (!load(fromLink()) && !load(stored())) load('bedroom');

  /* ------------------------------------------------------------- changes */
  const past: string[] = [];
  let last = { what: '', at: 0 };
  let used = false;

  /** Keeps the plan as it was before a change. Quick steps of one kind count as a single change. */
  function remember(what: string, before = encode(room)) {
    const now = Date.now();
    const more = what === last.what && now - last.at < 900 && past.length > 0;
    last = { what, at: now };
    if (!more && past[past.length - 1] !== before) past.push(before);
    if (past.length > 60) past.shift();
    untouched = null;
    if (used) return;
    used = true;
    (window as Window & { gtag?: Gtag }).gtag?.('event', 'planner_used', { planner: 'room-planner' });
  }
  /** Ends a run of quick steps, so the next one can be undone on its own. */
  const settleStep = () => { last = { what: '', at: 0 }; };

  function change(next: Room) {
    room = next;
    try { localStorage.setItem(KEY, encode(room)); } catch { /* The plan still works for this visit. */ }
    refresh();
  }
  const piece = () => (typeof picked === 'number' ? room.items[picked] : undefined);
  const withItem = (i: number, item: Item): Room => ({ ...room, items: room.items.map((old, n) => (n === i ? settle(room, item) : old)) });
  const withDoor = (part: Partial<Door>): Room => ({ ...room, door: settleOpening(room, { ...room.door, ...part }) });
  const withWindow = (part: Partial<Opening>): Room => (room.window ? { ...room, window: settleOpening(room, { ...room.window, ...part }) } : room);
  const withPiece = (part: Partial<Item>): Room => (typeof picked === 'number' ? withItem(picked, { ...room.items[picked], ...part }) : room);
  function pick(what: Picked) {
    picked = what;
    refresh();
  }

  /* ------------------------------------------------------------- painting */
  const LAYERS = ['under', 'window', 'flat', 'items', 'door', 'over'] as const;
  svg.innerHTML = LAYERS.map((name) => `<g data-layer="${name}"${name === 'door' || name === 'window' ? ` data-part="${name}"` : ''}></g>`).join('');
  const layers = Object.fromEntries(LAYERS.map((name) => [name, svg.querySelector<SVGGElement>(`[data-layer="${name}"]`)!])) as Record<(typeof LAYERS)[number], SVGGElement>;
  const groups: SVGGElement[] = [];

  let plan: Drawing;
  let report: Report;
  let frame = 0;
  let quiet = 0;
  let again = 0;
  let checked = 0;
  let cost = 0;

  /** Writes only what is different, so nothing flickers and a screen reader is not interrupted. */
  const written = new Map<Element, string>();
  const write = (element: Element, html: string) => {
    if (written.get(element) === html) return;
    written.set(element, html);
    element.innerHTML = html;
  };
  const put = (name: string, value: number | string) => {
    const box = input(name);
    if (box !== typing && box.value !== String(value)) box.value = String(value);
  };

  function paint() {
    frame = 0;
    clearTimeout(again);
    const now = performance.now();
    // Checking every route is the slow part. Under a moving finger it may lag a little.
    if (!drag || now - checked > cost * 4) {
      report = inspect(room, unit);
      checked = performance.now();
      cost = checked - now;
    } else again = window.setTimeout(refresh, 90);

    const width = Math.min(760, Math.max(300, sheet.clientWidth - 16));
    plan = drawRoom(room, report, { unit, width, tallest: Math.min(width * 1.15, Math.max(380, innerHeight * 0.72)), selected: typeof picked === 'number' ? picked : undefined, grips: true });
    svg.setAttribute('viewBox', `0 0 ${Math.round(plan.width)} ${Math.round(plan.height)}`);
    svg.style.maxWidth = `${plan.width}px`;
    for (const name of ['under', 'window', 'door', 'over'] as const) write(layers[name], plan[name]);
    for (const name of ['window', 'door'] as const) layers[name].classList.toggle('is-selected', picked === name);

    // A piece keeps its own element while it moves, so a finger never loses its grip.
    plan.items.forEach((item, i) => {
      const group = (groups[i] ??= document.createElementNS('http://www.w3.org/2000/svg', 'g'));
      const home = layers[KINDS[room.items[i].kind].flat ? 'flat' : 'items'];
      group.dataset.i = String(i);
      write(group, item.art);
      group.setAttribute('transform', item.transform);
      group.setAttribute('class', item.className);
      if (group.parentNode !== home) home.append(group);
    });
    groups.splice(plan.items.length).forEach((group) => group.remove());

    const { stats, notes, alt } = summary(room, report, unit);
    svg.setAttribute('aria-label', alt);
    root.dataset.tone = report.tone;
    write(find('.planner-mark'), mark(report.tone));
    find('.planner-headline').textContent = tie(report.headline);
    write(find('.planner-facts'), facts(stats, notes));
    clearTimeout(quiet);
    // Read out once things stop moving.
    if (used) quiet = window.setTimeout(() => { say.textContent = [report.headline, ...notes].join(' '); }, 900);

    paintForm();
    paintPieces();
  }
  const refresh = () => { if (!frame) frame = requestAnimationFrame(paint); };
  const paintNow = () => { cancelAnimationFrame(frame); paint(); };

  function paintForm() {
    for (const [name, { get }] of Object.entries(sizes)) {
      const cm = get();
      if (cm === undefined) continue;
      if (name !== 'w' && name !== 'd') {
        put(name, toField(cm, unit));
        continue;
      }
      const whole = Math.round(cm / CM_PER_INCH);
      put(name, toField(cm, 'cm'));
      put(`${name}-ft`, Math.floor(whole / 12));
      put(`${name}-in`, whole % 12);
    }
    const { door, window: pane } = room;
    put('door-side', door.side);
    put('door-opens', door.opens);
    put('door-hinge', door.hinge);
    put('window-side', pane?.side ?? 'none');
    root.querySelectorAll<HTMLElement>('[data-window]').forEach((row) => { row.hidden = !pane; });
    for (const [name, side] of [['door', door.side], ['window', pane?.side ?? 'n']] as const) {
      find(`[data-from="${name}"]`).textContent = level(side) ? 'From the left corner' : 'From the top corner';
    }
    const [start, end] = (input('door-hinge') as HTMLSelectElement).options;
    [start.textContent, end.textContent] = level(door.side) ? ['On the left', 'On the right'] : ['At the top', 'At the bottom'];
    find<HTMLButtonElement>('[data-do="undo"]').disabled = !past.length;
    root.querySelectorAll<HTMLElement>('[data-preset]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.preset === untouched)));
  }

  function paintPieces() {
    const count: Record<string, number> = {};
    const names = room.items.map(({ kind }) => {
      count[kind] = (count[kind] ?? 0) + 1;
      return `${KINDS[kind].name}${count[kind] > 1 ? ` ${count[kind]}` : ''}`;
    });
    write(list, names.map((name, i) => `<button type="button" class="room-chip" data-do="piece" data-at="${i}">${name}</button>`).join(''));
    list.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === picked)));
    find<HTMLElement>('[data-none]').hidden = names.length > 0;
    panel.hidden = typeof picked !== 'number';
    find<HTMLElement>('[data-hint]').hidden = !panel.hidden;
    if (typeof picked === 'number') find('[data-name]').textContent = names[picked];
  }

  function paintUnits() {
    root.querySelectorAll<HTMLInputElement>('.planner-units input').forEach((choice) => { choice.checked = choice.value === unit; });
    root.querySelectorAll<HTMLElement>('[data-only]').forEach((part) => { part.hidden = part.dataset.only !== unit; });
    root.querySelectorAll('[data-suffix]').forEach((part) => { part.textContent = unit; });
    root.querySelectorAll('[data-word]').forEach((part) => { part.textContent = unit === 'cm' ? 'centimeters' : 'inches'; });
    find('[data-wide]').textContent = len(unit === 'cm' ? 60 : 24 * CM_PER_INCH, unit);
  }

  /* ------------------------------------------------------------- dragging */
  /** Lands on the walls and on the edges of other pieces, and on a 5 cm grid in between. */
  function snap(item: Item, i: number): Item {
    const b = box(item);
    const xs = [0, room.w - b.w];
    const ys = [0, room.d - b.h];
    room.items.forEach((other, n) => {
      if (n === i) return;
      const o = box(other);
      xs.push(o.x - b.w, o.x + o.w, o.x, o.x + o.w - b.w);
      ys.push(o.y - b.h, o.y + o.h, o.y, o.y + o.h - b.h);
    });
    const near = (value: number, edges: number[]) => {
      const edge = edges.reduce((best, at) => (Math.abs(at - value) < Math.abs(best - value) ? at : best));
      return Math.abs(edge - value) <= 4 ? edge : Math.round(value / GRID) * GRID;
    };
    return { ...item, x: near(item.x, xs), y: near(item.y, ys) };
  }
  /** A door or a window slides along its wall, and on to whichever wall is nearest. */
  function along(size: number, x: number, y: number): Pick<Opening, 'side' | 'at'> {
    const walls: Array<[Side, number]> = [['n', y], ['s', room.d - y], ['w', x], ['e', room.w - x]];
    const side = walls.reduce((best, wall) => (wall[1] < best[1] ? wall : best))[0];
    return { side, at: Math.round(((level(side) ? x : y) - size / 2) / GRID) * GRID };
  }

  const grabbed = (target: EventTarget | null): Picked => {
    const hit = target instanceof Element ? target.closest<SVGGElement>('[data-i],[data-part]') : null;
    return hit ? (hit.dataset.i === undefined ? (hit.dataset.part as 'door' | 'window') : Number(hit.dataset.i)) : null;
  };
  svg.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    const what = grabbed(event.target);
    pick(what);
    if (what === null) return;
    drag = { what, id: event.pointerId, x: event.clientX, y: event.clientY, item: piece(), before: encode(room), moved: false };
    svg.setPointerCapture(event.pointerId);
    sheet.focus({ preventScroll: true });
    event.preventDefault();
  });
  svg.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
    drag.moved = true;
    root.dataset.dragging = '';
    const frameBox = svg.getBoundingClientRect();
    const k = frameBox.width / plan.width;
    const scale = k * plan.s;
    if (typeof drag.what === 'number' && drag.item) {
      const moved = { ...drag.item, x: drag.item.x + (event.clientX - drag.x) / scale, y: drag.item.y + (event.clientY - drag.y) / scale };
      room = withItem(drag.what, snap(settle(room, moved), drag.what));
    } else {
      const x = ((event.clientX - frameBox.left) / k - plan.x0) / plan.s;
      const y = ((event.clientY - frameBox.top) / k - plan.y0) / plan.s;
      room = drag.what === 'door' ? withDoor(along(room.door.size, x, y)) : withWindow(along(room.window?.size ?? 0, x, y));
    }
    refresh();
  });
  const drop = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, before } = drag;
    drag = null;
    delete root.dataset.dragging;
    if (!moved) return;
    settleStep();
    remember('drag', before);
    settleStep();
    change(room);
  };
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);
  // Some phones ignore touch-action on a shape and would scroll the page instead.
  svg.addEventListener('touchstart', (event) => { if (grabbed(event.target) !== null) event.preventDefault(); }, { passive: false });

  /* ----------------------------------------------------- buttons and keys */
  function nudge(dx: number, dy: number, times = 1) {
    const by = (unit === 'cm' ? GRID : 2 * CM_PER_INCH) * times;
    const item = piece();
    remember(`nudge-${picked}`);
    if (item) change(withPiece({ x: item.x + dx * by, y: item.y + dy * by }));
    else if (picked === 'door') change(withDoor({ at: room.door.at + (level(room.door.side) ? dx : dy) * by }));
    else if (picked === 'window' && room.window) change(withWindow({ at: room.window.at + (level(room.window.side) ? dx : dy) * by }));
  }
  function turn() {
    const item = piece();
    if (!item) return;
    settleStep();
    remember('turn');
    change(withPiece(turned(room, item)));
  }
  function remove() {
    if (typeof picked !== 'number') return;
    const at = picked;
    const inside = panel.contains(document.activeElement) || list.contains(document.activeElement);
    settleStep();
    remember('remove');
    picked = null;
    change({ ...room, items: room.items.filter((_, i) => i !== at) });
    if (!inside) return;
    // The button that had the keyboard is gone: hand it to the next piece.
    paintNow();
    (list.querySelectorAll('button')[Math.min(at, room.items.length - 1)] ?? input('add')).focus();
  }
  async function share() {
    const link = `${location.origin}${location.pathname}#plan=${encode(room)}`;
    try {
      await navigator.clipboard.writeText(link);
      shared.textContent = 'Link copied. Whoever opens it sees this plan.';
    } catch {
      // No permission to copy: the address bar holds the plan instead.
      history.replaceState(null, '', link);
      shared.textContent = 'This plan is now in the address bar. Copy the address to share it.';
    }
  }

  const actions: Record<string, (button: HTMLButtonElement) => void> = {
    left: () => nudge(-1, 0),
    right: () => nudge(1, 0),
    up: () => nudge(0, -1),
    down: () => nudge(0, 1),
    turn,
    remove,
    print: () => window.print(),
    share: () => void share(),
    piece: ({ dataset }) => pick(picked === Number(dataset.at) ? null : Number(dataset.at)),
    done: () => {
      const at = typeof picked === 'number' ? picked : 0;
      pick(null);
      list.querySelectorAll('button')[at]?.focus();
    },
    add: () => {
      settleStep();
      remember('add');
      picked = room.items.length;
      change({ ...room, items: [...room.items, add(room, input('add').value, unit)] });
    },
    undo: () => {
      const before = decode(past.pop() ?? '');
      if (!before) return;
      settleStep();
      picked = null;
      change(before);
    },
    preset: ({ dataset }) => {
      const next = open(dataset.preset!);
      if (!next) return;
      settleStep();
      remember('preset');
      picked = null;
      change(next);
      untouched = dataset.preset!;
    },
  };
  root.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest<HTMLButtonElement>('button[data-do]') : null;
    if (button) actions[button.dataset.do!]?.(button);
  });

  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  root.addEventListener('keydown', (event) => {
    if (picked === null || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, select')) return;
    const arrow = ARROWS[event.key];
    if (arrow) nudge(...arrow, event.shiftKey ? 5 : 1);
    else if (event.key === 'r' || event.key === 'R') turn();
    else if (event.key === 'Delete' || event.key === 'Backspace') remove();
    else if (event.key === 'Escape') pick(null);
    else return;
    event.preventDefault();
  });

  /* ------------------------------------------------------------ the form */
  /** Every size box: what it shows, what it may hold and what it changes. */
  const ANYWHERE = [0, LIMITS.room[1]] as const;
  const sizes: Record<string, { get: () => number | undefined; limits: readonly [number, number]; set: (cm: number) => Room }> = {
    w: { get: () => room.w, limits: LIMITS.room, set: (w) => settleAll({ ...room, w }) },
    d: { get: () => room.d, limits: LIMITS.room, set: (d) => settleAll({ ...room, d }) },
    'door-at': { get: () => room.door.at, limits: ANYWHERE, set: (at) => withDoor({ at }) },
    'door-size': { get: () => room.door.size, limits: LIMITS.door, set: (size) => withDoor({ size }) },
    'window-at': { get: () => room.window?.at, limits: ANYWHERE, set: (at) => withWindow({ at }) },
    'window-size': { get: () => room.window?.size, limits: LIMITS.window, set: (size) => withWindow({ size }) },
    'piece-w': { get: () => piece()?.w, limits: LIMITS.item, set: (w) => withPiece({ w }) },
    'piece-d': { get: () => piece()?.d, limits: LIMITS.item, set: (d) => withPiece({ d }) },
    'piece-x': { get: () => piece()?.x, limits: ANYWHERE, set: (x) => withPiece({ x }) },
    'piece-y': { get: () => piece()?.y, limits: ANYWHERE, set: (y) => withPiece({ y }) },
  };
  const middle = (side: Side, size: number) => ((level(side) ? room.w : room.d) - size) / 2;
  const choices: Record<string, (value: string) => Room> = {
    'door-side': (side) => withDoor({ side: side as Side, at: middle(side as Side, room.door.size) }),
    'door-opens': (opens) => withDoor({ opens: opens as Door['opens'] }),
    'door-hinge': (hinge) => withDoor({ hinge: hinge as Door['hinge'] }),
    'window-side': (value) => {
      const side = value as Side;
      const size = room.window?.size ?? 120;
      return { ...room, window: value === 'none' ? undefined : settleOpening(room, { side, size, at: middle(side, size) }) };
    },
  };

  function typed(target: EventTarget | null) {
    if (!(target instanceof HTMLInputElement) || target.type !== 'number') return undefined;
    const name = target.name.replace('room-', '').replace(/^([wd])-(ft|in)$/, '$1');
    const cm = target.name.endsWith(`${name}-ft`) || target.name.endsWith(`${name}-in`)
      ? (Number(input(`${name}-ft`).value) * 12 + Number(input(`${name}-in`).value)) * CM_PER_INCH
      : fromField(target.valueAsNumber, unit);
    return { name, cm, ...sizes[name] };
  }
  root.addEventListener('input', ({ target }) => {
    const entry = typed(target);
    // A half-typed number is not a mistake yet.
    if (!entry || !within(entry.cm, entry.limits)) return;
    typing = target;
    remember(entry.name);
    change(entry.set(entry.cm));
  });
  root.addEventListener('change', ({ target }) => {
    const entry = typed(target);
    typing = null;
    if (entry) {
      // Leaving a box puts the nearest allowed size in it.
      if (Number.isFinite(entry.cm) && !within(entry.cm, entry.limits)) {
        remember(entry.name);
        change(entry.set(clamp(entry.cm, entry.limits)));
      } else refresh();
      return;
    }
    const choose = target instanceof HTMLSelectElement ? choices[target.name.replace('room-', '')] : undefined;
    if (!choose) return;
    settleStep();
    remember('choice');
    change(choose((target as HTMLSelectElement).value));
  });
  find<HTMLFormElement>('.room-form').addEventListener('submit', (event) => event.preventDefault());

  find<HTMLElement>('.planner-units').addEventListener('change', ({ target }) => {
    if (target instanceof HTMLInputElement) announceUnit(target.value === 'in' ? 'in' : 'cm');
  });
  onUnit((next) => {
    unit = next;
    if (untouched) room = open(untouched) ?? room;
    paintUnits();
    refresh();
  });
  // A link further down this page opens one of the ready-made rooms.
  addEventListener('hashchange', () => {
    const before = encode(room);
    if (!load(fromLink())) return;
    past.push(before);
    picked = null;
    change(room);
    // Without this the same link would do nothing the second time.
    history.replaceState(null, '', location.pathname);
    root.scrollIntoView({ block: 'start' });
    sheet.focus({ preventScroll: true });
  });
  let seen = 0;
  new ResizeObserver(() => {
    if (sheet.clientWidth === seen) return;
    seen = sheet.clientWidth;
    refresh();
  }).observe(sheet);

  paintUnits();
  paintNow();
  root.dataset.ready = '';
}
