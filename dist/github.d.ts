import { getOctokit } from '@actions/github';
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
    base: {
        ref: string;
        sha: string;
    };
    head: {
        ref: string;
        sha: string;
    };
    files: FileChange[];
    repo: {
        owner: string;
        name: string;
    };
}
export type Octokit = ReturnType<typeof getOctokit>;
export declare function getPRContext(octokit: Octokit, config: ReviewConfig): Promise<PRContext>;
export declare function getFileContent(octokit: Octokit, owner: string, repo: string, path: string, ref: string): Promise<string | null>;
export declare function postReviewComment(octokit: Octokit, owner: string, repo: string, pullNumber: number, body: string, commitId: string, path?: string, line?: number, side?: 'LEFT' | 'RIGHT'): Promise<void>;
export declare function createReview(octokit: Octokit, owner: string, repo: string, pullNumber: number, commitId: string, body: string, event: 'COMMENT' | 'APPROVE' | 'REQUEST_CHANGES', comments: Array<{
    path: string;
    line: number;
    body: string;
    side?: 'LEFT' | 'RIGHT';
}>): Promise<void>;
//# sourceMappingURL=github.d.ts.map