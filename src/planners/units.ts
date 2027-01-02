/**
 * Lengths are kept in centimeters everywhere and only turned into inches when
 * they are shown, so switching units never changes the sum underneath.
 */
export type Unit = 'cm' | 'in';

export const CM_PER_INCH = 2.54;
const LITERS_PER_GALLON = 3.785;
const KG_PER_POUND = 0.4536;

const FRACTIONS = ['', '¼', '½', '¾'];

/** 29.5 → "29½". Quarters are as fine as a tape measure needs to be here. */
export function inches(cm: number): string {
  const quarters = Math.round((Math.abs(cm) / CM_PER_INCH) * 4);
  const whole = Math.floor(quarters / 4);
  const part = FRACTIONS[quarters % 4];
  const sign = cm < 0 && quarters > 0 ? '−' : '';
  return sign + (whole === 0 && part ? part : `${whole}${part}`);
}

const number = (value: number) => String(Math.round(value * 2) / 2);

/** "75 cm" or "29½ in". */
export function len(cm: number, unit: Unit): string {
  return unit === 'cm' ? `${number(cm)} cm` : `${inches(cm)} in`;
}

/** "100 × 60 cm" or "39¼ × 23½ in". */
export function size(a: number, b: number, unit: Unit, c?: number): string {
  const all = [a, b, ...(c === undefined ? [] : [c])];
  return unit === 'cm'
    ? `${all.map(number).join(' × ')} cm`
    : `${all.map(inches).join(' × ')} in`;
}

/** "60–75 cm" or "23½–29½ in". */
export function range(from: number, to: number, unit: Unit): string {
  return unit === 'cm' ? `${number(from)}–${number(to)} cm` : `${inches(from)}–${inches(to)} in`;
}

/** 10 ft 6 in: easier to picture than 126 in once a length is the size of a room. `fine` keeps the quarters. */
export function feet(cm: number, fine = false): string {
  const part = fine ? 4 : 1;
  const total = Math.round((cm / CM_PER_INCH) * part);
  const ft = Math.floor(total / (12 * part));
  const rest = total - ft * 12 * part;
  return rest ? `${ft} ft ${inches((rest / part) * CM_PER_INCH)} in` : `${ft} ft`;
}

/**
 * Rounds a maximum down to a size people can shop for: 5 cm steps, or whole
 * inches. Never up, or the answer would promise space that is not there.
 */
export function floorTo(cm: number, unit: Unit): number {
  const step = unit === 'cm' ? 5 : CM_PER_INCH;
  return Math.max(0, Math.floor(cm / step + 1e-6) * step);
}

export function weight(kg: number, unit: Unit): string {
  return unit === 'cm' ? `${Math.round(kg)} kg` : `${Math.round(kg / KG_PER_POUND)} lb`;
}

export const fromGallons = (gallons: number) => gallons * LITERS_PER_GALLON;

export function volume(liters: number, unit: Unit): string {
  if (unit === 'cm') return `${Math.round(liters)} liters`;
  const gallons = liters / LITERS_PER_GALLON;
  return `${gallons < 10 ? Math.round(gallons * 2) / 2 : Math.round(gallons)} gallons`;
}

/**
 * A rule of thumb in whichever unit is showing. Nobody in a US store thinks in
 * 29½ inches: the same rule is 75 cm to one reader and 30 in to another.
 */
export const rule = (cm: number, inch: number, unit: Unit): number => (unit === 'cm' ? cm : inch * CM_PER_INCH);

/** What a length field shows, and how what was typed becomes centimeters again. */
export function toField(cm: number, unit: Unit): number {
  return unit === 'cm' ? Math.round(cm * 2) / 2 : Math.round((cm / CM_PER_INCH) * 4) / 4;
}

export function fromField(value: number, unit: Unit): number {
  return unit === 'cm' ? value : value * CM_PER_INCH;
}
