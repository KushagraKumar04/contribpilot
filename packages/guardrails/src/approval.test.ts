import { describe, expect, it } from 'vitest';
import { assertApprovedForPush } from './approval';

describe('GR-1 assertApprovedForPush', () => {
  it('passes on approved status', () => {
    expect(assertApprovedForPush('approved').status).toBe('pass');
  });

  it('fails on ready', () => {
    expect(assertApprovedForPush('ready').status).toBe('fail');
  });

  it('fails on generating', () => {
    expect(assertApprovedForPush('generating').status).toBe('fail');
  });

  it('fails on failed', () => {
    expect(assertApprovedForPush('failed').status).toBe('fail');
  });
});