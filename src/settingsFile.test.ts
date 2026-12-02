// The settings as a file: what goes in, what comes back, what is refused.
import { describe, expect, it } from 'vitest';
import { defaultSettings, sanitizeSettings } from './state';
import type { Settings } from './state';
import { decodeSettingsFile, encodeSettingsFile, isSettingsFileName, settingsFileName } from './settingsFile';

const tuned = (): Settings => {
  const settings = defaultSettings();
  return {
    ...settings,
    mode: 'split',
    press: 'split',
    mold: { ...settings.mold, shrinkPct: 9.5, bathWallMm: 4, allowedCatchMm: 2.5, screws: true },
    scheme: 'halves',
    resolution: 384,
    bed: { place: 'column', gapMm: 20, oneFile: true },
  };
};

const savedAt = new Date('2026-12-02T10:00:00.000Z');

describe('encodeSettingsFile', () => {
  it('writes the kit’s wrapper with the settings inside, indented', () => {
    const text = encodeSettingsFile('vase', tuned(), savedAt);
    expect(JSON.parse(text)).toEqual({
      app: 'cast-builder',
      version: 1,
      name: 'vase',
      savedAt: savedAt.toISOString(),
      state: { settings: tuned() },
    });
    expect(text).toContain('\n  "state"');
  });

  it('keeps the settings only: no language, no setup, no model', () => {
    const data: unknown = JSON.parse(encodeSettingsFile('vase', tuned(), savedAt));
    expect(data).toEqual(expect.objectContaining({ state: { settings: tuned() } }));
    // the language and the setup are not settings
    expect(Object.keys(tuned()).toSorted()).toEqual(['bed', 'mode', 'mold', 'press', 'resolution', 'scheme']);
  });
});

describe('decodeSettingsFile', () => {
  it('reads back what was saved', () => {
    expect(decodeSettingsFile(encodeSettingsFile('vase', tuned(), savedAt))).toEqual({ ok: true, name: 'vase', state: tuned() });
  });

  it('gives the defaults for what a hand-edited file leaves out, not the values in hand', () => {
    const text = JSON.stringify({ app: 'cast-builder', version: 1, state: { settings: { mode: 'tile', mold: { shrinkPct: 10 } } } });
    const decoded = decodeSettingsFile(text);
    const expected = defaultSettings();
    expect(decoded).toEqual({
      ok: true,
      name: '',
      state: { ...expected, mode: 'tile', press: 'tile', mold: { ...expected.mold, shrinkPct: 10 } },
    });
  });

  it('clamps what is out of range as the panel does', () => {
    const text = JSON.stringify({ app: 'cast-builder', version: 1, state: { settings: { mold: { shrinkPct: 99 }, resolution: 7 } } });
    const decoded = decodeSettingsFile(text);
    expect(decoded.ok && decoded.state).toEqual(sanitizeSettings({ mold: { shrinkPct: 99 }, resolution: 7 }));
    expect(decoded.ok && decoded.state.mold.shrinkPct).toBe(30);
  });

  it('opens a file of an older version of the file', () => {
    const text = JSON.stringify({ app: 'cast-builder', version: 0, state: { settings: { mode: 'master' } } });
    expect(decodeSettingsFile(text)).toMatchObject({ ok: true, state: { mode: 'master' } });
  });

  it('refuses what is not JSON or has no settings as broken', () => {
    for (const text of ['', '{', 'not json at all']) expect(decodeSettingsFile(text)).toEqual({ ok: false, reason: 'broken' });
    for (const state of [undefined, null, 5, [], {}, { settings: 'tile' }, { settings: [] }]) {
      const text = JSON.stringify({ app: 'cast-builder', version: 1, state });
      expect(decodeSettingsFile(text), JSON.stringify(state)).toEqual({ ok: false, reason: 'broken' });
    }
    expect(decodeSettingsFile(JSON.stringify({ app: 'cast-builder', state: { settings: {} } }))).toEqual({ ok: false, reason: 'broken' });
  });

  it('refuses a file of another app, or random JSON, as foreign', () => {
    for (const data of [
      { app: 'clayform', version: 1, state: { settings: {} } },
      { settings: {} },
      defaultSettings(),
      [1, 2],
      'text',
      42,
      null,
    ])
      expect(decodeSettingsFile(JSON.stringify(data)), JSON.stringify(data)).toEqual({ ok: false, reason: 'foreign' });
  });

  it('refuses a file of a newer version', () => {
    const text = JSON.stringify({ app: 'cast-builder', version: 2, state: { settings: {} } });
    expect(decodeSettingsFile(text)).toEqual({ ok: false, reason: 'newer' });
  });

  it('is idempotent: a file read and saved again reads the same', () => {
    const once = decodeSettingsFile(
      JSON.stringify({ app: 'cast-builder', version: 1, name: ' cup ', state: { settings: { mold: { keyMm: 25 } } } }),
    );
    if (!once.ok) throw new Error('not read');
    expect(once.name).toBe('cup');
    expect(decodeSettingsFile(encodeSettingsFile(once.name, once.state, savedAt))).toEqual(once);
  });
});

describe('settingsFileName', () => {
  it('is named after the model, or the app with none', () => {
    expect(settingsFileName('vase')).toBe('vase.cast-builder.json');
    expect(settingsFileName('cup-hollow')).toBe('cup-hollow.cast-builder.json');
    expect(settingsFileName(null)).toBe('cast-builder.json');
  });
});

describe('isSettingsFileName', () => {
  it('tells a settings file from a model dropped on the view', () => {
    expect(isSettingsFileName('vase.cast-builder.json')).toBe(true);
    expect(isSettingsFileName('SETTINGS.JSON')).toBe(true);
    expect(isSettingsFileName('vase.stl')).toBe(false);
    expect(isSettingsFileName('json.stl')).toBe(false);
  });
});
