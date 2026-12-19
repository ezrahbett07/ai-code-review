import * as core from '@actions/core';

export interface ReviewConfig {
  model: 'gpt-4' | 'gpt-4-turbo' | 'claude-3-opus' | 'claude-3-sonnet';
  apiKey: string;
  apiBaseUrl?: string;
  maxTokens: number;
  temperature: number;
  reviewTone: 'strict' | 'balanced' | 'encouraging';
  focusAreas: string[];
  ignorePatterns: string[];
  maxFilesPerReview: number;
  maxDiffLines: number;
  postInlineComments: boolean;
  postSummaryComment: boolean;
  requireApproval: boolean;
}

export function loadConfig(): ReviewConfig {
  const modelInput = core.getInput('model', { required: false }) || 'gpt-4-turbo';
  const validModels = ['gpt-4', 'gpt-4-turbo', 'claude-3-opus', 'claude-3-sonnet'] as const;
  const model = validModels.includes(modelInput as any) ? modelInput : 'gpt-4-turbo';

  return {
    model: model as ReviewConfig['model'],
    apiKey: core.getInput('api-key', { required: true }),
    apiBaseUrl: core.getInput('api-base-url', { required: false }) || undefined,
    maxTokens: parseInt(core.getInput('max-tokens', { required: false }) || '4000', 10),
    temperature: parseFloat(core.getInput('temperature', { required: false }) || '0.1'),
    reviewTone: (core.getInput('review-tone', { required: false }) || 'balanced') as ReviewConfig['reviewTone'],
    focusAreas: core.getInput('focus-areas', { required: false })
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
    ignorePatterns: core.getInput('ignore-patterns', { required: false })
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
    maxFilesPerReview: parseInt(core.getInput('max-files-per-review', { required: false }) || '20', 10),
    maxDiffLines: parseInt(core.getInput('max-diff-lines', { required: false }) || '3000', 10),
    postInlineComments: core.getBooleanInput('post-inline-comments'),
    postSummaryComment: core.getBooleanInput('post-summary-comment'),
    requireApproval: core.getBooleanInput('require-approval'),
  };
}