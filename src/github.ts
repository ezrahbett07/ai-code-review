import { getOctokit, context as githubContext } from '@actions/github';
import { ReviewConfig } from './config';

export interface FileChange {
  filename: string;
  status: 'added' | 'modified' | 'removed' | 'renamed';
  additions: number;
  deletions: number;
  patch?: string;
  previousFilename?: string;
}

export interface PRContext {
  number: number;
  title: string;
  body: string;
  base: { ref: string; sha: string };
  head: { ref: string; sha: string };
  files: FileChange[];
  repo: { owner: string; name: string };
}

export type Octokit = ReturnType<typeof getOctokit>;

export async function getPRContext(
  octokit: Octokit,
  config: ReviewConfig
): Promise<PRContext> {
  const { owner, repo } = githubContext.repo;
  const pullRequest = githubContext.payload.pull_request;

  if (!pullRequest) {
    throw new Error('This action only runs on pull_request events');
  }

  const prNumber = pullRequest.number;

  const { data: files } = await octokit.rest.pulls.listFiles({
    owner,
    repo,
    pull_number: prNumber,
    per_page: 100,
  });

  const fileChanges: FileChange[] = files
    .filter(f => {
      if (config.ignorePatterns.length === 0) return true;
      return !config.ignorePatterns.some(pattern => 
        new RegExp(pattern).test(f.filename)
      );
    })
    .slice(0, config.maxFilesPerReview)
    .map(f => ({
      filename: f.filename,
      status: f.status as FileChange['status'],
      additions: f.additions,
      deletions: f.deletions,
      patch: f.patch,
      previousFilename: f.previous_filename,
    }));

  return {
    number: prNumber,
    title: pullRequest.title,
    body: pullRequest.body || '',
    base: { ref: pullRequest.base.ref, sha: pullRequest.base.sha },
    head: { ref: pullRequest.head.ref, sha: pullRequest.head.sha },
    files: fileChanges,
    repo: { owner, name: repo },
  };
}

export async function getFileContent(
  octokit: Octokit,
  owner: string,
  repo: string,
  path: string,
  ref: string
): Promise<string | null> {
  try {
    const { data } = await octokit.rest.repos.getContent({
      owner,
      repo,
      path,
      ref,
    });
    if ('content' in data && data.content) {
      return Buffer.from(data.content, 'base64').toString('utf-8');
    }
    return null;
  } catch {
    return null;
  }
}

export async function postReviewComment(
  octokit: Octokit,
  owner: string,
  repo: string,
  pullNumber: number,
  body: string,
  commitId: string,
  path?: string,
  line?: number,
  side?: 'LEFT' | 'RIGHT'
) {
  if (path && line) {
    await octokit.rest.pulls.createReviewComment({
      owner,
      repo,
      pull_number: pullNumber,
      body,
      commit_id: commitId,
      path,
      line,
      side: side || 'RIGHT',
    });
  } else {
    await octokit.rest.issues.createComment({
      owner,
      repo,
      issue_number: pullNumber,
      body,
    });
  }
}

export async function createReview(
  octokit: Octokit,
  owner: string,
  repo: string,
  pullNumber: number,
  commitId: string,
  body: string,
  event: 'COMMENT' | 'APPROVE' | 'REQUEST_CHANGES',
  comments: Array<{ path: string; line: number; body: string; side?: 'LEFT' | 'RIGHT' }>
) {
  await octokit.rest.pulls.createReview({
    owner,
    repo,
    pull_number: pullNumber,
    commit_id: commitId,
    body,
    event,
    comments: comments.map(c => ({
      path: c.path,
      line: c.line,
      body: c.body,
      side: c.side || 'RIGHT',
    })),
  });
}