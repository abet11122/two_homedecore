import { fromGallons, rule, type Unit } from './units.ts';

/** What a planner calculates with: lengths in centimeters, soil in liters, choices as text. */
export type Values = Record<string, number | string>;

/** The same everyday size in both units, [centimeters, inches] or [liters, gallons]. */
export type Pair = [number, number];

/** Starting sizes for a guide or a choice. Lengths are pairs, so both units start on a round number. */
export type Preset = Record<string, number | string | Pair>;

interface BaseField {
  id: string;
  label: string;
  help?: string;
  /** Hide the field when the answer does not depend on it. */
  show?: (values: Values) => boolean;
}

export interface LengthField extends BaseField {
  kind: 'length';
  /** Limits in centimeters. */
  min: number;
  max: number;
  value: Pair;
}

/** An amount of soil. Limits in liters. */
export interface VolumeField extends BaseField {
  kind: 'volume';
  min: number;
  max: number;
  value: Pair;
}

export interface CountField extends BaseField {
  kind: 'count';
  min: number;
  max: number;
  value: number;
}

export interface ChoiceField extends BaseField {
  kind: 'choice';
  value: string;
  options: Array<{ value: string; label: string }>;
}

export type Field = LengthField | VolumeField | CountField | ChoiceField;

/** yes: it fits. tight: it fits with a condition. no: it does not. */
export type Tone = 'yes' | 'tight' | 'no';

export interface Stat {
  label: string;
  value: string;
  note?: string;
}

export interface Result {
  tone: Tone;
  headline: string;
  stats: Stat[];
  /** Plain sentences, at most three or four. */
  notes: string[];
  /** One or two sentences for people who cannot see the drawing. */
  alt: string;
  /** Anything draw() needs that calc() already worked out. */
  plan: Record<string, any>;
}

export interface Planner {
  id: string;
  /** The question it answers; also the heading. */
  title: string;
  /** Link text and menu label. */
  name: string;
  fields: Field[];
  /** Usual sizes to fill in when a choice changes what is being measured. */
  patch?: (id: string, values: Values) => Preset | undefined;
  calc: (values: Values, unit: Unit) => Result;
  draw: (values: Values, result: Result, unit: Unit) => string;
}

/** One starting value, in the unit the reader uses. */
export function native(field: Field, value: number | string | Pair, unit: Unit): number | string {
  if (!Array.isArray(value)) return value;
  if (field.kind === 'length') return rule(value[0], value[1], unit);
  return unit === 'cm' ? value[0] : fromGallons(value[1]);
}

/** Every field at its starting value, with a guide's own sizes on top. */
export function defaults(planner: Planner, unit: Unit, preset: Preset = {}): Values {
  for (const id of Object.keys(preset)) {
    if (!planner.fields.some((field) => field.id === id)) throw new Error(`Planner "${planner.id}" has no field "${id}"`);
  }
  return Object.fromEntries(planner.fields.map((field) => [field.id, native(field, preset[field.id] ?? field.value, unit)]));
}

export const num = (values: Values, id: string) => Number(values[id]);
