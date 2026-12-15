const FORBIDDEN_PATH_SEGMENTS = ['..'];
const LOCK_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'npm-shrinkwrap.json',
  'Cargo.lock',
  'Gemfile.lock',
  'poetry.lock',
  'composer.lock',
  'go.sum',
  'Pipfile.lock'
]);
const GENERATED_PREFIXES = ['dist/', 'build/', 'vendor/', '.next/', 'out/'];
const MINIFIED_SUFFIXES = ['.min.js', '.min.css', '.min.mjs'];

export interface PathCheckResult {
  ok: boolean;
  reason?: string;
}

export function checkPathSafe(path: string): PathCheckResult {
  if (!path || path.length === 0) {
    return { ok: false, reason: 'empty path' };
  }
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path)) {
    return { ok: false, reason: 'absolute path is not allowed' };
  }
  for (const segment of FORBIDDEN_PATH_SEGMENTS) {
    if (path.split('/').includes(segment)) {
      return { ok: false, reason: 'path traversal is not allowed' };
    }
  }
  return { ok: true };
}

export function checkFileAllowed(path: string): PathCheckResult {
  const safe = checkPathSafe(path);
  if (!safe.ok) return safe;

  const basename = path.split('/').pop() ?? path;
  if (LOCK_FILES.has(basename)) {
    return { ok: false, reason: 'lockfile changes are not allowed' };
  }
  for (const suffix of MINIFIED_SUFFIXES) {
    if (path.endsWith(suffix)) {
      return { ok: false, reason: 'minified files are not allowed' };
    }
  }
  for (const prefix of GENERATED_PREFIXES) {
    if (path.startsWith(prefix)) {
      return { ok: false, reason: 'generated output is not allowed' };
    }
  }
  return { ok: true };
}