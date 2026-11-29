import type { Readable } from 'node:stream';
import type { RepoMeta, RepoRef } from '@contribpilot/shared';

export interface TreeEntry {
  path: string;
  type: 'blob' | 'tree' | 'commit';
  sha: string;
  size?: number;
}

export interface Issue {
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  labels: string[];
  comments: number;
  assignees: string[];
  authorLogin: string | null;
  createdAt: string;
  updatedAt: string;
  htmlUrl: string;
}

export interface Pull {
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  draft: boolean;
  merged: boolean;
  authorLogin: string | null;
  baseRef: string;
  headRef: string;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
  htmlUrl: string;
}

export interface ListOptions {
  perPage?: number;
}

export interface GitProvider {
  getRepo(ref: RepoRef): Promise<RepoMeta>;
  getCommitSha(ref: RepoRef, branch: string): Promise<string>;
  getTree(ref: RepoRef, sha: string): Promise<TreeEntry[]>;
  downloadTarball(ref: RepoRef, sha: string): Promise<Readable>;
  getFile(ref: RepoRef, path: string, sha: string): Promise<string>;
  listIssues(ref: RepoRef, opts?: ListOptions): AsyncIterable<Issue>;
  listPulls(ref: RepoRef, opts?: ListOptions): AsyncIterable<Pull>;
}