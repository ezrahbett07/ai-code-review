import * as core from '@actions/core';
import { getOctokit } from '@actions/github';
import { loadConfig } from './config';
import { getPRContext, postReviewComment, createReview, Octokit } from './github';
import { reviewCode, ReviewResult } from './llm';

async function run(): Promise<void> {
  try {
    const token = core.getInput('github-token', { required: true });
    const octokit = getOctokit(token);
    const config = loadConfig();

    core.info('Fetching PR context...');
    const context = await getPRContext(octokit, config);
    core.info(`Reviewing PR #${context.number}: ${context.title}`);
    core.info(`Changed files: ${context.files.length}`);

    if (context.files.length === 0) {
      core.info('No relevant files to review');
      return;
    }

    core.info('Sending to LLM for review...');
    const result = await reviewCode(config, context);
    core.info(`Review complete. Score: ${result.overallScore}/100, Requires changes: ${result.requiresChanges}`);

    const event = config.requireApproval && result.requiresChanges ? 'REQUEST_CHANGES' : 'COMMENT';

    if (config.postInlineComments && result.inlineComments.length > 0) {
      core.info(`Posting ${result.inlineComments.length} inline comments...`);
      await createReview(octokit, context.repo.owner, context.repo.name, context.number, context.head.sha, result.summary, event, 
        result.inlineComments.map(c => ({ path: c.path, line: c.line, body: formatCommentBody(c) }))
      );
    } else if (config.postSummaryComment) {
      core.info('Posting summary comment...');
      await postReviewComment(octokit, context.repo.owner, context.repo.name, context.number, formatSummary(result), context.head.sha);
    }

    if (result.requiresChanges && config.requireApproval) {
      core.setFailed('Code review found issues requiring changes');
    }

    core.setOutput('score', result.overallScore.toString());
    core.setOutput('requires-changes', result.requiresChanges.toString());
    core.setOutput('summary', result.summary);
  } catch (error) {
    core.setFailed(error instanceof Error ? error.message : String(error));
  }
}

function formatCommentBody(comment: ReviewResult['inlineComments'][0]): string {
  const severityEmoji = { info: 'ℹ️', warning: '⚠️', error: '🚨' };
  const parts = [`${severityEmoji[comment.severity]} **${comment.severity.toUpperCase()}**: ${comment.body}`];
  if (comment.suggestion) {
    parts.push('\n**Suggestion:**');
    parts.push('```suggestion');
    parts.push(comment.suggestion);
    parts.push('```');
  }
  return parts.join('\n');
}

function formatSummary(result: ReviewResult): string {
  const scoreEmoji = result.overallScore >= 90 ? '🟢' : result.overallScore >= 70 ? '🟡' : '🔴';
  const lines = [
    `## ${scoreEmoji} AI Code Review`,
    '',
    `**Score:** ${result.overallScore}/100`,
    `**Status:** ${result.requiresChanges ? '⚠️ Changes requested' : '✅ Looks good'}`,
    '',
    result.summary,
    '',
    result.inlineComments.length > 0 ? `**Inline comments:** ${result.inlineComments.length}` : '',
    '',
    '---',
    '*Reviewed by AI Code Review Bot*',
  ];
  return lines.filter(Boolean).join('\n');
}

run();