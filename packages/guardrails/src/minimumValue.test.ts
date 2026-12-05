import { describe, expect, it } from 'vitest';
import { checkMinimumValue } from './minimumValue';

function wrap(body: string): string {
  return `diff --git a/x.txt b/x.txt
--- a/x.txt
+++ b/x.txt
@@ -1,1 +1,${body.split('\n').length} @@
${body}
`;
}

describe('GR-5 checkMinimumValue', () => {
  it('fails on an empty patch', () => {
    expect(checkMinimumValue('').status).toBe('fail');
  });

  it('fails on whitespace only additions', () => {
    const patch = wrap('+   \n+   ');
    expect(checkMinimumValue(patch).status).toBe('fail');
  });

  it('fails on punctuation only additions', () => {
    const patch = wrap('+---\n+***');
    expect(checkMinimumValue(patch).status).toBe('fail');
  });

  it('passes on real content', () => {
    const patch = wrap('+This is a meaningful change.');
    expect(checkMinimumValue(patch).status).toBe('pass');
  });

  it('warns when most lines are noise', () => {
    const patch = wrap('+   \n+   \n+   \n+   \n+meaningful');
    expect(checkMinimumValue(patch).status).toBe('warn');
  });
});