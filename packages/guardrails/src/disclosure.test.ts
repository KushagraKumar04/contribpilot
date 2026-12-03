import { describe, expect, it } from 'vitest';
import { ensureDisclosure } from './disclosure';

const TEXT = 'AI-generated, review before submitting.';

describe('GR-8 ensureDisclosure', () => {
  it('does nothing when not required', () => {
    const { body, result } = ensureDisclosure('some body', TEXT, false);
    expect(body).toBe('some body');
    expect(result.status).toBe('pass');
  });

  it('detects the disclosure line case-insensitively', () => {
    const { body, result } = ensureDisclosure(`intro\n${TEXT.toLowerCase()}`, TEXT, true);
    expect(body).toBe(`intro\n${TEXT.toLowerCase()}`);
    expect(result.status).toBe('pass');
  });

  it('appends the disclosure when missing', () => {
    const { body, result } = ensureDisclosure('intro', TEXT, true);
    expect(body.endsWith(TEXT)).toBe(true);
    expect(result.status).toBe('warn');
  });

  it('handles an empty body', () => {
    const { body } = ensureDisclosure('', TEXT, true);
    expect(body).toBe(TEXT);
  });
});