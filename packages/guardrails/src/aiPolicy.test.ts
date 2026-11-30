import { describe, expect, it } from 'vitest';
import { checkAiPolicy } from './aiPolicy';

describe('GR-4 checkAiPolicy', () => {
  it('passes when policy is allowed', () => {
    expect(checkAiPolicy('allowed', true).status).toBe('pass');
  });

  it('passes when policy is unknown', () => {
    expect(checkAiPolicy('unknown', true).status).toBe('pass');
  });

  it('warns when disclosure is required', () => {
    expect(checkAiPolicy('disclosure_required', true).status).toBe('warn');
  });

  it('fails when policy prohibits AI', () => {
    const result = checkAiPolicy('prohibited', true);
    expect(result.status).toBe('fail');
    expect(result.id).toBe('GR-4');
  });

  it('passes when user does not want AI', () => {
    expect(checkAiPolicy('prohibited', false).status).toBe('pass');
  });
});