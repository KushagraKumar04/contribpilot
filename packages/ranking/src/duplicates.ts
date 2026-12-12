import { getConfig } from '@contribpilot/config';
import type { Finding } from '@contribpilot/shared';
import type { Pull } from '@contribpilot/github';
import { jaccard, tokenOverlap, tokenize } from './text';

interface MatchCandidate {
  prNumber: number;
  url: string;
  score: number;
}

function normaliseFiles(files: string[]): Set<string> {
  return new Set(files.map((file) => file.toLowerCase()));
}

export function duplicateRisk(finding: Finding, pulls: Pull[]): MatchCandidate | null {
  if (pulls.length === 0) return null;

  const findingFiles = normaliseFiles(finding.files);
  const findingTokens = new Set(tokenize(finding.title));

  let best: MatchCandidate | null = null;

  for (const pull of pulls) {
    if (pull.state !== 'open') continue;

    const pullTokens = new Set(tokenize(pull.title));
    const titleScore = jaccard(findingTokens, pullTokens);
    const fileScore = findingFiles.size > 0 ? 0 : 0;

    const combined = Math.max(titleScore, fileScore);

    if (!best || combined > best.score) {
      best = { prNumber: pull.number, url: pull.htmlUrl, score: combined };
    }
  }

  return best;
}

export interface DuplicateDecision {
  risk: number;
  blockCreation: boolean;
  warn: boolean;
  match?: { prNumber: number; url: string };
}

export function evaluateDuplicates(finding: Finding, pulls: Pull[]): DuplicateDecision {
  const config = getConfig();
  const match = duplicateRisk(finding, pulls);
  if (!match) {
    return { risk: 0, blockCreation: false, warn: false };
  }

  return {
    risk: match.score,
    blockCreation: match.score >= config.duplicates.blockThreshold,
    warn: match.score >= config.duplicates.warnThreshold,
    match: { prNumber: match.prNumber, url: match.url }
  };
}

export function tokenOverlapRatio(a: string, b: string): number {
  return tokenOverlap(a, b);
}