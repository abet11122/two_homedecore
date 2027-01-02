/** Every planner, for the pages built from them. The browser loads only the one it shows. */
import type { Planner } from './types.ts';
import balconyPlanner from './defs/balcony-planner.ts';
import bunkBed from './defs/bunk-bed.ts';
import curtainSize from './defs/curtain-size.ts';
import deskFit from './defs/desk-fit.ts';
import hallwayTable from './defs/hallway-table.ts';
import laundrySpace from './defs/laundry-space.ts';
import overToilet from './defs/over-toilet.ts';
import pictureHeight from './defs/picture-height.ts';
import rugSize from './defs/rug-size.ts';
import shelfSpacing from './defs/shelf-spacing.ts';
import storageBoxFit from './defs/storage-box-fit.ts';
import treeSize from './defs/tree-size.ts';

const all = [
  deskFit, hallwayTable, pictureHeight, storageBoxFit, curtainSize, rugSize,
  shelfSpacing, overToilet, laundrySpace, balconyPlanner, bunkBed, treeSize,
];

export const planners: Record<string, Planner> = Object.fromEntries(all.map((planner) => [planner.id, planner]));
