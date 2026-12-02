import { beforeAll, describe, expect, it } from 'vitest';
import type { Manifold } from 'manifold-3d';
import type { CsgApi } from 'maker-kit/csg/manifold';
import { CsgScope, fromManifold, initCSG, toManifold } from 'maker-kit/csg/manifold';
import { solidify } from '../solidify';
import { castRays, releaseDepth } from '../release';
import type { Band } from '../release';
import { drilledBody, footedBody, wavyVase } from '../testing';
import { validateMesh } from 'maker-kit/3d/validate';
import { rimCut } from './rim';
import { buildHalf } from './index';

let csg: CsgApi;
beforeAll(async () => {
  csg = await initCSG();
});

const WALL = 3;
const LAND = 12;

/** The wavy vase filled, split by the plane x = 0, the two halves and the means to probe them. */
function halves(scope: CsgScope) {
  const solid = solidify(csg, scope, scope.keep(toManifold(csg, wavyVase(csg), { merge: true })));
  const piece = solid.solid;
  const mesh = fromManifold(piece);
  const cut = rimCut(mesh, solid.rim?.zMm ?? 0, solid.rim?.radiusMm ?? 0);
  if (!cut) throw new Error('no rim');
  const cutter = scope.keep(csg.Manifold.union(cut.meshes(120, 100).map((part) => scope.keep(toManifold(csg, part)))));
  const rays = castRays(mesh, 0, 0.5, LAND);
  const build = (side: 1 | -1): Manifold => buildHalf(csg, scope, piece, rays, { plane: 0, side, wallMm: WALL, landMm: LAND, cutter });
  return { piece, rays, cut, a: build(-1), b: build(1) };
}

/** How much of the solid is in a little cube about the point. */
function at(scope: CsgScope, solid: Manifold, x: number, y: number, z: number): number {
  return scope.keep(solid.intersect(scope.keep(csg.Manifold.cube([0.4, 0.4, 0.4], true).translate([x, y, z])))).volume();
}

describe('buildHalf', () => {
  it('two closed shells, each on its side of the plane, off the piece; the vase releases', () => {
    const scope = new CsgScope();
    try {
      const { piece, rays, cut, a, b } = halves(scope);
      for (const side of [-1, 1] as const) expect(releaseDepth(rays, { plane: 0, side, cut: cut.contains }).depthMm).toBe(0);
      for (const half of [a, b]) {
        expect(validateMesh(fromManifold(half)).watertight).toBe(true);
        expect(scope.keep(half.intersect(piece)).volume()).toBeLessThan(1);
      }
      expect(a.boundingBox().max[0]).toBeCloseTo(0, 3);
      expect(b.boundingBox().min[0]).toBeCloseTo(0, 3);
      // the land reaches past the piece's outline by its width
      expect(b.boundingBox().max[1]).toBeCloseTo(30 + LAND, 0);
    } finally {
      scope.dispose();
    }
  });

  it('a shell, not a block: the wall thick behind the piece, nothing past it', () => {
    const scope = new CsgScope();
    try {
      const { b } = halves(scope);
      // behind the vase's side at mid-height: mold from r = 30 out to about 30 + the wall
      expect(at(scope, b, 31, 0, 30)).toBeGreaterThan(0);
      expect(at(scope, b, 30 + WALL - 0.3, 0, 30)).toBeGreaterThan(0);
      expect(at(scope, b, 30 + WALL + 1.5, 0, 30)).toBe(0);
      // over the land the flange is twice the wall thick
      expect(at(scope, b, 2 * WALL - 0.3, 35, 30)).toBeGreaterThan(0);
      expect(at(scope, b, 2 * WALL + 0.5, 35, 30)).toBe(0);
      // the shell's volume is a fraction of the block's
      const box = b.boundingBox();
      const block = (box.max[0] - box.min[0]) * (box.max[1] - box.min[1]) * (box.max[2] - box.min[2]);
      expect(b.volume()).toBeLessThan(block / 4);
    } finally {
      scope.dispose();
    }
  });

  it('the edge follows the wavy rim; no mold inside the mouth', () => {
    const scope = new CsgScope();
    try {
      const { b } = halves(scope);
      const polar = (deg: number, r: number, z: number): number =>
        at(scope, b, r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180), z);
      // a crest at 30° stands to 65, a trough at −30° to 55
      expect(polar(30, 31.5, 64)).toBeGreaterThan(0);
      expect(polar(30, 31.5, 65.5)).toBe(0);
      expect(polar(-30, 31.5, 54)).toBeGreaterThan(0);
      expect(polar(-30, 31.5, 55.5)).toBe(0);
      // inside the crest
      expect(polar(30, 20, 60)).toBe(0);
    } finally {
      scope.dispose();
    }
  });
});

describe('buildHalf in a band', () => {
  /** The piece's sides in the band and the part over or under it, the way the worker builds them. */
  function parts(
    scope: CsgScope,
    mesh: { positions: Float32Array; indices: Uint32Array },
    band: Band,
    cap: { plane: number; side: 1 | -1 },
  ) {
    const piece = scope.keep(toManifold(csg, mesh, { merge: true }));
    const sides = castRays(mesh, 0, 0.5, LAND);
    const across = castRays(mesh, 2, 0.5, LAND);
    const options = { wallMm: WALL, landMm: LAND, cutter: null };
    return {
      piece,
      a: buildHalf(csg, scope, piece, sides, { ...options, plane: 0, side: -1, band }),
      b: buildHalf(csg, scope, piece, sides, { ...options, plane: 0, side: 1, band }),
      cap: buildHalf(csg, scope, piece, across, { ...options, ...cap }),
    };
  }

  /** Closed, one piece, off the piece and off each other. */
  function apart(scope: CsgScope, piece: Manifold, solids: Manifold[]): void {
    for (const solid of solids) {
      expect(validateMesh(fromManifold(solid)).watertight).toBe(true);
      expect(solid.decompose().map((part) => scope.keep(part))).toHaveLength(1);
      expect(scope.keep(solid.intersect(piece)).volume()).toBeLessThan(1);
    }
    for (let i = 0; i < solids.length; i++)
      for (let j = i + 1; j < solids.length; j++)
        expect(scope.keep(solids[i].intersect(solids[j])).volume(), `${i} ${j}`).toBeLessThan(1e-3);
  }

  it('a footed body over a bottom: the sides end at its plane in a flange, the bottom under it', () => {
    const scope = new CsgScope();
    try {
      const zb = 8;
      const { piece, a, b, cap } = parts(scope, footedBody(csg), { lo: zb, hi: Infinity }, { plane: zb, side: -1 });
      apart(scope, piece, [a, b, cap]);
      for (const side of [a, b]) expect(side.boundingBox().min[2]).toBeCloseTo(zb, 3);
      expect(cap.boundingBox().max[2]).toBeCloseTo(zb, 3);
      // the shell behind the body at mid-height, as without a band
      expect(at(scope, b, 31.5, 0, 30)).toBeGreaterThan(0);
      expect(at(scope, b, 30 + WALL + 1.5, 0, 30)).toBe(0);
      // the flange in the bottom's plane: past the shell's back, the land wide, twice the wall thick
      expect(at(scope, b, 36, 10, zb + 1)).toBeGreaterThan(0);
      expect(at(scope, b, 36, 10, zb + 2 * WALL - 0.5)).toBeGreaterThan(0);
      expect(at(scope, b, 36, 10, zb + 2 * WALL + 1)).toBe(0);
      expect(at(scope, b, 30 + LAND - 1, 0, zb + 1)).toBeGreaterThan(0);
      expect(at(scope, b, 30 + LAND + 1, 0, zb + 1)).toBe(0);
      expect(at(scope, a, -36, 10, zb + 1)).toBeGreaterThan(0);
      // the bottom takes the recess
      expect(at(scope, cap, 0, 0, 2)).toBeGreaterThan(0);
    } finally {
      scope.dispose();
    }
  });

  it('a drilled body under a top: the sides end under its plane in a flange, the top over it', () => {
    const scope = new CsgScope();
    try {
      const zt = 40;
      const { piece, a, b, cap } = parts(scope, drilledBody(csg), { lo: -Infinity, hi: zt }, { plane: zt, side: 1 });
      apart(scope, piece, [a, b, cap]);
      for (const side of [a, b]) expect(side.boundingBox().max[2]).toBeCloseTo(zt, 3);
      expect(cap.boundingBox().min[2]).toBeCloseTo(zt, 3);
      // the flange under the top's plane reaches 42, the shell's back about 33
      expect(at(scope, b, 36, 10, zt - 1)).toBeGreaterThan(0);
      expect(at(scope, b, 36, 10, zt - 2 * WALL - 1)).toBe(0);
      // the top lines the hole: a shell the wall thick over its floor, not a plug
      expect(at(scope, cap, 12, 0, 46)).toBeGreaterThan(0);
      expect(at(scope, cap, 12, 0, 55)).toBe(0);
    } finally {
      scope.dispose();
    }
  });
});
