// English is the default locale and defines the keys of every message set,
// maker-kit's `kit.*` strings among them. Templates (maker-kit's core/format):
// `{name}` is a parameter; `{n|form|form}` picks a word by the number n, the
// forms in the order of the locale's Intl.PluralRules categories (en:
// one/other, ru: one/few/many). Plain messages without parameters can be used
// in index.html via data-i18n / data-i18n-label / data-i18n-title.
import { kitEn } from 'maker-kit/i18n/index';

export const en = {
  ...kitEn,
  title: 'Cast Builder',
  description:
    'Slip-casting and press-molding tooling from a ready STL: a master positive, pour boxes for silicone, a slump mold with its punch, a tile mold and a split mold.',
  tagline: 'molds from a ready STL',
  source: 'Source code',
  clayform: 'Design a piece in Clayform',
  open: 'Open STL',
  'open.title': 'Open an STL file of the piece',
  example: 'Try a sample teapot',
  'drop.title': 'Bring a ready piece',
  'drop.hint': 'Drop an STL here or open one. Units are millimetres, the axis of the piece goes up; a hollow print is filled by itself.',

  'panel.model': 'Model',
  'panel.tooling': 'Tooling',
  'panel.mouth': 'Mouth and parting',
  'panel.bed': 'On the bed',

  'turn.x': 'Turn about X',
  'turn.y': 'Turn about Y',
  'turn.flip': 'Upside down',
  'turn.reset': 'Reset the turns and all settings',
  'turn.hint': 'Stand the piece upright, then spin it so a handle or a spout lies along X, where the mold parts.',
  'ctl.spin': 'Spin',
  'ctl.spin.hint': 'about the vertical axis, degrees',

  'model.info': '{name} · {dims} mm · {k}k triangles',
  'model.notKept': 'The model is too large to keep: open it again after a reload.',
  // what to do when the browser keeps nothing, or not the latest (the kit's banner says what failed)
  'storage.advice.blocked':
    'After a reload the model and the settings are gone: open the model again, and the settings from a file saved with ⬇️.',
  'storage.advice.full': 'After a reload the latest settings are gone: keep them in a file with ⬇️ and open it then.',
  // the settings as a file (settingsFile.ts): the top bar's 📂 and ⬇️, and why a file is refused
  'settings.open': 'Open a settings file',
  'settings.open.title': 'Open a settings file (or drop it on the view)',
  'settings.save': 'Save the settings to a file',
  'settingsFile.broken': 'This file cannot be read as settings.',
  'settingsFile.foreign': 'This file is not a Cast Builder settings file.',
  'settingsFile.newer': 'These settings come from a newer version of the app. Reload the page to get it.',
  'model.pieces':
    'There are {n} separate pieces in the file: a mold is made for one. Export each piece on its own — in Clayform untick “Lid alongside”.',
  'model.notSolid': 'The model is not a closed solid: it has holes or loose edges. Repair it in the program it came from.',
  'model.filled': 'The model was hollow: its inside is filled, the plaster only sees the outside.',
  'model.open':
    'The model is hollow and open where there is no flat cut, so it cannot be filled: the plaster would get into it. Bring a solid model.',
  'model.openBottom':
    'The model is hollow and open at the bottom — a lid as it is printed? Turn it over (“Upside down”): its opening has to look up to be filled.',

  'tab.master': 'Master',
  'tab.master.title': 'A positive with a pouring collar for a mold made by hand',
  'tab.bath': 'Pour boxes',
  'tab.bath.title': 'Printed formwork for pouring silicone, one per part of the mold',
  'tab.slump': 'Press molds',
  'tab.slump.title': 'Molds the clay is pressed into: a dished mold with its punch, a tile mold, a split mold',
  'slump.note':
    'A dished mold: the slab is pressed in, the relief lands on the outside of the piece. The punch sits next to it in the same file.',
  'tile.note':
    'Press the clay into the mold, scrape it flush with the rim, turn the mold over and tap the tile out. The model lies back down, its face is the relief.',
  'split.note':
    'Press the clay into each part and even it with your fingers, cut it flush with the land and the rim; take the pieces out leather-hard and join them, scored and slipped.',
  'press.kind': 'Kind',
  'press.kind.hint': 'a bowl with a punch, a flat tile, or a piece that is not round in a split mold',
  'press.slump': 'Bowl with a punch',
  'press.tile': 'Tile',
  'press.split': 'Split mold',
  'split.axis': 'Plane across',
  'split.axis.hint': 'the axis the parting plane is square to: X and Y part the piece upright, Z across its height',
  'split.axis.x': 'X — upright',
  'split.axis.y': 'Y — upright',
  'split.axis.z': 'Z — level',
  'split.bottom': 'Bottom',
  'split.bottom.hint': 'a part under the sides, taken off downwards: for a foot ring or a recess under the piece',
  'split.bottomPct': 'Bottom plane',
  'split.bottomPct.hint': 'where the bottom parts from the sides, % of the piece’s height',
  'split.top': 'Top',
  'split.top.hint': 'a part over the sides, taken off upwards: for a closed top with a hollow or a hole in it',
  'split.topPct': 'Top plane',
  'split.topPct.hint': 'where the top parts from the sides, % of the piece’s height',
  'split.pct': 'Plane at',
  'split.pct.hint': 'where the plane cuts the piece, % of its size along the axis',
  'split.find': 'Find the plane',
  'split.find.hint':
    'looks for the position of the plane and, for an upright one, the spin of the model with the shallowest undercut; a few seconds',
  'split.finding': 'looking for the plane…',
  'split.found': 'Found: the model spun by {spin}°, the plane at {pct} %, undercut {mm} mm.',
  'catch.note': 'Undercuts — {list}; allowed {limit} mm.',
  'catch.part': '{part}: {mm} mm',

  'ctl.shrink': 'Shrinkage',
  'ctl.shrink.hint':
    'clay shrinks as it dries and fires — the model grows by this much, %, so the fired piece comes out the size of the STL.\n' +
    'Grown: the piece itself — the master, the cavity, the relief; the slump mold grows whole with its punch (the slab is the wall of the piece).\n' +
    'Not grown: the tooling round it — plaster, silicone, the collar, the walls and the land of the press molds, the screw clamps.\n' +
    'The model is multiplied by 1 + p/100. Shrinkage measured from the wet size wants 1 / (1 − p/100): at 12 % set about 13.6 %, or the piece comes out about 1.4 % small.',
  'ctl.spare': 'Collar',
  'ctl.spare.hint': 'a collar over the rim to top the slip up, mm',
  'ctl.plaster': 'Plaster',
  'ctl.plaster.hint': 'thickness of plaster round the cavity, mm',
  'ctl.key': 'Keys',
  'ctl.key.hint': 'radius of the locks on the parting plane, mm; 0 — none',
  'ctl.silicone': 'Silicone',
  'ctl.silicone.hint': 'layer of silicone over the block, mm',
  'ctl.wall': 'Wall',
  'ctl.bathWall.hint': 'wall of the printed formwork, mm',
  'ctl.slumpWall.hint': 'shell of the mold and the punch, mm: only the surface the slab touches is printed',
  'ctl.tileWall.hint': 'floor of the mold under the face of the tile, mm',
  'ctl.land': 'Land',
  'ctl.tileLand.hint': 'the flat rim round the cavity a scraper rides on, mm',
  'ctl.tileCut': 'Cut in two',
  'ctl.tileCut.hint':
    'a base with the relief and a frame over it, held by a skirt: turn the mold over, lift the base off the face, then the frame off the sides',
  'ctl.tileCutPct': 'Cut at, %',
  'ctl.tileFit': 'Skirt fit, mm',
  'ctl.tileFit.hint': 'the gap between the skirt and the base, mm of the print: tighter if the frame wobbles, looser if it does not go on',
  'ctl.tileKey': 'Key',
  'ctl.tileKey.hint': 'a lobe on one side of the outline: the frame goes on one way only and cannot turn',
  'ctl.tileCutPct.hint': 'the height of the cut, % of the cavity’s depth: 0 — the face of the tile, 100 — the rim',
  'ctl.splitLand.hint': 'the flat flange round the cavity in the parting plane, the clay is cut flush with it, mm',
  'ctl.splitWall.hint': 'shell of each part, mm; the land round the cavity is twice as thick',
  'ctl.allowedCatch': 'Allowed undercut',
  'ctl.allowedCatch.hint': 'how deep the piece may catch the mold, mm: leather-hard clay bends a few millimetres, soft clay tears',
  'ctl.slab': 'Slab',
  'ctl.slab.hint': 'thickness of the clay slab — the wall of the piece, mm; the punch is smaller than the mold by exactly this',
  'ctl.ear': 'Ears',
  'ctl.ear.hint': 'seat of a mold ear for the punch leg, mm: the ears and legs reach this much further',
  'ctl.round': 'Round bottom',
  'ctl.round.hint': 'the punch bottom, %: 100 — a cap from the axis, nearly a hemisphere for a bowl; 0 — a flat floor',
  'ctl.ventAt': 'Vents',
  'ctl.ventAt.hint':
    'holes that let the air out from under the slab and break the suction: along the punch axis (top), in the mold bottom with grooves under it (bottom), or both',
  'ctl.ventAt.top': 'top, in the punch',
  'ctl.ventAt.bottom': 'bottom, in the mold',
  'ctl.ventAt.both': 'both',
  'ctl.vent': 'Vent size, mm',
  'ctl.vent.hint': 'diameter of each vent there is, mm',
  'ctl.screws': 'Screw clamps',
  'ctl.screws.hint':
    'lugs on the mold beside the ears and tabs with holes on the punch beside the legs: pull the punch down with screws, steel bolts or a G-clamp on the flat landing under a lug instead of a press, push it off with screws turned in from below',
  'ctl.threadedLugs': 'Thread in the lugs',
  'ctl.threadedLugs.hint':
    'for the printed M10 × 2 screws; off — plain Ø11 holes, as in the tabs, for a steel M10 bolt with a washer and a nut on the landing under the lug',
  'ctl.threadedLugs.note': 'Steel, per lug: a bolt M{d} × {length} (ISO, pitch 1.5), a washer and a nut M{d}',
  'ctl.printScrews': 'Print screws',
  'ctl.printScrews.hint': 'three screws in the same file; they fit every mold, so print them once',
  'ctl.printScrews.note': 'M{d} × {pitch} (pitch {pitch} mm, not the ISO 1.5), {length} mm under the head, head Ø{head}',
  'ctl.printStops': 'Print stops',
  'ctl.printStops.hint':
    'three stops in the same file: slid between a lug and a tab, they let a screw from below push the punch off; they fit every mold, so print them once',
  'ctl.printStops.note': 'Ø{d} × {h} mm, for the {gap} mm gap',
  'ctl.threadFit': 'Thread fit, mm',
  'ctl.threadFit.hint':
    'clearance of the threaded holes in the lugs: more if the screws go in tight; only the mold changes, the printed screws stay the same',
  'ctl.resolution': 'Detail',
  'ctl.resolution.hint': 'grid of the slump mold in the exported file; the preview is coarser',
  'bed.oneFile': 'All in one file',
  'bed.oneFile.hint': 'the pour boxes in one STL laid out on the bed, not a file each',
  'bed.place': 'Layout',
  'bed.place.hint': 'how the parts lie on the bed in the STL; auto breaks them into rows so that the longer side is the shortest',
  'bed.place.auto': 'auto',
  'bed.place.row': 'in a row',
  'bed.place.column': 'one behind another',
  'bed.gap': 'Gap',
  'bed.gap.hint': 'between the parts on the bed, mm',
  'bed.footprint': 'On the bed: {w} × {d} mm',

  'mouth.auto': 'Find the mouth',
  'mouth.auto.hint': 'the largest flat top of the piece, or the rim of a filled hollow one',
  'mouth.z': 'Mouth height',
  'mouth.z.hint': 'where the collar stands, mm: the rim, not the tip of a spout',
  'mouth.r': 'Gate radius',
  'mouth.r.hint': 'radius of the collar, mm; a little narrower than the rim, so the surfaces never coincide',
  'mouth.note': 'Mouth {z} mm high, gate Ø{d} mm.',
  scheme: 'Parting',
  'scheme.hint': 'how the plaster mold comes apart; Auto reads it from the shape',
  'scheme.auto': 'Auto',
  'scheme.dropout': 'One part',
  'scheme.halves': 'Two halves',
  'scheme.halves-bottom': 'Halves and a bottom plate',
  'plug.on': 'Mouth plug',
  'plug.on.hint': 'for a recessed lid: a separate part that casts the ledge inside the mouth',
  'plug.recess': 'Ledge depth',
  'plug.recess.hint': 'how far below the rim the ledge for the lid lies, mm',
  'plug.gallery': 'Gallery radius',
  'plug.gallery.hint': 'radius of the opening above the ledge, mm; wider than the gate, narrower than the rim',

  'mold.whyHandle': 'The model has a through hole (a handle): it cannot come out upwards, the mold parts along the axis.',
  'mold.whyWider':
    'The piece is somewhere wider than above it ({pct} % of the surface catches): it cannot come out upwards, the mold parts along the axis.',
  'mold.dropout': 'The piece is nowhere wider than above it: it comes out upwards, the mold is one part.',
  'mold.wideBase': 'The bottom is wide and flat: a seam across it is the hardest to clean, so the bottom is a separate plate.',
  'mold.narrowBase': 'The bottom is narrow, no separate plate is needed.',
  'mold.manual': 'Parting picked by hand.',
  'mold.undercuts':
    'Undercuts: {pct} % of the surface, the steepest catch {deg}°. The halves will hold the piece: make the relief shallower or spin the piece about its axis.',
  'mold.noPlug':
    'The plug does not fit: the gallery must be wider than the gate by a millimetre and narrower than the rim. The mold keeps a collar.',
  'press.undercut':
    'The piece will not come out of the mold: its outside narrows upwards by up to {mm} mm — the slab will catch and tear on lifting. Slump molding wants a piece that does not get narrower towards the rim.',
  'press.notRound':
    'The piece is not round: its radius varies by up to {mm} mm around the axis, more than half the slab. The punch is round, so the slab will be uneven — slump molding suits a body of revolution.',

  'tile.catch':
    'The tile will not come out of its mold: it catches {mm} mm deep (allowed {limit} mm), {z} mm over its back. A tile mold wants a plate whose face is a relief seen from above, nothing overhanging.',
  'tile.back':
    'The back of the tile is not flat: the mold catches {mm} mm deep at the rim (allowed {limit} mm). The back lies down, the face up — turn the model over if its face is down.',
  'split.catch':
    'Half {half} will not come off: the piece catches {mm} mm deep (allowed {limit} mm) at {z} mm of the height. Move the plane, spin the model or press Find.',
  'split.catchBottom':
    'The bottom will not come off: the piece catches {mm} mm deep (allowed {limit} mm) at {z} mm of the height. Move its plane or turn it off.',
  'split.catchTop':
    'The top will not come off: the piece catches {mm} mm deep (allowed {limit} mm) at {z} mm of the height. Move its plane or turn it off.',
  'split.topOverRim': 'The top starts over the rim: there is nothing for it to hold. Set its plane under {pct} % or turn it off.',

  'progress.loading': 'loading the boolean operations module',
  'progress.model': 'preparing the model',
  'progress.checkMeshes': 'checking the meshes',
  'progress.slump': 'slump mold',
  'progress.punch': 'punch',
  'progress.screws': 'screw clamps',
  'progress.analyze': 'parting analysis',
  'progress.master': 'master positive',
  'progress.block': 'plaster block',
  'progress.part': 'part {i} of {n}',
  'progress.release': 'undercut check',
  'progress.tile': 'tile mold',
  'progress.split': 'part {i} of {n}',
  'progress.find': 'looking for the plane: {i} of {n}',
  'progress.export': 'building…',

  'part.master': 'Master positive',
  'part.half-A': 'Half A',
  'part.half-B': 'Half B',
  'part.bottom': 'Bottom plate',
  'part.single': 'Whole mold',
  'part.plug': 'Mouth plug',
  'part.bath': 'Pour box: {part}',
  'part.slump': 'Slump mold',
  'part.punch': 'Punch',
  'part.tile': 'Tile mold',
  'part.tile-base': 'Tile mold: base',
  'part.tile-frame': 'Tile mold: frame with a skirt',
  'part.split-A': 'Half A',
  'part.split-B': 'Half B',
  'part.split-bottom': 'Bottom',
  'part.split-top': 'Top',
  'part.screws': 'Screws M{d} × {pitch}, {length} mm',
  'part.stops': 'Stops Ø{d} × {h} mm',
  'size.box': '{dims} mm',

  'export.master': 'Export master',
  'export.bath': 'Export pour boxes',
  'export.slump': 'Export mold',
  'export.tile': 'Export mold',
  'export.split': 'Export parts',
  'export.busy': 'Building…',
  'audit.parts': '{n} {n|part|parts}, {k}k triangles',
  'audit.step': 'building: {step} ({i} of {n})',
  'audit.none': 'Open a model to build its tooling.',
  'error.read': 'Could not read the file: {error}',
  'error.build': 'The tooling failed: {error}',
  'error.export': 'The export failed: {error}',
};

export type Key = keyof typeof en;
export type Messages = Readonly<Record<Key, string>>;
