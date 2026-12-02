import { parsePatch } from '@contribpilot/patch';
import { getConfig } from '@contribpilot/config';
import type { GuardrailResult } from './types';

export function checkSize(patch: string, override?: boolean): GuardrailResult {
  const config = getConfig();
  const parsed = parsePatch(patch);
  let changed = 0;
  for (const file of parsed.files) {
    for (const hunk of file.hunks) {
      for (const line of hunk.lines) {
        if (line.type === 'add' || line.type === 'remove') changed += 1;
      }
    }
  }

  if (changed > config.patch.blockLines && !override) {
    return {
      id: 'GR-6',
      status: 'fail',
      message: `${changed} changed lines exceeds the block limit of ${config.patch.blockLines}. Split the change or provide an explicit override.`,
      details: { changed, blockLines: config.patch.blockLines }
    };
  }

  if (changed > config.patch.warnLines) {
    return {
      id: 'GR-6',
      status: 'warn',
      message: `${changed} changed lines exceeds the warn limit of ${config.patch.warnLines}`,
      details: { changed, warnLines: config.patch.warnLines }
    };
  }

  return {
    id: 'GR-6',
    status: 'pass',
    message: `${changed} changed lines`
  };
}