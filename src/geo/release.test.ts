import { beforeAll, describe, expect, it } from 'vitest';
import type { CsgApi } from 'maker-kit/csg/manifold';
import { CsgScope, fromManifold, initCSG } from 'maker-kit/csg/manifold';
import { castRays, releaseDepth, reachOf } from './release';
import { drilledBody, fixture, footedBody } from './testing';

let csg: CsgApi;
beforeAll(async () => {
  csg = await initCSG();
});

/** A sphere of radius `r` about the origin, finely faceted. */
function sphere(r: number): { positions: Float32Array; indices: Uint32Array } {
  const scope = new CsgScope();
  try {
    return fromManifold(scope.keep(csg.Manifold.sphere(r, 192)));
  } finally {
    scope.dispose();
  }
}

describe('releaseDepth', () => {
  it('a sphere split at its equator releases both ways', () => {
    const rays = castRays(sphere(20), 0, 0.25);
    expect(releaseDepth(rays, { plane: 0, side: 1 }).depthMm).toBeLessThan(0.3);
    expect(releaseDepth(rays, { plane: 0, side: -1 }).depthMm).toBeLessThan(0.3);
  });

  it('split off its equator, the bigger half catches as deep as the bulge over the plane', () => {
    const r = 20;
    const plane = -0.4 * r;
    const rays = castRays(sphere(r), 0, 0.25);
    const bigger = releaseDepth(rays, { plane, side: 1 });
    // the farthest locked point from the clay: on the plane at the equator's radius
    expect(bigger.depthMm).toBeCloseTo(r * (Math.hypot(0.4, 1) - 1), 0);
    expect(bigger.at?.[0]).toBeCloseTo(plane, 0);
    expect(bigger.lockedMm3).toBeGreaterThan(0);
    // the cap comes off its way
    expect(releaseDepth(rays, { plane, side: -1 }).depthMm).toBeLessThan(0.3);
  });

  it('reads the clay the same on both sides: a ring split across its hole: the bore catches the same on both sides', () => {
    const scope = new CsgScope();
    try {
      // a ring lying in the plane z = 0, split by x = 0: each half is a C, open to its own side
      const ring = fromManifold(
        scope.keep(
          scope.keep(csg.Manifold.cylinder(6, 20, 20, 128, true)).subtract(scope.keep(csg.Manifold.cylinder(8, 12, 12, 128, true))),
        ),
      );
      const rays = castRays(ring, 0, 0.5);
      // the bore holds the mold of the other half's side: from x = 0 the ray runs through air, then the wall
      expect(releaseDepth(rays, { plane: 0, side: 1 }).depthMm).toBeGreaterThan(5);
      expect(releaseDepth(rays, { plane: 0, side: -1 }).depthMm).toBeCloseTo(releaseDepth(rays, { plane: 0, side: 1 }).depthMm, 1);
    } finally {
      scope.dispose();
    }
  });

  it('mold that a cutter takes away is no catch', () => {
    const rays = castRays(sphere(20), 0, 0.5);
    expect(releaseDepth(rays, { plane: -8, side: 1, cut: () => true }).depthMm).toBe(0);
  });

  it('the rays along another axis see the same', () => {
    const rays = castRays(sphere(20), 2, 0.25);
    expect(releaseDepth(rays, { plane: 8, side: -1 }).depthMm).toBeCloseTo(20 * (Math.hypot(0.4, 1) - 1), 0);
    expect(releaseDepth(rays, { plane: 8, side: -1 }).at?.[2]).toBeCloseTo(8, 0);
  });

  it('a recess under a tile is a catch at the rim, as deep as the recess', () => {
    const scope = new CsgScope();
    try {
      const plate = scope.keep(csg.Manifold.cube([30, 30, 6], true).translate([0, 0, 3]));
      const pocket = scope.keep(csg.Manifold.cube([12, 12, 2], true));
      const tile = fromManifold(scope.keep(plate.subtract(pocket)));
      // the mold lies over the face, the rim at the back (z = 0), pulled up
      const found = releaseDepth(castRays(tile, 2, 0.25), { plane: 0, side: 1 });
      expect(found.depthMm).toBeCloseTo(1, 0);
      expect(found.at?.[2]).toBeLessThan(1);
    } finally {
      scope.dispose();
    }
  });

  it('the keychain face up releases its mold upwards', () => {
    expect(releaseDepth(castRays(fixture('keychain'), 2, 0.25), { plane: 0.01, side: 1 }).depthMm).toBeLessThan(0.3);
  });
});

describe('releaseDepth in a band: a side part between a bottom and a top', () => {
  it('a recess under the foot holds the upright halves; over the bottom’s plane they release, the bottom comes off down', () => {
    const body = footedBody(csg);
    for (const axis of [0, 1] as const) {
      const rays = castRays(body, axis, 0.5);
      for (const side of [-1, 1] as const) {
        // the mold in the recess has the foot ring further along the pull; the roof 5 mm over it
        const whole = releaseDepth(rays, { plane: 0, side });
        expect(whole.depthMm, `${axis} ${side}`).toBeGreaterThan(4);
        expect(whole.depthMm, `${axis} ${side}`).toBeLessThan(5.5);
        expect(whole.at?.[2]).toBeLessThan(5);
        expect(releaseDepth(rays, { plane: 0, side, band: { lo: 6, hi: Infinity } }).depthMm, `${axis} ${side}`).toBe(0);
      }
    }
    expect(releaseDepth(castRays(body, 2, 0.5), { plane: 6, side: -1 }).depthMm).toBe(0);
  });

  it('a hole drilled into the top holds the upright half it is in; under the top’s plane it releases, the top comes off up', () => {
    const body = drilledBody(csg);
    const rays = castRays(body, 0, 0.5);
    // the hole is on the + side: the mold in it has the body further along +x
    const held = releaseDepth(rays, { plane: 0, side: 1 });
    expect(held.depthMm).toBeGreaterThan(3);
    expect(held.at?.[2]).toBeGreaterThan(45);
    expect(releaseDepth(rays, { plane: 0, side: -1 }).depthMm).toBe(0);
    expect(releaseDepth(rays, { plane: 0, side: 1, band: { lo: -Infinity, hi: 40 } }).depthMm).toBe(0);
    expect(releaseDepth(castRays(body, 2, 0.5), { plane: 40, side: 1 }).depthMm).toBe(0);
  });

  it('a band is across the rays: rays along z have none', () => {
    const rays = castRays(sphere(20), 2, 1);
    expect(() => releaseDepth(rays, { plane: 0, side: 1, band: { lo: 0, hi: 10 } })).toThrow('a band runs across the rays');
  });
});

describe('reachOf', () => {
  it('is how far the half reaches from the plane at every node', () => {
    const rays = castRays(sphere(20), 0, 0.5);
    const reach = reachOf(rays, 0, 1);
    const centre = rays.nodeAt(0, 0);
    expect(reach[centre]).toBeCloseTo(20, 1);
    expect(reach[rays.nodeAt(12, 0)]).toBeCloseTo(16, 0);
    expect(Number.isNaN(reach[rays.nodeAt(21, 0)])).toBe(true);
  });

  it('in a band, nothing outside it: the rays there are another part’s', () => {
    for (const axis of [0, 1] as const) {
      const rays = castRays(sphere(20), axis, 0.5);
      const whole = reachOf(rays, 0, 1);
      const band = reachOf(rays, 0, 1, { lo: -5, hi: 10 });
      // the node across the rays at (u, z): for x-rays (y, z), for y-rays (z, x)
      const node = (z: number): number => (axis === 0 ? rays.nodeAt(0, z) : rays.nodeAt(z, 0));
      expect(band[node(0)]).toBe(whole[node(0)]);
      expect(band[node(9.5)]).toBe(whole[node(9.5)]);
      expect(Number.isNaN(band[node(-6)])).toBe(true);
      expect(Number.isNaN(band[node(11)])).toBe(true);
      expect(whole[node(11)]).toBeGreaterThan(15);
    }
  });
});
