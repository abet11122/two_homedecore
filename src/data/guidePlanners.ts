/**
 * Planners and room plans inside the guides: which one, after which heading,
 * and the sizes to start from. Those are the sizes in the guide's own example,
 * so the text and the planner give the same answer.
 *
 * `after` is the id of a heading, and the planner goes in at the end of that
 * section. The build stops when the heading is missing, so renaming one can
 * never quietly drop a planner.
 */
import type { Preset } from '../planners/types.ts';

interface PlannerSlot {
  after: string;
  planner: string;
  preset?: Preset;
  /** Replaces the planner's own question. */
  title?: string;
}
/** A ready-made room, drawn, with a link that opens it in the room planner. */
interface RoomSlot {
  after: string;
  room: string;
}
export type GuideSlot = PlannerSlot | RoomSlot;

export const guidePlanners: Record<string, GuideSlot[]> = {
  'bathroom-over-toilet-storage-ideas': [
    { after: 'step-3-get-the-height-and-depth-right', planner: 'over-toilet', preset: { wall: [75, 30], td: [18, 7] } },
  ],
  'small-bathroom-organization-ideas': [
    {
      after: 'zone-1-under-the-sink',
      planner: 'storage-box-fit',
      title: 'How many bins fit beside the drain?',
      preset: { where: 'cabinet', sw: [18, 7], sd: [48, 19], sh: [45, 18], op: [40, 16], bw: [15, 6], bd: [30, 12], bh: [20, 8] },
    },
  ],
  'modern-boys-bedroom-ideas': [
    { after: '18-bunk-and-loft-beds-the-safety-numbers', planner: 'bunk-bed', preset: { ceil: [240, 96] } },
  ],
  'small-bedroom-ideas-that-look-expensive': [
    { after: '8-one-large-piece-of-art-instead-of-many-small-ones', planner: 'picture-height', preset: { over: 'bed', fw: [140, 54], fh: [115, 46], w: [95, 36], h: [70, 28], n: '1' } },
  ],
  'small-bedroom-makeover-ideas': [
    { after: 'step-8-hang-curtains-high-and-wide', planner: 'curtain-size' },
  ],
  'small-bedroom-storage-ideas': [
    { after: 'step-3-get-under-bed-storage-right', planner: 'storage-box-fit', title: 'How many boxes fit under your bed?', preset: { where: 'bed', sh: [15, 6], bh: [10, 4], pull: [60, 24] } },
  ],
  'diy-floating-shelves': [
    { after: 'typical-shelf-depths-and-heights', planner: 'shelf-spacing', preset: { base: [75, 30] } },
  ],
  'entryway-table-decor-ideas': [
    { after: 'proportions-that-make-it-look-finished', planner: 'picture-height', title: 'How high does the mirror go?', preset: { over: 'table', fw: [100, 40], fh: [76, 30], w: [65, 26], h: [90, 36], n: '1' } },
  ],
  'narrow-hallway-decor-ideas': [
    { after: 'measure-the-route-first', planner: 'hallway-table', preset: { hall: [110, 44] } },
  ],
  'small-home-office-ideas': [
    { after: 'how-much-space-a-desk-actually-needs', planner: 'desk-fit', preset: { wall: [105, 42], depth: [135, 54] } },
  ],
  'kitchen-open-shelving-styling': [
    { after: 'how-high-how-deep-and-how-far-apart', planner: 'shelf-spacing', preset: { item: [25, 10] } },
  ],
  'small-kitchen-organization-ideas': [
    {
      after: '2-measure-the-opening-not-just-the-inside',
      planner: 'storage-box-fit',
      title: 'How many bins go through the door?',
      preset: { where: 'cabinet', sw: [56, 22], sd: [55, 22], sh: [34, 13], op: [50, 20], bw: [25, 10], bd: [40, 16], bh: [15, 6] },
    },
  ],
  'minimalist-living-room-guide': [
    { after: 'step-3-get-the-layout-right', planner: 'rug-size', preset: { sofa: [200, 80] } },
  ],
  'balcony-decor-ideas': [
    { after: 'measure-the-depth-then-plan-the-furniture', planner: 'balcony-planner', preset: { depth: [120, 48], width: [240, 96] } },
  ],
  'apartment-decor-ideas-budget': [
    { after: 'tier-3-about-250-more-the-big-surfaces', planner: 'rug-size', preset: { sofa: [160, 64], rw: [300, 120], rl: [380, 150] } },
  ],
  'small-apartment-organization-ideas': [
    {
      after: 'step-2-measure-the-six-hidden-spaces',
      planner: 'storage-box-fit',
      title: 'How many boxes fit on top of the wardrobe?',
      preset: { where: 'shelf', sw: [100, 40], sd: [55, 22], sh: [35, 14], bw: [40, 16], bd: [50, 20], bh: [28, 11] },
    },
  ],
  'small-laundry-room-organization-ideas': [
    { after: 'step-2-measure-around-the-appliances', planner: 'laundry-space' },
  ],
  'small-studio-apartment-ideas': [
    { after: '25-m-270-sq-ft', room: 'studio-25' },
    { after: '32-m-345-sq-ft-with-a-desk', room: 'studio-32' },
    { after: '35-m-375-sq-ft', room: 'studio-35' },
    { after: '45-m-485-sq-ft', room: 'studio-45' },
  ],
  'cozy-christmas-living-room-ideas': [
    { after: '2-size-it-to-the-ceiling', planner: 'tree-size', preset: { spot: [130, 52], shape: 'full' } },
  ],
  'how-high-to-hang-art': [{ after: 'when-furniture-overrides-the-rule', planner: 'picture-height' }],
  'how-high-to-hang-curtains': [{ after: 'drop-measure-from-the-rod', planner: 'curtain-size' }],
  'what-size-rug-do-i-need': [{ after: 'then-check-the-margin', planner: 'rug-size' }],
  'how-to-arrange-furniture-in-a-small-room': [{ after: 'test-it-before-you-lift-anything', room: 'living' }],
};
