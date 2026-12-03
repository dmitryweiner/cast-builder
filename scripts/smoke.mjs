// Browser smoke of the real app: the sample model through every mode, its
// thumbnail, an STL opened from a file (a hollow print gets filled), a
// slump mold with screw clamps (their thread fit) and its printed screws and
// stops with their sizes named, a slump mold for steel bolts (plain holes,
// stops only), the parts laid out on the bed and pour boxes in one file, a
// keychain's tile mold (refused face down) and cut in two, a hollow cup in a mold of two
// halves (a file each or one, Find, the press kind remembered) and with a
// bottom and a top (four parts; none across Z), the
// project kept over a reload and Reset, the settings saved to a file and
// opened back (📂 and a drop; a foreign file refused; one undo step),
// Clayform's printable teapot, lid and "lid alongside" file, real downloads,
// the model turned and spun by a preset, language detection and memory, the
// panel as a sheet and no horizontal scroll on a phone, no console errors. With --preview it runs against a fresh
// production build and also checks that the app — the worker and its WASM
// included — works offline, and that a new deploy reaches a page already
// open (phones suspend pages, never close them) with the project intact.
//
//   npm run smoke               # dev server
//   npm run smoke -- --preview  # production build + offline and update checks
//   npm run smoke -- --shots    # also saves shots/<viewport>-<locale>.png
//
// Prints one line per step, with the time of each build; exits 1 on the
// first failed step or on any console error. New checks are new steps
// here, not new scripts.

import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { check, launch, offline, parseArgs, VIEWPORTS } from 'maker-kit/harness';

const flags = parseArgs(process.argv.slice(2));
const preview = flags.has('preview');
const shots = flags.has('shots');
// this project's own ports (maker-kit's docs/harness.md lists them)
const app = await launch({ preview, ports: { dev: 5291, preview: 4291 } });
const fixture = (name) => resolve(import.meta.dirname, '../fixtures', `${name}.stl`);

/** Waits until the part list shows `count` parts (the preview has arrived). */
async function parts(page, count, timeout = 60000) {
  await page.waitForFunction((n) => document.querySelectorAll('#partList li').length === n, count, { timeout });
  return page.locator('#partList li').allTextContents();
}

/**
 * Waits for a line of the panel's message list in the colour of `severity`
 * ('bad' blocks the download, 'warn' does not) that says `words`.
 */
function message(page, severity, words, timeout = 60000) {
  return page.waitForFunction(
    ([kind, text]) => [...document.querySelectorAll(`#messages .message.${kind}`)].some((line) => line.textContent.includes(text)),
    [severity, words],
    { timeout },
  );
}

/** How many pixels of the model thumbnail differ from its background — 0 is a blank picture. */
async function thumbPixels(page) {
  return page.evaluate(() => {
    const thumb = document.querySelector('#thumb');
    if (!(thumb instanceof HTMLCanvasElement) || thumb.width === 0) return 0;
    const copy = document.createElement('canvas');
    copy.width = thumb.width;
    copy.height = thumb.height;
    const ctx = copy.getContext('2d');
    ctx.drawImage(thumb, 0, 0);
    const data = ctx.getImageData(0, 0, copy.width, copy.height).data;
    const [r, g, b] = data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b) > 30) count++;
    }
    return count;
  });
}

/** Connected pieces of a binary STL: triangles sharing a vertex (welded by its exact coordinates) are one piece. */
function stlBodies(buffer) {
  const count = buffer.readUInt32LE(80);
  const ids = new Map();
  const parent = [];
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let t = 0; t < count; t++) {
    const base = 84 + t * 50 + 12;
    const corners = [0, 1, 2].map((k) => {
      const key = buffer.subarray(base + k * 12, base + k * 12 + 12).toString('hex');
      if (!ids.has(key)) {
        ids.set(key, parent.length);
        parent.push(parent.length);
      }
      return ids.get(key);
    });
    for (const corner of corners.slice(1)) parent[find(corner)] = find(corners[0]);
  }
  return new Set(parent.map((_, i) => find(i))).size;
}

/** Clicks a tab and waits for the parts of the new mode. */
async function mode(page, tab, count) {
  await page.click(tab);
  await page.waitForFunction(() => document.querySelectorAll('#partList li').length === 0, null, { timeout: 5000 }).catch(() => {});
  return parts(page, count);
}

await app.run(
  async () => {
    await app.step('English by default, an empty stage invites a model', async () => {
      const { page, context } = await app.open({ locale: 'de-DE' });
      check((await page.locator('h1').textContent()) === 'Bring a ready piece', 'heading is not English');
      check(await page.locator('#empty').isVisible(), 'the empty stage is hidden');
      check(await page.locator('#exportBtn').isDisabled(), 'export is enabled without a model');
      check(await page.locator('#newProject').isDisabled(), '📄 New is enabled without a model');
      await context.close();
    });

    await app.step('the sample teapot gets pour boxes, a master and a slump mold', async () => {
      const { page, context } = await app.open();
      await page.click('#exampleBtn');
      await page.waitForFunction(() => document.querySelector('#modelInfo')?.textContent?.startsWith('teapot'));
      check(!(await page.locator('#empty').isVisible()), 'the empty stage stays over the model');
      check(await page.locator('#thumb').isVisible(), 'no thumbnail of the model');
      await page.waitForFunction(() => document.querySelector('#thumb')?.width > 0);
      check((await thumbPixels(page)) > 1000, 'the thumbnail is blank');
      // the axes are labelled inside the picture, X running to the right of the axis
      const axes = await page.evaluate(() => {
        const box = document.querySelector('#thumbBox').getBoundingClientRect();
        return Object.fromEntries(
          ['X', 'Y', 'Z'].map((name) => {
            const label = document.querySelector(`#axis${name}`).getBoundingClientRect();
            const inside =
              label.width > 0 && label.left >= box.left && label.right <= box.right && label.top >= box.top && label.bottom <= box.bottom;
            return [name, { inside, x: label.left, y: label.top }];
          }),
        );
      });
      check(
        Object.values(axes).every((axis) => axis.inside),
        `axis labels outside the thumbnail: ${JSON.stringify(axes)}`,
      );
      check(axes.X.x > axes.Z.x && axes.Z.y < axes.X.y, `the axes are not X right, Z up: ${JSON.stringify(axes)}`);
      // the spout widens the piece: its bottom counts as narrow, two halves do
      const boxes = await parts(page, 2);
      check(boxes[0].startsWith('Pour box: half A'), `pour boxes: ${boxes.join(' | ')}`);
      check((await page.locator('#mouthNote').textContent()).startsWith('Mouth 120'), 'the mouth is not on the rim');
      check(!(await page.locator('#exportBtn').isDisabled()), 'export is disabled');
      const master = await mode(page, '#tabMaster', 1);
      check(master[0].startsWith('Master positive'), `master: ${master.join(' | ')}`);
      check(await page.locator('#mouthCard').isVisible(), 'the mouth card is hidden for the master');
      check(!(await page.locator('#bedCard').isVisible()), 'the bed card is shown for a master of one part');
      const slump = await mode(page, '#tabSlump', 2);
      check(slump[0].startsWith('Slump mold') && slump[1].startsWith('Punch'), `slump: ${slump.join(' | ')}`);
      check(await page.locator('#bed_place').isVisible(), 'no layout of the slump mold on the bed');
      check((await page.locator('#bedNote').textContent()).startsWith('On the bed'), 'no footprint of the slump mold');
      check(!(await page.locator('#mouthCard').isVisible()), 'the mouth card is shown for the slump mold');
      check(await page.locator('#mold_slab').isVisible(), 'no slab slider in the slump mode');
      check((await page.locator('#mold_ventAt').inputValue()) === 'both', 'the vents are not in both parts by default');
      check(await page.locator('#mold_vent').isVisible(), 'no size of the vents');
      check(!(await page.locator('#mold_plaster').isVisible()), 'the plaster slider in the slump mode');
      await context.close();
    });

    await app.step('the mode survives a reload', async () => {
      const { page, context } = await app.open();
      await page.click('#tabMaster');
      await page.reload();
      check((await page.locator('#tabMaster').getAttribute('aria-selected')) === 'true', 'the mode was lost on reload');
      await context.close();
    });

    await app.step("a browser that keeps nothing says so, with Cast Builder's advice", async () => {
      const { page, context } = await app.open({
        script: () => {
          Storage.prototype.setItem = () => {
            throw new DOMException('denied', 'SecurityError');
          };
        },
      });
      check(await page.locator('#storageBanner').isHidden(), 'the banner is shown before anything was refused');
      await page.click('#tabMaster');
      await page.waitForFunction(() => !document.querySelector('#storageBanner')?.hidden, null, { timeout: 5000 });
      const note = await page.locator('#storageBanner').textContent();
      check(note.includes('does not keep your project') && note.includes('open the model again'), `the banner says: ${note}`);
      check(await page.locator('#storageBanner.bad').isVisible(), 'a browser that keeps nothing is not in the blocker colour');
      await context.close();
    });

    await app.step('the project survives a reload; Reset puts the settings back, the model, the language and the tab stay', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('bowl'));
      await mode(page, '#tabSlump', 2);
      await page.check('#mold_screws');
      await page.fill('#mold_threadFit', '0.65');
      await page.click('#turnX');
      await page.click('#model_spin_v90');
      const turned = await page.locator('#modelInfo').textContent();
      await page.reload();
      await page.locator('#thumbBox').waitFor();
      check(
        (await page.locator('#modelInfo').textContent()) === turned,
        `the model came back as ${await page.locator('#modelInfo').textContent()}`,
      );
      check((await page.locator('#model_spin').inputValue()) === '90', 'the spin was lost on reload');
      check((await page.locator('#tabSlump').getAttribute('aria-selected')) === 'true', 'the mode was lost on reload');
      check(await page.locator('#mold_screws').isChecked(), 'the clamps were lost on reload');
      check((await page.locator('#mold_threadFit').inputValue()) === '0.65', 'the thread fit was lost on reload');
      check(!(await page.locator('#modelNote').isVisible()), 'a small model is said to be too large to keep');
      await page.selectOption('.lang-field select', 'ru');
      await page.click('#turnReset');
      check((await page.locator('#model_spin').inputValue()) === '0', 'Reset left the spin');
      check(!(await page.locator('#mold_screws').isChecked()), 'Reset left the clamps on');
      check((await page.locator('#tabSlump').getAttribute('aria-selected')) === 'true', 'Reset changed the mode tab');
      check((await page.locator('html').getAttribute('lang')) === 'ru', 'Reset changed the language');
      check((await page.locator('#modelInfo').textContent()).startsWith('bowl'), 'Reset dropped the model');
      await parts(page, 2);
      await page.reload();
      check((await page.locator('#model_spin').inputValue()) === '0', 'the reset spin was not kept');
      check(!(await page.locator('#mold_screws').isChecked()), 'the reset clamps were not kept');
      await parts(page, 2);
      await context.close();
    });

    await app.step('the settings go to a file and come back by 📂 or a drop, one undo step; a file not ours is refused', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('bowl'));
      await mode(page, '#tabSlump', 2);
      await page.check('#mold_screws');
      await page.fill('#mold_threadFit', '0.65');
      await parts(page, 2);
      /** The file ⬇️ downloads. */
      const save = async () => (await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('#settingsSave')]))[0];
      const file = await save();
      check(file.suggestedFilename() === 'bowl.cast-builder.json', `file named ${file.suggestedFilename()}`);
      const path = await file.path();
      const text = readFileSync(path, 'utf8');
      const saved = JSON.parse(text);
      check(saved.app === 'cast-builder' && saved.version === 1 && saved.name === 'bowl', `the wrapper is ${text.slice(0, 80)}`);
      check(Object.keys(saved.state).join() === 'settings', `the file keeps ${Object.keys(saved.state).join()}`);
      check(saved.state.settings.mode === 'slump' && saved.state.settings.mold.screws === true, 'the file lost the mode or the clamps');
      check(saved.state.settings.mold.threadFitMm === 0.65, `the file keeps the fit ${saved.state.settings.mold.threadFitMm}`);

      await page.click('#turnReset');
      await mode(page, '#tabMaster', 1);
      check(!(await page.locator('#mold_screws').isChecked()), 'Reset left the clamps on');
      const chooser = page.waitForEvent('filechooser');
      await page.click('#settingsOpen');
      await (await chooser).setFiles(path);
      await page.locator('#mold_screws:checked').waitFor({ timeout: 5000 });
      check((await page.locator('#tabSlump').getAttribute('aria-selected')) === 'true', 'the file did not bring its mode back');
      check((await page.locator('#mold_threadFit').inputValue()) === '0.65', 'the file did not bring the fit back');
      check((await page.locator('#modelInfo').textContent()).startsWith('bowl'), 'the file dropped the model');
      await parts(page, 2);
      await page.click('#undo');
      check((await page.locator('#tabMaster').getAttribute('aria-selected')) === 'true', 'undo did not take the file back');
      check(!(await page.locator('#mold_screws').isChecked()), 'undo left the clamps of the file');

      /** Drops a file of this name and text on the view. */
      const drop = async (name, content) => {
        const dataTransfer = await page.evaluateHandle(
          ([n, c]) => {
            const transfer = new DataTransfer();
            transfer.items.add(new File([c], n, { type: 'application/json' }));
            return transfer;
          },
          [name, content],
        );
        await page.dispatchEvent('#stage', 'drop', { dataTransfer });
      };
      await drop('clayform.json', JSON.stringify({ app: 'clayform', version: 1, name: 'cup', state: {} }));
      await message(page, 'bad', 'not a Cast Builder settings file', 5000);
      check((await page.locator('#tabMaster').getAttribute('aria-selected')) === 'true', 'a foreign file changed the mode');
      await drop('bowl.cast-builder.json', text);
      await page.locator('#mold_screws:checked').waitFor({ timeout: 5000 });
      check((await page.locator('#messages .message.bad').count()) === 0, 'the refusal stayed after a good file');

      await page.click('#newProject');
      const blank = (await save()).suggestedFilename();
      check(blank === 'cast-builder.json', `with no model the file is ${blank}`);
      await context.close();
    });

    await app.step('a hollow cup opened from a file is filled; export downloads every part', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('cup-hollow'));
      // the cup bellies out a little: halves and a plate for its wide bottom
      await parts(page, 3);
      await message(page, 'warn', 'was hollow', 1000);
      await mode(page, '#tabMaster', 1);
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      await page.click('#exportBtn');
      await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
      await page.waitForTimeout(500);
      check(downloads.length === 1, `${downloads.length} downloads instead of 1`);
      check(downloads[0].suggestedFilename() === 'cup-hollow-master.stl', `file named ${downloads[0].suggestedFilename()}`);
      const size = readFileSync(await downloads[0].path()).length;
      check(size > 84 + 50 * 1000, `the STL is only ${size} bytes`);
      await context.close();
    });

    await app.step('a bowl as a slump mold with screw clamps: the screws and stops come in the same STL, laid out as asked', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('bowl'));
      await mode(page, '#tabSlump', 2);
      check(!(await page.locator('#mold_printScrews').isVisible()), 'the print box is shown with the clamps off');
      check(!(await page.locator('#mold_threadFit').isVisible()), 'the thread fit is shown with the clamps off');
      await page.check('#mold_screws');
      check(await page.locator('#mold_printScrews').isVisible(), 'no print box with the clamps on');
      check((await page.locator('#mold_threadFit').inputValue()) === '0.5', 'the thread fit is not 0.5 mm at first');
      await page.fill('#mold_threadFit', '0.6');
      await page.check('#mold_printScrews');
      await page.check('#mold_printStops');
      const note = (await page.locator('#mold_printScrews_note').textContent()) ?? '';
      check(note.startsWith('M10 × 2') && note.includes('38 mm'), `the screw's note: ${note}`);
      const listed = await parts(page, 4);
      check(listed[2].startsWith('Screws M10 × 2, 38 mm') && listed[3].startsWith('Stops Ø18'), `slump: ${listed.join(' | ')}`);
      // the layout is the main thread's: a row is wider than deep, at once, with no new build
      const footprint = async () =>
        (await page.locator('#bedNote').textContent())
          .match(/(\d+) × (\d+)/)
          .slice(1)
          .map(Number);
      await page.selectOption('#bed_place', 'row');
      const [w, d] = await footprint();
      check(w > d * 2, `a row of four is ${w} × ${d}`);
      await page.selectOption('#bed_place', 'column');
      const [cw, cd] = await footprint();
      check(cd > cw * 2, `a column of four is ${cw} × ${cd}`);
      check(!(await page.locator('#progressWrap').isVisible()), 'a new layout started a build');
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      await page.click('#exportBtn');
      await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
      await page.waitForTimeout(500);
      check(downloads.length === 1, `${downloads.length} downloads instead of 1`);
      check(downloads[0].suggestedFilename() === 'bowl-slump.stl', `file named ${downloads[0].suggestedFilename()}`);
      const pieces = stlBodies(readFileSync(await downloads[0].path()));
      check(pieces === 8, `${pieces} pieces in the STL instead of mold, punch, 3 screws and 3 stops`);
      await context.close();
    });

    await app.step('a slump mold for steel bolts: plain holes, the bolt to buy named, the stops printed alone', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('cup'));
      await mode(page, '#tabSlump', 2);
      await page.check('#mold_screws');
      check(!(await page.locator('#mold_threadedLugs_note').isVisible()), 'the steel is named with the thread on');
      await page.uncheck('#mold_threadedLugs');
      const bolt = (await page.locator('#mold_threadedLugs_note').textContent()) ?? '';
      check(bolt.includes('M10 × 55'), `the bolt's note: ${bolt}`);
      check(!(await page.locator('#mold_printScrews').isVisible()), 'printed screws are offered without the thread');
      check(!(await page.locator('#mold_threadFit').isVisible()), 'the thread fit is shown without the thread');
      await page.check('#mold_printStops');
      const listed = await parts(page, 3);
      check(listed[2].startsWith('Stops'), `slump: ${listed.join(' | ')}`);
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      await page.click('#exportBtn');
      await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
      await page.waitForTimeout(500);
      const pieces = stlBodies(readFileSync(await downloads[0].path()));
      check(pieces === 5, `${pieces} pieces in the STL instead of mold, punch and 3 stops`);
      await context.close();
    });

    await app.step('pour boxes in one file: one STL with every part, the layout offered only then', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('cup-hollow'));
      await parts(page, 3);
      check(!(await page.locator('#bed_place').isVisible()), 'a layout is offered for pour boxes a file each');
      await page.check('#bed_oneFile');
      check(await page.locator('#bed_place').isVisible(), 'no layout for pour boxes in one file');
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      await page.click('#exportBtn');
      await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
      await page.waitForTimeout(500);
      check(downloads.length === 1, `${downloads.length} downloads instead of 1`);
      check(downloads[0].suggestedFilename() === 'cup-hollow-bath.stl', `file named ${downloads[0].suggestedFilename()}`);
      const pieces = stlBodies(readFileSync(await downloads[0].path()));
      check(pieces === 3, `${pieces} pieces in the STL instead of three pour boxes`);
      await context.close();
    });

    await app.step('a keychain as a tile mold: one part, nothing catches, one STL; face down it is refused', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('keychain'));
      await page.click('#tabSlump');
      await page.selectOption('#mold_press', 'tile');
      const listed = await parts(page, 1);
      check(listed[0].startsWith('Tile mold'), `tile: ${listed.join(' | ')}`);
      check((await page.locator('#schemeNote').textContent()).includes('tile mold: 0.0 mm'), 'no undercut named');
      check(!(await page.locator('#bedCard').isVisible()) && !(await page.locator('#mouthCard').isVisible()), 'cards of other modes shown');
      check(
        !(await page.locator('#mold_slab').isVisible()) && !(await page.locator('#splitCard').isVisible()),
        'slump or split controls shown',
      );
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      await page.click('#exportBtn');
      await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
      await page.waitForTimeout(500);
      check(downloads.length === 1, `${downloads.length} downloads instead of 1`);
      check(downloads[0].suggestedFilename() === 'keychain-tile.stl', `file named ${downloads[0].suggestedFilename()}`);
      check(stlBodies(readFileSync(await downloads[0].path())) === 1, 'the tile mold is not one piece');
      await page.click('#turnFlip');
      await message(page, 'bad', 'not flat');
      check(await page.locator('#exportBtn').isDisabled(), 'export is enabled for a tile face down');
      await context.close();
    });

    await app.step('the keychain’s tile mold cut in two: a base and a frame with a skirt, a file each or one', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('keychain'));
      await page.click('#tabSlump');
      await page.selectOption('#mold_press', 'tile');
      await parts(page, 1);
      check(!(await page.locator('#mold_tileCut').isChecked()) && !(await page.locator('#mold_tileCutPct').isVisible()), 'cut by default');
      await page.check('#mold_tileCut');
      const listed = await parts(page, 2);
      check(listed[0].startsWith('Tile mold: base') && listed[1].startsWith('Tile mold: frame'), `cut: ${listed.join(' | ')}`);
      check((await page.locator('#mold_tileCutPct').inputValue()) === '50', 'the cut is not at the middle');
      check((await page.locator('#mold_tileFit').inputValue()) === '0.1', 'the skirt does not fit by 0.1 mm');
      check(await page.locator('#mold_tileKey').isChecked(), 'no key by default');
      check((await page.locator('#bedCard').isVisible()) && !(await page.locator('#bed_place').isVisible()), 'no file choice');
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      const exported = async (count) => {
        await page.click('#exportBtn');
        await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
        for (let i = 0; i < 40 && downloads.length < count; i++) await page.waitForTimeout(100);
        await page.waitForTimeout(500);
      };
      await exported(2);
      const names = downloads.map((download) => download.suggestedFilename());
      check(names.join() === 'keychain-tile-base.stl,keychain-tile-frame.stl', `files: ${names.join()}`);
      for (const download of downloads)
        check(stlBodies(readFileSync(await download.path())) === 1, `${download.suggestedFilename()} is not one piece`);
      await page.check('#bed_oneFile');
      downloads.length = 0;
      await exported(1);
      check(downloads.length === 1 && downloads[0].suggestedFilename() === 'keychain-tile.stl', `one file: ${downloads.length}`);
      check(stlBodies(readFileSync(await downloads[0].path())) === 2, 'the one file is not the base and the frame');
      await context.close();
    });

    await app.step('a hollow cup in a mold of two halves: the plane, a file each or one, Find; the kind is remembered', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('cup-hollow'));
      await page.click('#tabSlump');
      await page.selectOption('#mold_press', 'split');
      const listed = await parts(page, 2);
      check(listed[0].startsWith('Half A') && listed[1].startsWith('Half B'), `split: ${listed.join(' | ')}`);
      check(
        (await page.locator('#split_axis').isVisible()) && (await page.locator('#split_pct').inputValue()) === '50',
        'no plane controls',
      );
      check((await page.locator('#schemeNote').textContent()).includes('half B: 0.0 mm'), 'no undercuts named');
      check(!(await page.locator('#bed_place').isVisible()), 'a layout is offered for halves a file each');
      const downloads = [];
      page.on('download', (download) => downloads.push(download));
      const exported = async (count) => {
        await page.click('#exportBtn');
        await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
        // the downloads go one by one, a quarter of a second apart
        for (let i = 0; i < 40 && downloads.length < count; i++) await page.waitForTimeout(100);
        await page.waitForTimeout(500);
      };
      await exported(2);
      const names = downloads.map((download) => download.suggestedFilename());
      check(names.join() === 'cup-hollow-split-A.stl,cup-hollow-split-B.stl', `files: ${names.join()}`);
      for (const download of downloads)
        check(stlBodies(readFileSync(await download.path())) === 1, `${download.suggestedFilename()} is not one piece`);
      await page.check('#bed_oneFile');
      downloads.length = 0;
      await exported(1);
      check(
        downloads.length === 1 && downloads[0].suggestedFilename() === 'cup-hollow-split.stl',
        `one file: ${downloads.map((d) => d.suggestedFilename()).join()}`,
      );
      check(stlBodies(readFileSync(await downloads[0].path())) === 2, 'the one file is not two halves');
      await page.click('#findBtn');
      await page.waitForFunction(() => document.querySelector('#findNote')?.textContent?.startsWith('Found'), null, { timeout: 120000 });
      // another tab and back: the press tab opens on the kind last picked
      await page.click('#tabMaster');
      await parts(page, 1);
      await page.click('#tabSlump');
      check((await page.locator('#mold_press').inputValue()) === 'split', 'the press kind was forgotten');
      await parts(page, 2);
      await context.close();
    });

    await app.step(
      'a hollow cup in a split mold with a bottom and a top: four parts, a file each or one; across Z no rows for them',
      async () => {
        const { page, context } = await app.open();
        await page.setInputFiles('#fileInput', fixture('cup-hollow'));
        await page.click('#tabSlump');
        await page.selectOption('#mold_press', 'split');
        await parts(page, 2);
        check(!(await page.locator('#split_bottomPct').isVisible()), 'the bottom’s plane is offered with no bottom');
        await page.check('#split_bottom');
        await parts(page, 3);
        check((await page.locator('#split_bottomPct').inputValue()) === '10', 'the bottom’s plane is not at 10 %');
        await page.check('#split_top');
        const listed = await parts(page, 4);
        check(listed[2].startsWith('Bottom') && listed[3].startsWith('Top'), `parts: ${listed.join(' | ')}`);
        const note = await page.locator('#schemeNote').textContent();
        check(note.includes('bottom: 0.0 mm') && note.includes('top: 0.0 mm'), `undercuts: ${note}`);
        check((await page.locator('#messages .message.bad').count()) === 0, 'a clean cup is refused');
        const downloads = [];
        page.on('download', (download) => downloads.push(download));
        const exported = async (count) => {
          await page.click('#exportBtn');
          await page.waitForFunction(() => !document.querySelector('#exportBtn')?.disabled, null, { timeout: 120000 });
          for (let i = 0; i < 40 && downloads.length < count; i++) await page.waitForTimeout(100);
          await page.waitForTimeout(500);
        };
        await exported(4);
        const names = downloads.map((download) => download.suggestedFilename());
        check(names.join() === ['A', 'B', 'bottom', 'top'].map((id) => `cup-hollow-split-${id}.stl`).join(), `files: ${names.join()}`);
        for (const download of downloads)
          check(stlBodies(readFileSync(await download.path())) === 1, `${download.suggestedFilename()} is not one piece`);
        await page.check('#bed_oneFile');
        downloads.length = 0;
        await exported(1);
        check(downloads.length === 1 && downloads[0].suggestedFilename() === 'cup-hollow-split.stl', 'not one file');
        check(stlBodies(readFileSync(await downloads[0].path())) === 4, 'the one file is not four parts');
        await page.selectOption('#split_axis', 'z');
        await parts(page, 2);
        check(
          !(await page.locator('#split_bottom').isVisible()) && !(await page.locator('#split_top').isVisible()),
          'rows for a bottom across Z',
        );
        await context.close();
      },
    );

    await app.step("Clayform's printable files: the teapot fills, the lid asks to be turned, two pieces are refused", async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('teapot-hollow'));
      await message(page, 'warn', 'was hollow');
      await page.setInputFiles('#fileInput', fixture('lid-printed'));
      await message(page, 'warn', 'open at the bottom');
      await page.click('#turnFlip');
      await message(page, 'warn', 'was hollow');
      await page.setInputFiles('#fileInput', fixture('teapot-lid-beside'));
      await message(page, 'bad', 'separate pieces');
      // nothing to show in the view: it says why
      check((await page.locator('#stageNote').textContent()).includes('separate pieces'), 'the empty view gives no reason');
      check(await page.locator('#exportBtn').isDisabled(), 'export is enabled for two pieces');
      await context.close();
    });

    await app.step('a model that is not a solid is refused with a reason', async () => {
      const { page, context } = await app.open();
      const stl = readFileSync(fixture('pot'));
      // drop the last triangle: the mesh is open
      const count = stl.readUInt32LE(80) - 1;
      const open = Buffer.concat([stl.subarray(0, 80), Buffer.from(new Uint32Array([count]).buffer), stl.subarray(84, 84 + count * 50)]);
      await page.setInputFiles('#fileInput', { name: 'open.stl', mimeType: 'model/stl', buffer: open });
      await message(page, 'bad', 'not a closed solid');
      check(await page.locator('#exportBtn').isDisabled(), 'export is enabled for a broken model');
      await context.close();
    });

    await app.step('turning the model changes its size, the mouth can be set by hand', async () => {
      const { page, context } = await app.open();
      await page.setInputFiles('#fileInput', fixture('vase'));
      await parts(page, 2);
      const before = await page.locator('#modelInfo').textContent();
      await page.click('#turnX');
      await page.click('#turnReset');
      await page.waitForFunction((text) => document.querySelector('#modelInfo')?.textContent === text, before);
      check((await page.locator('.value-btn[aria-pressed="true"]').textContent()) === '0°', 'spin 0 is not pressed');
      await page.click('#model_spin_v90');
      check((await page.locator('#model_spin').inputValue()) === '90', 'the 90° preset did not spin the model');
      check((await page.locator('.value-btn[aria-pressed="true"]').textContent()) === '90°', 'the 90° preset is not pressed');
      await page.click('#turnReset');
      await page.uncheck('#mouth_auto');
      check(await page.locator('#mouth_z').isVisible(), 'no mouth height slider');
      await page.selectOption('#mold_scheme', 'halves-bottom');
      await parts(page, 3);
      check((await page.locator('#schemeNote').textContent()).includes('by hand'), 'the scheme note does not say it was picked');
      await context.close();
    });

    await app.step('undo and redo: opening a model, a −/+ click, a tab, a turn are a step each; Ctrl+Z on any layout', async () => {
      const { page, context } = await app.open();
      await page.click('#exampleBtn');
      await parts(page, 2);
      // opening a model is a step too: the first undo would empty the stage
      check(!(await page.locator('#undo').isDisabled()), 'opening a model is no step');
      const plaster = await page.locator('#mold_plaster').inputValue();
      await page.click('#mold_plaster_inc');
      check((await page.locator('#mold_plaster').inputValue()) === String(Number(plaster) + 1), '+ did not step the plaster');
      await mode(page, '#tabMaster', 1);
      const upright = await page.locator('#modelInfo').textContent();
      await page.click('#turnX');
      await page.waitForFunction((text) => document.querySelector('#modelInfo')?.textContent !== text, upright);
      // a Russian layout: the key is я, its place KeyZ; right after a click the focus is on the turn button
      await page.evaluate(() =>
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'я', code: 'KeyZ', ctrlKey: true, bubbles: true, cancelable: true })),
      );
      await page.waitForFunction((text) => document.querySelector('#modelInfo')?.textContent === text, upright);
      // the language is no step: undo goes past it to the tab
      await page.locator('.lang-field select').selectOption('ru');
      await page.click('#undo');
      check((await page.locator('#tabBath').getAttribute('aria-selected')) === 'true', 'undo did not bring the tab back');
      check((await page.locator('html').getAttribute('lang')) === 'ru', 'undo changed the language');
      await page.click('#undo');
      check((await page.locator('#mold_plaster').inputValue()) === plaster, 'undo did not bring the plaster back');
      await page.click('#undo');
      check(await page.locator('#empty').isVisible(), 'undo did not take the opened model away');
      check(await page.locator('#undo').isDisabled(), 'undo is enabled with nothing left to undo');
      await page.click('#redo');
      await page.locator('#thumbBox').waitFor();
      await page.keyboard.press('Control+Shift+KeyZ');
      check((await page.locator('#mold_plaster').inputValue()) === String(Number(plaster) + 1), 'redo did not step the plaster again');
      await page.click('#redo');
      check((await page.locator('#tabMaster').getAttribute('aria-selected')) === 'true', 'redo did not bring the master back');
      // a slider moved is one step
      await page.click('#tabBath');
      await page.locator('#mold_plaster').fill('40');
      await page.click('#undo');
      check((await page.locator('#mold_plaster').inputValue()) === String(Number(plaster) + 1), 'undo did not bring the slider back');
      check((await page.locator('#tabBath').getAttribute('aria-selected')) === 'true', 'a slider was more than one step');
      // a new model is one step from the default setup: undo brings the old one back with its own
      await page.click('#turnX');
      const turned = await page.locator('#modelInfo').textContent();
      await page.setInputFiles('#fileInput', fixture('cup'));
      await page.waitForFunction(() => document.querySelector('#modelInfo')?.textContent?.startsWith('cup'));
      check((await page.locator('#model_spin').inputValue()) === '0', 'a new model kept the old one’s setup');
      await page.click('#undo');
      check((await page.locator('#modelInfo').textContent()) === turned, 'undo did not bring the turned teapot back');
      await parts(page, 2);
      await page.click('#redo');
      check((await page.locator('#modelInfo').textContent()).startsWith('cup'), 'redo did not bring the cup back');
      await context.close();
    });

    await app.step('📄 New: no model, the setup at its defaults, the settings kept; one step; a reload opens no model', async () => {
      const { page, context } = await app.open();
      await page.click('#exampleBtn');
      await mode(page, '#tabMaster', 1);
      await page.click('#model_spin_v90');
      const spun = await page.locator('#modelInfo').textContent();
      await page.click('#newProject');
      check(await page.locator('#empty').isVisible(), 'New left the model in the view');
      check(!(await page.locator('#thumbBox').isVisible()), 'New left the thumbnail');
      check((await page.locator('#partList li').count()) === 0, 'New left the parts');
      check(await page.locator('#exportBtn').isDisabled(), 'export is enabled after New');
      check(await page.locator('#newProject').isDisabled(), 'New is enabled with nothing to clear');
      check((await page.locator('#tabMaster').getAttribute('aria-selected')) === 'true', 'New changed the mode');
      await page.reload();
      check(await page.locator('#empty').isVisible(), 'a reload after New opened the model kept before');
      check((await page.locator('#tabMaster').getAttribute('aria-selected')) === 'true', 'the mode was lost after New');
      // undo is the session's: after a reload there is none; before it, the model comes back
      await page.click('#exampleBtn');
      await parts(page, 1);
      await page.click('#model_spin_v90');
      await page.click('#newProject');
      await page.click('#undo');
      check((await page.locator('#modelInfo').textContent()) === spun, 'undo did not bring the spun model back');
      check((await page.locator('#model_spin').inputValue()) === '90', 'undo did not bring the spin back');
      check(!(await page.locator('#empty').isVisible()), 'the invitation stayed over the model brought back');
      await parts(page, 1);
      // brought back, the model is kept again
      await page.reload();
      await page.locator('#thumbBox').waitFor();
      check((await page.locator('#modelInfo').textContent()) === spun, 'the model brought back by undo was not kept');
      await context.close();
    });

    await app.step('the browser language is detected, the choice survives a reload', async () => {
      const { page, context } = await app.open({ locale: 'ru-RU' });
      check((await page.locator('html').getAttribute('lang')) === 'ru', 'ru-RU browser did not get Russian');
      check((await page.locator('h1').textContent()) === 'Принесите готовое изделие', 'the heading is not Russian');
      await page.click('#exampleBtn');
      const boxes = await parts(page, 2);
      check(boxes[0].startsWith('Ванночка: половина A'), `parts are not Russian: ${boxes.join(' | ')}`);
      await page.selectOption('.lang-field select', 'en');
      check((await page.locator('#partList li').first().textContent()).startsWith('Pour box'), 'parts did not switch to English');
      await page.reload();
      check((await page.locator('html').getAttribute('lang')) === 'en', 'the switcher choice was lost on reload');
      await context.close();
    });

    for (const [name, viewport] of Object.entries(VIEWPORTS)) {
      for (const locale of ['en-US', 'ru-RU']) {
        await app.step(`no horizontal scroll on ${name} (${viewport.width}px, ${locale})`, async () => {
          const { page, context } = await app.open({ viewport, locale });
          await page.click('#exampleBtn');
          await parts(page, 2);
          const width = await page.evaluate(() => document.documentElement.scrollWidth);
          check(width <= viewport.width, `page is ${width}px wide`);
          if (shots) await page.screenshot({ path: `shots/${name}-${locale}.png` });
          if (name === 'phone') {
            // the panel is a sheet: a tap on the view hides it, "Settings" brings it back
            check(!(await page.locator('#panelBtn').isVisible()), 'Settings shown over the open sheet');
            await page.locator('#view').click({ position: { x: 40, y: 40 } });
            await page.locator('#panelBtn').waitFor();
            await page.waitForFunction(() => document.querySelector('#panel')?.getBoundingClientRect().top >= innerHeight - 1);
            if (shots) await page.screenshot({ path: `shots/${name}-${locale}-closed.png` });
            await page.click('#panelBtn');
            check(await page.locator('#exportBtn').isVisible(), 'the sheet did not open again');
            // 📄 New closes the sheet: the invitation is what to see
            await page.click('#newProject');
            await page.waitForFunction(() => document.querySelector('#panel')?.getBoundingClientRect().top >= innerHeight - 1);
            check(await page.locator('#exampleBtn').isVisible(), 'the sheet covers the invitation after New');
          } else {
            check(!(await page.locator('#panelBtn').isVisible()), 'Settings shown beside the panel');
          }
          await context.close();
        });
      }
    }

    if (preview) {
      await app.step('works offline after the first visit, the worker and its WASM too', async () => {
        // the first visit warms the cache; the worker chunk and its WASM are in the precache list
        const { page, context } = await offline(app, {
          ready: async (loaded) =>
            check((await loaded.locator('h1').textContent()) === 'Bring a ready piece', 'the app did not load offline'),
        });
        await page.click('#exampleBtn');
        await parts(page, 2);
        await context.close();
      });

      await app.step('a new deploy reaches an open page; its reload mid-edit loses nothing', async () => {
        const { page, context } = await app.open();
        await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
        await page.setInputFiles('#fileInput', fixture('bowl'));
        await mode(page, '#tabSlump', 2);
        await page.click('#model_spin_v90');
        const turned = await page.locator('#modelInfo').textContent();
        await page.evaluate(() => (window.oldPage = true));
        // a changed sw.js is what a deploy looks like to the browser
        const worker = resolve(import.meta.dirname, '../dist/sw.js');
        const original = readFileSync(worker, 'utf8');
        appendFileSync(worker, `\n// deploy ${Date.now()}\n`);
        try {
          const reloaded = page.waitForEvent('load', { timeout: 10_000 }).catch(() => null);
          // what a phone does when the user returns to a suspended page
          await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
          check((await reloaded) !== null, 'the open page never switched to the new version');
          check((await page.evaluate(() => window.oldPage)) === undefined, 'the page was not reloaded');
        } finally {
          writeFileSync(worker, original);
        }
        await page.locator('#thumbBox').waitFor();
        check((await page.locator('#modelInfo').textContent()) === turned, 'the model was lost in the reload');
        check((await page.locator('#model_spin').inputValue()) === '90', 'the spin was lost in the reload');
        check((await page.locator('#tabSlump').getAttribute('aria-selected')) === 'true', 'the mode was lost in the reload');
        await parts(page, 2);
        await context.close();
      });
    }
  },
  `smoke passed (${preview ? 'preview' : 'dev'})`,
);
