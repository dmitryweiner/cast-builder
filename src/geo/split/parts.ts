// The parts of a split mold: which there are, where their planes stand and
// which way each comes off the clay. Two sides parted by the user's plane;
// with an upright plane, a bottom under a horizontal plane, pulled down, and
// a top over one, pulled up. The sides then run in the band between them.
// Across Z the two halves already are a bottom and a top.
//
// Pure: the planes in the frame of the filled, scaled piece.

import type { SplitChoice } from '../../state';
import type { Axis, Band } from '../release';

export type SplitPartId = 'split-A' | 'split-B' | 'split-bottom' | 'split-top';

export interface SplitPart {
  id: SplitPartId;
  /** the axis the part comes off along: its rays' and its plane's */
  axis: Axis;
  /** the part lies beyond the plane on this side and comes off this way */
  side: 1 | -1;
  /** the parting plane: the coordinate along the axis */
  plane: number;
  /** a side between a bottom and a top: the heights it runs between; null for a part with no other beside it */
  band: Band | null;
}

const AXIS: Record<SplitChoice['axis'], Axis> = { x: 0, y: 1, z: 2 };

/** The parts' ids in their order, known before the piece is measured: the progress bar counts them. */
export function splitPartIds(split: SplitChoice): SplitPartId[] {
  const ids: SplitPartId[] = ['split-A', 'split-B'];
  if (split.axis === 'z') return ids;
  if (split.bottom.on) ids.push('split-bottom');
  if (split.top.on) ids.push('split-top');
  return ids;
}

/** `box` — the filled, scaled piece's bounding box. */
export function splitParts(split: SplitChoice, box: { min: readonly number[]; max: readonly number[] }): SplitPart[] {
  const at = (axis: Axis, pct: number): number => box.min[axis] + ((box.max[axis] - box.min[axis]) * pct) / 100;
  const axis = AXIS[split.axis];
  const plane = at(axis, split.pct);
  const ids = splitPartIds(split);
  const bottom = ids.includes('split-bottom') ? at(2, split.bottom.pct) : null;
  const top = ids.includes('split-top') ? at(2, split.top.pct) : null;
  const band = bottom === null && top === null ? null : { lo: bottom ?? -Infinity, hi: top ?? Infinity };
  const parts: SplitPart[] = [
    { id: 'split-A', axis, side: -1, plane, band },
    { id: 'split-B', axis, side: 1, plane, band },
  ];
  if (bottom !== null) parts.push({ id: 'split-bottom', axis: 2, side: -1, plane: bottom, band: null });
  if (top !== null) parts.push({ id: 'split-top', axis: 2, side: 1, plane: top, band: null });
  return parts;
}
