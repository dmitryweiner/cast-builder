# PLAN-SPLIT-PARTS-FILE — a split mold in parts, the settings in a file

Status: **done** (2026-12-02): `project-file` and `split-parts`, results
under each design.

Two features, two branches and two PRs, in this order:

1. `project-file` — the settings saved to a JSON file and opened from one
   (small, independent; goes first).
2. `split-parts` — the split press mold in more than two parts: two sides,
   a bottom, a top.

## What is asked (2026-12-02)

- A split mold in several parts: top / bottom / sides.
- The current parameters saved to JSON.
- The parameters restored from JSON.

## What there is now

- **Two halves** (`mode: 'split'`, the press tab): one plane square to x, y
  or z at `pct` % of the filled piece's extent (`Setup.split`); half A on
  the − side pulled along −axis, half B on the + side along +axis. A half is
  a height field over the plane on the release check's grid (`split/shell`),
  cut to its land's outline (the shadow of the half grown by `splitLandMm`),
  the piece and the rim cutter taken out (`split/index`). The release check
  (`geo/release`) measures the catch in mm per half and takes a `cut`
  predicate: where the mold is taken away, nothing is counted. Find scans
  the position and, for an upright plane, the spin.
- The plaster mold of the pour boxes already has "halves and a bottom
  plate" (`bath`, `scheme: 'halves-bottom'`) — not touched here.
- maker-kit v0.5.2 (the tag in hand) has the project file:
  `core/projectFile` (`encodeProjectFile`, `decodeProjectFile` — reasons
  `broken` / `foreign` / `newer`, never a throw; `projectFileName`) and
  `ui/files` (`download`, `pickFile`), with the strings `kit.topbar.open`,
  `kit.topbar.save`, `kit.file.*` in en and ru. Clayform uses them (📂 ⬇️ in
  its top bar, a file dropped on the window). **No kit change is needed.**

## Decisions (2026-12-02)

Split mold in parts:

- **Q1 — which mold**: the press mold "Two halves" (`split`). The plaster
  mold already has a bottom plate, and its top is the pouring collar.
- **Q2 — which parts**: the sides stay two (one upright plane, x or y, its
  position and the spin as now); a **bottom** and a **top** are each
  optional, a horizontal plane each — 2, 3 or 4 parts. With the plane across
  Z the two halves already are a top and a bottom: the new rows are hidden.
  (Rejected: four sides on two crossed planes — a quarter has no pull along
  an axis, its seams at 45°, its own shell and land, Find in two
  dimensions.)
- **Q3 — how the parts are used**: **each part on its own**, as the halves
  now: the clay pressed into each, cut flush, the pieces taken out
  leather-hard and joined by hand. **A land along every seam**: a side part
  has a flange in the upright plane (as now) and one in each horizontal
  plane it ends at; the bottom and the top a flange in their plane.
  (Rejected: the sides only cut flat at the horizontal planes — a narrow
  edge to cut the clay along; parts that assemble into one mold with keys —
  much more work.)
- **Q4 — the heights**: % of the filled piece's height, as the upright
  plane: the bottom 2–48 % (default 10), the top 52–98 % (default 90), at
  least 10 % between them. (Rejected: mm.)
- **Q5 — Find**: scans the upright plane and the spin as now, inside the
  band the bottom and the top leave to the sides; their heights stay the
  user's. (Rejected: the heights scanned too — about 5× the time, over a
  minute on the hollow teapot or the vase.)
- **Q6 — the name**: the kind "Two halves" becomes "Split mold" /
  «Разъёмная форма»; the parts "Half A", "Half B", "Bottom", "Top" /
  «Половина A», «Половина B», «Низ», «Верх».

The settings in a file:

- **Q7 — what goes into the file**: **the settings only** — the mode and
  the press kind, every mold parameter, the scheme, the resolution, the
  bed: a recipe for any model. Not the setup of the model in hand (its turn
  and spin, the mouth, the plug, the split planes and the bottom and the
  top), not the language, not the model. (Rejected: the settings with the
  setup; everything with the model's mesh, 1–7 MB.)
- **Q8 — the setup when opening**: does not arise — the file has no setup.
- **Q9 — the interface**: 📂 "Open a project file" and ⬇️ "Save the
  project to a file" in the top bar after 📄, as in Clayform (the kit's
  strings and order); a `.json` dropped on the view opens it, an `.stl`
  opens the model as now. The file is named after the model,
  `<model>.cast-builder.json` (`cast-builder.json` with none); no name is
  asked. (Rejected: the buttons in the panel; a name asked; one fixed name.)
- **Q10 — the mode**: the file's mode is applied — the tab and the press
  kind it was saved in. (Rejected: the tab in hand kept, as Reset does.)

## Design — the settings in a file (`project-file`)

### Format

The kit's wrapper, the settings inside it:

```json
{
  "app": "cast-builder",
  "version": 1,
  "name": "vase",
  "savedAt": "2026-12-02T10:00:00.000Z",
  "state": {
    "settings": {
      "mode": "split",
      "press": "split",
      "mold": { "shrinkPct": 12, "…": "…" },
      "scheme": "auto",
      "resolution": 192,
      "bed": { "place": "auto", "gapMm": 15, "oneFile": false }
    }
  }
}
```

- `app` is the literal `cast-builder` (the app id); `version` is the file's
  own, 1, apart from the localStorage record's. `name` is the model's name
  when the file was saved — for the user's eyes only, never checked.
- `state.settings`, not the settings bare: room for more beside them
  without a new version.
- Read through `decodeProjectFile` with `sanitizeSettings`: a hand-edited
  file with fields missing gets the **defaults** for them, not the values in
  hand — the same file always opens the same settings. Out-of-range numbers
  are clamped as from the UI. A file with no `settings` is `broken`.
- New settings later need no new version: the sanitizer fills them, and an
  old file opens with their defaults.

### Opening

- The settings from the file replace the settings in hand, the mode
  included (Q10); the setup and the model stay. One undo step
  (`edit(…, true)`), kept in localStorage as any edit; a new preview as
  after any change of the settings.
- An unreadable file: its reason (`settingsFile.broken`, `foreign`,
  `newer`) in the panel's message list; the project stays as it was.

### Code

- `src/settingsFile.ts` (pure):
  `encodeSettingsFile(name, settings, savedAt?)`;
  `decodeSettingsFile(text)` → the kit's `{ ok: true, name, state }` or
  `{ ok: false, reason }`; `settingsFileName(modelName)`,
  `isSettingsFileName(name)`. Tests in node: a
  round trip; a partial file → defaults; foreign / broken / newer refused;
  no language, no setup, no model in the text; decode ∘ encode idempotent.
- `index.html`: the two buttons. `src/app.ts`: ⬇️ — the kit's `download`
  of the text; 📂 — `pickFile('.json,application/json')`; the stage's drop
  takes a `.json` to the settings, anything else to the model as now.
- i18n: `storage.advice.*` may add "save the settings to a file" (the
  model and its setup are still lost with a refused storage).
- Smoke: a step — a model, a few changes, ⬇️ (a real download, its JSON
  read), Reset and another tab, 📂 the saved file → the values and the tab
  back, the model kept; undo takes it back; a foreign `.json` dropped is
  refused, the saved one dropped opens; with no model the file is
  `cast-builder.json`.
- Docs: `docs/tooling.md` (a section "Settings file"), README, AGENTS.md
  (layout, invariants, the smoke's list).

### Results (2026-12-02)

`npm run check` and the smoke (dev) pass; the new step takes ~4 s.

What came out differently from the design above:

- **The module is `settingsFile.ts`**, its texts the app's own
  (`settings.open`, `settings.save`, `settingsFile.*`), not the kit's
  `kit.topbar.open` / `save` and `kit.file.*`: those speak of a project,
  and the file holds the settings only (Q7).
- **No jsdom test of the wiring**: `startApp` needs the worker and WebGL,
  which jsdom has not; the buttons and the drop are checked by the smoke,
  as the rest of `app.ts`.
- **Found on the way**: the message list kept the lines of the mode before
  while the new mode's build was on its way (`renderResult` returned before
  it when there was no build yet); it is now cleared with the part list —
  the refusal of a file went only when the next build came.

## Design — the split mold in parts (`split-parts`)

### Setup

`Setup.split` grows: `{ axis, pct, bottom: { on, pct }, top: { on, pct } }`.
The sanitizer fills them for an old record (`on: false`, 10 / 90), clamps
the ranges and keeps 10 % between them; idempotent, never throws. The
localStorage record stays version 2 (the sanitizer fills the new fields; a
test reads an old record). With `axis: 'z'` the bottom and the top are
ignored by the worker and hidden in the panel. Being setup, they belong to
the model in hand and are not in the settings file (Q7).

### Geometry (worker; `geo/split`)

The piece filled and scaled as now; heights in the placed frame:
`zb = min z + h·bottom.pct`, `zt = min z + h·top.pct` (only those turned on).

- **The sides** — the halves as now, inside the **band** `zb < z < zt`:
  - the release check gets the band in its `cut` (outside it the mold is
    another part's, no catch there) — together with the rim cutter's;
  - the shell's reach is taken only from the rays inside the band (outside
    it NaN), so the foot below never thickens the shell above;
  - the half is clipped to the band; the land prism is the shadow of the
    piece's half **inside the band**;
  - a horizontal flange at each end of the band (Q3): the section of the
    piece there grown by the land, on that half's side, `2w` thick into the
    band, fused with the shell.
- **The bottom** — the half of a z-plane at `zb` on the − side, pulled down;
  **the top** — on the + side at `zt`, pulled up: exactly today's halves
  across Z, so `buildHalf` with the rays along z is reused, its land a
  flange in its plane. One cast of the rays along z serves both; the sides'
  rays along x or y are cast once as now.
- An open piece: the rim cutter takes from every part as now. The top plane
  above the lid's crest leaves no top to mold: refused with its message
  (`split.topOverRim`).
- Each part turned for the print with its pull down (`turnForPrint`): the
  bottom as it stands, the top turned over, the sides as now.
- Parts: `split-A`, `split-B`, `split-bottom`, `split-top`; files
  `vase-split-bottom.stl`; all in one with "All in one file".
- `split.catch` names the part (`{part}` instead of `{half}`), and the
  height of the catch as now.

### Find (Q5)

The scan of the sides inside the band; the bottom's and the top's depths do
not depend on the spin (their pull is along z) and are measured once; the
depth reported is the deepest of all parts.

### Panel, i18n

In the split setup, for an upright axis: ☐ **Bottom** with its height, ☐
**Top** with its height (`ui/press.ts` `splitControls`); the undercuts note
lists every part; the kind renamed (Q6); `split.note` speaks of parts, not
halves.

### Tests (red first)

Analytic bodies in `geo/testing.ts`:

- a body of revolution with a **recessed base** (a foot ring): two halves
  catch about the recess's depth; with a bottom over the recess every part
  releases;
- a closed body with a **dimple on top** (an apple): two halves catch it; a
  top part releases it;
- the parts: closed, one piece each, none overlapping the piece or another
  part in the world frame; the sides end at the band; a flange at each seam;
- the fixtures: `cup-hollow` with a bottom — 3 parts, the rim cut; the
  hollow teapot with a bottom and a top (the spout in the upright plane);
- sanitizers (old setup → `on: false`, the band kept), the panel (rows
  shown only for x / y), Find inside the band.

### Milestones

- **M0 — measure**: the band's parts on the fixtures and the analytic
  bodies in node; the preview's time with 4 parts (now 0.8–1.2 s for 2; the
  vase 2.4–2.6 s). Over ~4 s on the vase → the bottom and the top on a
  coarser cell in a preview.
- **M1 — setup**: `Setup.split.bottom/top`, the sanitizer, storage.
- **M2 — the band** in the release check and the shell (tests on the
  analytic bodies).
- **M3 — the parts**: the sides clipped, the flanges, the bottom and the
  top, the turn, the ids, the refusals.
- **M4 — Find** inside the band.
- **M5 — panel, i18n**.
- **M6 — smoke, docs, AGENTS.md**: the cup with a bottom (3 files and one
  file), the timings, "What is not there" corrected.

### Results (2026-12-02)

`npm run check` and the smoke (dev and `--preview`) pass. M0 measured on
the fixtures and MathSculpt's vase (M1 Max, node):

| Job                                | two parts   | four parts  |
| ---------------------------------- | ----------- | ----------- |
| hollow cup, preview / export       | 0.8 / 1.6 s | 1.4 / 2.8 s |
| hollow teapot, preview / export    | 1.2 / 1.2 s | 2.0 / 2.1 s |
| wavy vase (analytic)               | 1.7 / 3.5 s | 2.8 / 4.8 s |
| MathSculpt's vase (263k triangles) | 2.4 / 3.3 s | 3.2 / 4.4 s |

The vase's preview stays under the ~4 s of M0: no coarser cell for the
bottom and the top.

What came out differently from the design above:

- **The ranges keep the band**: the bottom 2–45 %, the top 55–98 % — 10 %
  apart whatever is set, so the sanitizer never moves one for the other.
- **The catch messages**: `split.catch` keeps `{half}` for the halves; the
  bottom and the top have their own (`split.catchBottom`,
  `split.catchTop`) — a message's parameter is not translated, so it
  cannot carry a part's name.
- **The test bodies**: a dimple round the axis (an apple) is a mouth to
  `solidify` — filled, the mold ending at its rim, as for any open piece.
  The top is tested on a cylinder with a hole drilled off the axis; a
  footed body and an hourglass (a waist the bottom catches) do the rest.
- **The top lines a hole**, as every part follows the piece: a shell the
  wall thick over its floor and walls, not a plug.
- **The flanges** are built a millimetre past their plane and cut with the
  shell by the band; their trim at the upright plane lies on the shell's
  face there, and the union comes out closed and in one piece (tested).
- The progress bar says "part i of n".

## What will not be there

- Four sides, an upright plane at a slant, a parting surface that is not a
  plane.
- Parts that assemble into one mold, keys between them.
- Find choosing the heights of the bottom and the top.
- The setup or the model in the settings file; several files at once;
  presets.
