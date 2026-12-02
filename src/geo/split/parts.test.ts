import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../../state';
import type { SplitChoice } from '../../state';
import { splitPartIds, splitParts } from './parts';

const box = { min: [-40, -30, 0], max: [60, 30, 100] };
const choice = (over: Partial<SplitChoice>): SplitChoice => ({ ...defaultSetup().split, ...over });
const on = (pct: number) => ({ on: true, pct });

describe('splitParts', () => {
  it('two halves across the axis, at the share of the piece’s extent along it; no band', () => {
    expect(splitParts(choice({ axis: 'x', pct: 30 }), box)).toEqual([
      { id: 'split-A', axis: 0, side: -1, plane: -10, band: null },
      { id: 'split-B', axis: 0, side: 1, plane: -10, band: null },
    ]);
  });

  it('a bottom and a top: the sides run between their planes, they come off down and up', () => {
    expect(splitParts(choice({ axis: 'y', pct: 50, bottom: on(10), top: on(90) }), box)).toEqual([
      { id: 'split-A', axis: 1, side: -1, plane: 0, band: { lo: 10, hi: 90 } },
      { id: 'split-B', axis: 1, side: 1, plane: 0, band: { lo: 10, hi: 90 } },
      { id: 'split-bottom', axis: 2, side: -1, plane: 10, band: null },
      { id: 'split-top', axis: 2, side: 1, plane: 90, band: null },
    ]);
  });

  it('a bottom alone: the sides run up to the top of the piece and past it', () => {
    const parts = splitParts(choice({ bottom: on(20), top: { on: false, pct: 70 } }), box);
    expect(parts.map((part) => [part.id, part.band])).toEqual([
      ['split-A', { lo: 20, hi: Infinity }],
      ['split-B', { lo: 20, hi: Infinity }],
      ['split-bottom', null],
    ]);
  });

  it('a top alone: the sides run from under the piece', () => {
    const parts = splitParts(choice({ top: on(80) }), box);
    expect(parts.map((part) => [part.id, part.band])).toEqual([
      ['split-A', { lo: -Infinity, hi: 80 }],
      ['split-B', { lo: -Infinity, hi: 80 }],
      ['split-top', null],
    ]);
  });

  it('across Z the two halves are a bottom and a top already: the bottom and the top asked for are not there', () => {
    expect(splitParts(choice({ axis: 'z', pct: 40, bottom: on(10), top: on(90) }), box)).toEqual([
      { id: 'split-A', axis: 2, side: -1, plane: 40, band: null },
      { id: 'split-B', axis: 2, side: 1, plane: 40, band: null },
    ]);
  });
});

describe('splitPartIds', () => {
  it('names the parts before the piece is measured', () => {
    expect(splitPartIds(choice({}))).toEqual(['split-A', 'split-B']);
    expect(splitPartIds(choice({ bottom: on(10), top: on(90) }))).toEqual(['split-A', 'split-B', 'split-bottom', 'split-top']);
    expect(splitPartIds(choice({ axis: 'z', top: on(90) }))).toEqual(['split-A', 'split-B']);
  });
});
