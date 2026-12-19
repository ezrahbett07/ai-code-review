"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPRContext = getPRContext;
exports.getFileContent = getFileContent;
exports.postReviewComment = postReviewComment;
exports.createReview = createReview;
const github_1 = require("@actions/github");
async function getPRContext(octokit, config) {
    const { owner, repo } = github_1.context.repo;
    const pullRequest = github_1.context.payload.pull_request;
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
    const fileChanges = files
        .filter(f => {
        if (config.ignorePatterns.length === 0)
            return true;
        return !config.ignorePatterns.some(pattern => new RegExp(pattern).test(f.filename));
    })
        .slice(0, config.maxFilesPerReview)
        .map(f => ({
        filename: f.filename,
        status: f.status,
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
async function getFileContent(octokit, owner, repo, path, ref) {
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
    }
    catch {
        return null;
    }
}
async function postReviewComment(octokit, owner, repo, pullNumber, body, commitId, path, line, side) {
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
    }
    else {
        await octokit.rest.issues.createComment({
            owner,
            repo,
            issue_number: pullNumber,
            body,
        });
    }
}
async function createReview(octokit, owner, repo, pullNumber, commitId, body, event, comments) {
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
//# sourceMappingURL=github.js.map