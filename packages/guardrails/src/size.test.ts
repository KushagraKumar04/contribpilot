import { beforeEach, describe, expect, it } from 'vitest';
import { resetConfigForTests } from '@contribpilot/config';
import { checkSize } from './size';

beforeEach(() => {
  resetConfigForTests();
  process.env.DATABASE_URL = 'postgres://placeholder';
  process.env.REDIS_URL = 'redis://placeholder';
});

function patchWithLines(count: number): string {
  const lines = Array.from({ length: count }, (_, index) => `+line ${index}`).join('\n');
  return `diff --git a/x.txt b/x.txt
--- a/x.txt
+++ b/x.txt
@@ -1,1 +1,${count} @@
${lines}
`;
}

describe('GR-6 checkSize', () => {
  it('passes on small changes', () => {
    expect(checkSize(patchWithLines(10)).status).toBe('pass');
  });

  it('warns above the warn threshold', () => {
    expect(checkSize(patchWithLines(250)).status).toBe('warn');
  });

  it('fails above the block threshold without override', () => {
    expect(checkSize(patchWithLines(700)).status).toBe('fail');
  });

  it('warns above the block threshold with override', () => {
    expect(checkSize(patchWithLines(700), true).status).toBe('warn');
  });
});