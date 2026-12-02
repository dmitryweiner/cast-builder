// Messages from the core and the worker to the user: a code and parameters,
// not a sentence. Neither the core nor the worker knows the language (it may
// change in the middle of a job); the interface turns a code into text
// (`tm` in src/i18n). Every code must be a key of the dictionary, which `tm`
// checks at compile time. The shape is maker-kit's core/message.

import type { Message as KitMessage } from 'maker-kit/core/message';
import type { KitKey } from 'maker-kit/i18n/index';

export type MessageCode =
  // parting scheme of the mold (mold/analyze)
  | 'mold.whyHandle'
  | 'mold.whyWider'
  | 'mold.dropout'
  | 'mold.wideBase'
  | 'mold.narrowBase'
  | 'mold.manual'
  | 'mold.undercuts'
  | 'mold.noPlug'
  | 'press.undercut'
  | 'press.notRound'
  // press molds without a punch (release, tile, split)
  | 'tile.catch'
  | 'tile.back'
  | 'split.catch'
  | 'split.catchBottom'
  | 'split.catchTop'
  | 'split.topOverRim'
  // the loaded model (pieces, solidify, model)
  | 'model.pieces'
  | 'model.notSolid'
  | 'model.filled'
  | 'model.open'
  | 'model.openBottom'
  // a settings file that does not open (settingsFile.ts)
  | 'settingsFile.broken'
  | 'settingsFile.foreign'
  | 'settingsFile.newer'
  // the kit's: the mesh checks before the download (3d/validate gives Message<KitKey>)
  | KitKey
  // stages of worker jobs
  | 'progress.loading'
  | 'progress.model'
  | 'progress.checkMeshes'
  | 'progress.slump'
  | 'progress.punch'
  | 'progress.screws'
  | 'progress.analyze'
  | 'progress.master'
  | 'progress.block'
  | 'progress.part'
  | 'progress.release'
  | 'progress.tile'
  | 'progress.split'
  | 'progress.find';

export type Message = KitMessage<MessageCode>;
