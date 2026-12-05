import { beforeEach, describe, expect, it } from 'vitest';
import { resetConfigForTests } from '@contribpilot/config';
import { generateGuide } from './generate';
import type { GuideContext } from './types';

beforeEach(() => {
  resetConfigForTests();
  process.env.DATABASE_URL = 'postgres://placeholder';
  process.env.REDIS_URL = 'redis://placeholder';
});

function baseContext(overrides: Partial<GuideContext> = {}): GuideContext {
  return {
    owner: 'vercel',
    name: 'next.js',
    defaultBranch: 'canary',
    repoFullName: 'vercel/next.js',
    userLogin: 'octocat',
    rules: {
      issueFirst: false,
      claRequired: false,
      dcoRequired: false,
      commitConvention: 'conventional',
      setupCommands: [],
      lintCommands: [],
      testCommands: [],
      requiredChecks: []
    },
    opportunity: {
      title: 'Docs: Update developing.md to recommend pnpm build',
      type: 'docs_gap',
      files: ['contributing/developing.md']
    },
    ...overrides
  };
}

describe('generateGuide', () => {
  it('produces between 13 and 15 steps without issue first', () => {
    const guide = generateGuide(baseContext());
    expect(guide.steps.length).toBeGreaterThanOrEqual(13);
    expect(guide.steps.length).toBeLessThanOrEqual(15);
  });

  it('adds the claim step when issue first is required', () => {
    const guide = generateGuide(
      baseContext({ rules: { ...baseContext().rules, issueFirst: true } })
    );
    const claim = guide.steps.find((step) => step.title.includes('Comment on the issue'));
    expect(claim).toBeDefined();
    expect(claim?.id).toBe(3);
  });

  it('uses docs prefix for a docs gap type', () => {
    const guide = generateGuide(baseContext());
    const push = guide.steps.find((step) => step.title.startsWith('Push the branch'));
    expect(push?.commands[0]?.command).toContain('docs/');
  });

  it('adds -s flag when dco is required', () => {
    const guide = generateGuide(
      baseContext({ rules: { ...baseContext().rules, dcoRequired: true } })
    );
    const commit = guide.steps.find((step) => step.title === 'Commit the change');
    expect(commit?.commands[1]?.command).toContain(' -s ');
  });

  it('includes the linked issue reference when present', () => {
    const guide = generateGuide(baseContext({ linkedIssueNumber: 42 }));
    const commit = guide.steps.find((step) => step.title === 'Commit the change');
    expect(commit?.commands[1]?.command).toContain('Fixes #42');
  });

  it('uses detected setup commands when provided', () => {
    const guide = generateGuide(
      baseContext({
        rules: {
          ...baseContext().rules,
          setupCommands: ['pnpm install --frozen-lockfile']
        }
      })
    );
    const setup = guide.steps.find((step) => step.title === 'Set up the project');
    expect(setup?.commands[0]?.command).toBe('pnpm install --frozen-lockfile');
  });

  it('falls back to pnpm install when no setup commands', () => {
    const guide = generateGuide(baseContext());
    const setup = guide.steps.find((step) => step.title === 'Set up the project');
    expect(setup?.commands[0]?.command).toBe('pnpm install');
  });

  it('renders a checklist that mentions sign-off when dco is on', () => {
    const guide = generateGuide(
      baseContext({ rules: { ...baseContext().rules, dcoRequired: true } })
    );
    expect(guide.checklistMarkdown).toContain('- [ ] Commit with -s to sign off.');
  });
});