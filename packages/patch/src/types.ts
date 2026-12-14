export type HunkLineType = 'add' | 'remove' | 'context' | 'meta';

export interface HunkLine {
  type: HunkLineType;
  content: string;
}

export interface Hunk {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  lines: HunkLine[];
}

export interface ParsedFilePatch {
  oldPath: string;
  newPath: string;
  hunks: Hunk[];
  isBinary: boolean;
  isNew: boolean;
  isDelete: boolean;
}

export interface ParsedPatch {
  files: ParsedFilePatch[];
}

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface PatchCheck {
  id: string;
  status: CheckStatus;
  message: string;
}

export interface PatchValidationReport {
  checks: PatchCheck[];
  passed: boolean;
  addedLines: number;
  removedLines: number;
  fileCount: number;
}

export interface BaseFileContents {
  [path: string]: string;
}