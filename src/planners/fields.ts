/** Between what a field shows (a tidy number in the reader's unit) and what the sums use. */
import type { CountField, LengthField, VolumeField } from './types.ts';
import { feet, fromField, fromGallons, toField, type Unit } from './units.ts';

export type NumberField = LengthField | VolumeField | CountField;

const GALLON = fromGallons(1);

export function shown(field: NumberField, value: number, unit: Unit): number {
  if (field.kind === 'length') return toField(value, unit);
  if (field.kind === 'volume' && unit === 'in') return Math.round((value / GALLON) * 2) / 2;
  return Math.round(value);
}

export function typed(field: NumberField, value: number, unit: Unit): number {
  if (field.kind === 'length') return fromField(value, unit);
  return field.kind === 'volume' && unit === 'in' ? fromGallons(value) : value;
}

export function suffix(field: NumberField, unit: Unit): string {
  if (field.kind === 'count') return '';
  if (field.kind === 'volume') return unit === 'cm' ? 'L' : 'gal';
  return unit;
}

export const unitWord = (field: NumberField, unit: Unit): string =>
  field.kind === 'count' ? '' : field.kind === 'volume' ? (unit === 'cm' ? 'liters' : 'gallons') : unit === 'cm' ? 'centimeters' : 'inches';

/** Rooms, ceilings and sofas: sizes a US reader knows in feet, next to the inches on the tape. */
export const isLong = (field: NumberField): boolean => field.kind === 'length' && field.max >= 280;
export const inFeet = (value: number, unit: Unit): string => (unit === 'in' ? feet(value, true) : '');

/** The slider's steps. The box next to it takes anything in between. */
export const step = (field: NumberField, unit: Unit): number => (field.kind === 'count' || unit === 'cm' ? 1 : 0.5);

/** Limits in the unit on screen, rounded inwards so the ends are allowed values. */
export function limits(field: NumberField, unit: Unit): [number, number] {
  if (field.kind === 'count' || unit === 'cm') return [field.min, field.max];
  const size = field.kind === 'volume' ? GALLON : fromField(1, unit);
  return [Math.ceil(field.min / size), Math.floor(field.max / size)];
}

export const limitText = (field: NumberField, unit: Unit): string => {
  const [low, high] = limits(field, unit);
  return `Between ${low} and ${high}${field.kind === 'count' ? '' : ` ${unitWord(field, unit)}`}.`;
};
