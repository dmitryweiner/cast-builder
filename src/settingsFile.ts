// The settings as a file: a recipe kept next to the STL, mailed, opened on
// another machine or after a browser that keeps nothing. Only the settings —
// the mode, the mold's parameters, the bed — never the setup of a model
// (its turn, its mouth, its plane), the language or the model itself: one
// file serves any model. The wrapper and its reading are maker-kit's
// core/projectFile; the file comes from outside, so it passes the same
// sanitizer as the panel and localStorage, and a file that is not ours is
// refused with its reason, never read as defaults over the work.
//
// Pure: no DOM.

import type { DecodedProjectFile } from 'maker-kit/core/projectFile';
import { decodeProjectFile, encodeProjectFile } from 'maker-kit/core/projectFile';
import type { Settings } from './state';
import { sanitizeSettings } from './state';

/** The literal app id: a file stays ours whatever the package is called. */
const APP = 'cast-builder';
/** The file's own version, apart from the localStorage record's. */
const VERSION = 1;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** `name` — the model's the settings were saved with, for the reader's eyes; never checked. */
export function encodeSettingsFile(name: string, settings: Settings, savedAt?: Date): string {
  // the settings under a name of their own: room beside them without a new version
  return encodeProjectFile({ app: APP, version: VERSION, name, state: { settings }, ...(savedAt ? { savedAt } : {}) });
}

/**
 * What a hand-edited file leaves out is the default, not the value in hand:
 * the same file always opens the same settings. A file with no settings is
 * broken.
 */
export function decodeSettingsFile(text: string): DecodedProjectFile<Settings> {
  const decoded = decodeProjectFile(text, {
    app: APP,
    version: VERSION,
    sanitize: (state) => (isRecord(state) && isRecord(state.settings) ? sanitizeSettings(state.settings) : null),
  });
  if (!decoded.ok) return decoded;
  return decoded.state ? { ok: true, name: decoded.name, state: decoded.state } : { ok: false, reason: 'broken' };
}

/** `vase.cast-builder.json`, named as the model's STL downloads are; `cast-builder.json` with no model. */
export function settingsFileName(modelName: string | null): string {
  return modelName ? `${modelName}.${APP}.json` : `${APP}.json`;
}

/** A file dropped on the view: the settings, or a model. */
export function isSettingsFileName(name: string): boolean {
  return /\.json$/i.test(name);
}
