interface Pattern {
  id: string;
  regex: RegExp;
  message: string;
}

const PATTERNS: Pattern[] = [
  { id: 'aws-access-key', regex: /\bAKIA[0-9A-Z]{16}\b/, message: 'AWS access key' },
  {
    id: 'github-token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/,
    message: 'GitHub token'
  },
  {
    id: 'github-pat',
    regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    message: 'GitHub personal access token'
  },
  { id: 'slack-token', regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, message: 'Slack token' },
  {
    id: 'private-key',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/,
    message: 'private key block'
  },
  {
    id: 'google-api-key',
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/,
    message: 'Google API key'
  }
];

function shannonEntropy(value: string): number {
  if (value.length === 0) return 0;
  const frequencies = new Map<string, number>();
  for (const char of value) {
    frequencies.set(char, (frequencies.get(char) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of frequencies.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

function findHighEntropy(value: string): boolean {
  const candidates = value.match(/[A-Za-z0-9+/=_\-]{32,}/g);
  if (!candidates) return false;
  for (const candidate of candidates) {
    if (shannonEntropy(candidate) > 4.2) return true;
  }
  return false;
}

export interface SecretFinding {
  line: string;
  message: string;
}

export function scanAddedLines(lines: string[]): SecretFinding[] {
  const findings: SecretFinding[] = [];
  for (const line of lines) {
    for (const pattern of PATTERNS) {
      if (pattern.regex.test(line)) {
        findings.push({ line: maskLine(line), message: pattern.message });
        break;
      }
    }
    if (
      findings.length === 0 ||
      findings[findings.length - 1]?.line !== maskLine(line)
    ) {
      if (findHighEntropy(line) && /(?:=|:|=>)\s*['"]?[A-Za-z0-9+/=_\-]{32,}/.test(line)) {
        findings.push({
          line: maskLine(line),
          message: 'high entropy string assigned to a variable'
        });
      }
    }
  }
  return findings;
}

function maskLine(line: string): string {
  if (line.length <= 40) return '[redacted]';
  return `${line.slice(0, 12)}[redacted]${line.slice(-6)}`;
}