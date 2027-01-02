/** The parts of a planner that change with the numbers, written once for the build and the browser. */
import { escape } from './draw.ts';
import type { Stat, Tone } from './types.ts';

const MARKS: Record<Tone, { word: string; d: string }> = {
  yes: { word: 'Good', d: 'M7.5 12.4l3.1 3.1 5.9-6.4' },
  tight: { word: 'Check', d: 'M12 7v6.2M12 16.4v.4' },
  no: { word: 'Problem', d: 'M8.5 8.5l7 7M15.5 8.5l-7 7' },
};

/** A mark with its own word, so the answer never depends on color alone. */
export const mark = (tone: Tone) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="${MARKS[tone].d}"/></svg><span class="sr-only">${MARKS[tone].word}: </span>`;

/** Keeps a figure on the same line as its unit, so nothing ends in "84½" with "in" on the next line. */
export const tie = (text: string) =>
  text.replace(/([\d¼½¾]) (?=(?:cm|in|ft|m|kg|lb|liters|gallons)\b)/g, '$1\u00a0').replace(/([\d¼½¾]) × (?=\d)/g, '$1\u00a0×\u00a0');

export const facts = (stats: Stat[], notes: string[]) =>
  `<dl class="planner-stats">${stats
    .map(({ label, value, note }) => `<div><dt>${escape(label)}</dt><dd>${escape(tie(value))}${note ? `<small>${escape(tie(note))}</small>` : ''}</dd></div>`)
    .join('')}</dl>` +
  (notes.length ? `<ul class="planner-notes">${notes.map((note) => `<li>${escape(tie(note))}</li>`).join('')}</ul>` : '');
