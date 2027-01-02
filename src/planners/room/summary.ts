/** The figures and sentences under a plan, for the page and the editor. */
import type { Stat } from '../types.ts';
import { feet, len, type Unit } from '../units.ts';
import { KINDS, type Report, type Room } from './model.ts';

const SQUARE_FOOT = 929.0304;

export const area = (room: Room, unit: Unit) =>
  unit === 'cm' ? `${Math.round((room.w * room.d) / 1000) / 10} m²` : `${Math.round((room.w * room.d) / SQUARE_FOOT)} sq ft`;

export const dimensions = (room: Room, unit: Unit) =>
  unit === 'cm' ? `${Math.round(room.w) / 100} × ${Math.round(room.d) / 100} m` : `${feet(room.w)} × ${feet(room.d)}`;

export function summary(room: Room, report: Report, unit: Unit): { stats: Stat[]; notes: string[]; alt: string } {
  const pieces = room.items.map(({ kind }) => KINDS[kind].name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase()));
  const widest = unit === 'cm' ? 90 : 36 * 2.54;
  return {
    stats: [
      { label: 'Floor area', value: area(room, unit), note: dimensions(room, unit) },
      { label: 'Floor left free', value: `${Math.round(report.free * 100)}%` },
      { label: 'Narrowest way through', value: report.narrowest === undefined ? 'none yet' : report.narrowest >= widest - 1 ? `${len(widest, unit)} or more` : `about ${len(report.narrowest, unit)}` },
    ],
    notes: report.issues.slice(0, 6).map((issue) => issue.text),
    alt: `Plan of a room, ${dimensions(room, unit)}, seen from above and to scale${pieces.length ? `, with ${[...new Set(pieces)].join(', ')}` : ', empty'}. ${report.headline}`,
  };
}
