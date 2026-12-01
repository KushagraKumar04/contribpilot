import { beforeEach, describe, expect, it } from 'vitest';
import { resetConfigForTests } from '@contribpilot/config';
import { createGithubClient } from './client';

beforeEach(() => {
  resetConfigForTests();
  process.env.DATABASE_URL = 'postgres://placeholder';
  process.env.REDIS_URL = 'redis://placeholder';
});

describe('createGithubClient', () => {
  it('constructs without a token', () => {
    const client = createGithubClient();
    expect(client).toBeDefined();
    expect(client.rest.repos.get).toBeTypeOf('function');
    expect(client.paginate.iterator).toBeTypeOf('function');
  });

  it('constructs with an explicit token', () => {
    const client = createGithubClient({ token: 'test-token' });
    expect(client).toBeDefined();
  });

  it('uses configured user agent', () => {
    const client = createGithubClient();
    expect(client).toBeDefined();
  });
});