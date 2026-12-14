import { describe, expect, it } from 'vitest';
import { scanAddedLines } from './secrets';

describe('scanAddedLines', () => {
  it('passes clean lines', () => {
    expect(scanAddedLines(['const x = 1;', 'normal code'])).toEqual([]);
  });

  it('detects AWS access key', () => {
    const findings = scanAddedLines(['const k = "AKIAIOSFODNN7EXAMPLE";']);
    expect(findings.some((finding) => finding.message === 'AWS access key')).toBe(true);
  });

  it('detects GitHub token', () => {
    const findings = scanAddedLines(['token = "ghp_1234567890abcdefghijklmnop"']);
    expect(findings.some((finding) => finding.message === 'GitHub token')).toBe(true);
  });

  it('detects GitHub personal access token', () => {
    const findings = scanAddedLines([
      'token = "github_pat_11ABCDEFG0abcdefghijklmnopqrstuvwxyz1234567890"'
    ]);
    expect(findings.some((finding) => finding.message === 'GitHub personal access token')).toBe(
      true
    );
  });

  it('detects private key block', () => {
    const findings = scanAddedLines(['-----BEGIN RSA PRIVATE KEY-----']);
    expect(findings.some((finding) => finding.message === 'private key block')).toBe(true);
  });

  it('redacts the matched line', () => {
    const findings = scanAddedLines(['const k = "AKIAIOSFODNN7EXAMPLE";']);
    expect(findings[0]?.line).toContain('[redacted]');
    expect(findings[0]?.line).not.toContain('AKIAIOSFODNN7EXAMPLE');
  });
});