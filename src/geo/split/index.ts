// A split press mold: shells parted by planes, no punch — two halves, a
// bottom and a top (parts.ts). The clay is pressed into each part and evened
// by the fingers, cut flush with the land and the rim; the clay pieces are
// taken out and joined by hand.
//
// A half is built in the world frame of the piece (filled and scaled): the
// slab of its shell (shell.ts) on the release check's grid, cut to the
// outline of the land — the shadow of that half of the piece on the plane,
// grown by the land — with the piece and the rim cutter (rim.ts) taken out.
// The plane cuts the piece transversally and the back keeps the wall off it:
// no coincident faces.
//
// A side between a bottom and a top (parts.ts) is the same half within its
// band of heights, with a flange in each horizontal plane it ends at, as
// wide as the land: the clay is cut flush with it as with the land. The
// bottom and the top are halves across Z, their land in their plane.
//
// Only the worker imports this module: it needs the CSG.

import type { Manifold, Mat4 } from 'manifold-3d';
import type { CsgApi, CsgScope } from 'maker-kit/csg/manifold';
import { outerOutline, toManifold } from 'maker-kit/csg/manifold';
import type { Axis, Band, RayGrid } from '../release';
import { reachOf } from '../release';
import { shellHeights, shellMesh } from './shell';

export interface HalfOptions {
  /** the parting plane: the coordinate along the rays' axis */
  plane: number;
  /** the half beyond the plane on this side, pulled off this way */
  side: 1 | -1;
  wallMm: number;
  /** the land round the cavity, mm: a flange in the plane the clay is cut flush with */
  landMm: number;
  /** what is taken away over the rim and inside the mouth; null for a closed piece */
  cutter: Manifold | null;
  /** a side between a bottom and a top: the heights it runs between (rays along x or y) */
  band?: Band | null;
}

/** One half in the world frame; `rays` cast along the plane's axis with the land as their margin. */
export function buildHalf(csg: CsgApi, scope: CsgScope, piece: Manifold, rays: RayGrid, options: HalfOptions): Manifold {
  const { plane, side, wallMm, landMm, cutter, band } = options;
  const heights = shellHeights(rays, reachOf(rays, plane, side, band ?? undefined), wallMm);
  const slab = scope.keep(toManifold(csg, shellMesh(rays, plane, side, heights)));
  const land = landPrism(csg, scope, band ? withinBand(scope, piece, band) : piece, rays.axis, plane, side, landMm);
  let half = scope.keep(slab.intersect(land));
  if (band) {
    // the flanges reach past the band's ends and the band cuts them with the shell: no faces laid on faces
    const flanges = seamFlanges(csg, scope, piece, { axis: rays.axis, plane, side, band, landMm, thickMm: 2 * wallMm });
    if (flanges.length > 0) half = scope.keep(csg.Manifold.union([half, ...flanges]));
    half = withinBand(scope, half, band);
  }
  half = scope.keep(half.subtract(piece));
  if (cutter) half = scope.keep(half.subtract(cutter));
  return largestPart(scope, half);
}

/** The solid between the band's heights. */
function withinBand(scope: CsgScope, solid: Manifold, band: Band): Manifold {
  let out = solid;
  if (Number.isFinite(band.lo)) out = scope.keep(out.trimByPlane([0, 0, 1], band.lo));
  if (Number.isFinite(band.hi)) out = scope.keep(out.trimByPlane([0, 0, -1], -band.hi));
  return out;
}

/**
 * A plate in each horizontal plane a side ends at: the piece's section there
 * (holes filled) grown by the land, twice the wall thick into the band, on
 * the side's side of the upright plane. It reaches a millimetre past the
 * plane it lies in: the band cuts it there.
 */
function seamFlanges(
  csg: CsgApi,
  scope: CsgScope,
  piece: Manifold,
  o: { axis: Axis; plane: number; side: 1 | -1; band: Band; landMm: number; thickMm: number },
): Manifold[] {
  const normal: [number, number, number] = [0, 0, 0];
  normal[o.axis] = o.side;
  const seams: [number, number][] = [
    [o.band.lo, o.band.lo - 1],
    [o.band.hi, o.band.hi - o.thickMm],
  ];
  return seams
    .filter(([z]) => Number.isFinite(z))
    .map(([z, from]) => {
      const section = outerOutline(csg, scope, scope.keep(piece.slice(z)));
      const outline = scope.keep(section.offset(o.landMm, 'Round'));
      const plate = scope.keep(scope.keep(outline.extrude(o.thickMm + 1)).translate([0, 0, from]));
      return scope.keep(plate.trimByPlane(normal, o.side * o.plane));
    });
}

/**
 * The half without its islands: pockets of mold in the folds of a mouth
 * (rim.ts), slivers between crests. A loose piece of a mold holds nothing
 * and falls off the print.
 */
function largestPart(scope: CsgScope, solid: Manifold): Manifold {
  const parts = solid.decompose().map((part) => scope.keep(part));
  if (parts.length <= 1) return solid;
  return parts.reduce((best, part) => (part.volume() > best.volume() ? part : best));
}

/**
 * The outline of the land as a prism along the axis: the shadow of the
 * piece's half on the plane, holes filled, grown by the land. `project` sees
 * only along z, so the half is turned to look down the axis and back.
 */
function landPrism(csg: CsgApi, scope: CsgScope, piece: Manifold, axis: Axis, plane: number, side: 1 | -1, landMm: number): Manifold {
  const normal: [number, number, number] = [0, 0, 0];
  normal[axis] = side;
  const half = scope.keep(piece.trimByPlane(normal, side * plane));
  const toLocal = localFrame(axis);
  const shadow = outerOutline(csg, scope, scope.keep(scope.keep(half.transform(toLocal)).project()));
  const outline = scope.keep(shadow.offset(landMm, 'Round'));
  // along the axis far past both ends of the slab, which bounds it anyway
  const box = piece.boundingBox();
  const reach = box.max[axis] - box.min[axis] + 100;
  const prism = scope.keep(scope.keep(outline.extrude(2 * reach)).translate([0, 0, plane - reach]));
  return scope.keep(prism.transform(transpose(toLocal)));
}

/**
 * The turn (world → local) that takes the across coordinates of the rays to
 * x, y and their axis to z — the frame shell.ts builds in, right-handed.
 * Column-major, as Manifold takes it.
 */
function localFrame(axis: Axis): Mat4 {
  const rows: [Axis, Axis, Axis] = axis === 0 ? [1, 2, 0] : axis === 1 ? [2, 0, 1] : [0, 1, 2];
  const m: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  rows.forEach((column, row) => {
    m[column * 4 + row] = 1;
  });
  return m;
}

function transpose(m: Mat4): Mat4 {
  const out: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) out[column * 4 + row] = m[row * 4 + column];
  return out;
}
