/** Centimeters or inches: one choice for every planner, remembered in the browser. */
import type { Unit } from './units.ts';

const KEY = 'hearth-units';
const CHANGED = 'planner:unit';

/** What was chosen before, or inches for a browser that is set up in and for the United States. */
export function preferredUnit(): Unit {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'cm' || saved === 'in') return saved;
  } catch { /* Blocked storage: fall through to the guess. */ }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  return /-US\b/i.test(navigator.language) && /^(America|US)\/|^Pacific\/Honolulu$/.test(zone) ? 'in' : 'cm';
}

/** Saves the choice and tells the other planners on the page. */
export function announceUnit(unit: Unit) {
  try { localStorage.setItem(KEY, unit); } catch { /* Still works for this visit. */ }
  document.dispatchEvent(new CustomEvent<Unit>(CHANGED, { detail: unit }));
}

export function onUnit(listener: (unit: Unit) => void) {
  document.addEventListener(CHANGED, (event) => listener((event as CustomEvent<Unit>).detail));
}
