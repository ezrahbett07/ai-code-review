import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as core from '@actions/core';

vi.mock('@actions/core', () => ({
  getInput: vi.fn(),
  getBooleanInput: vi.fn(),
}));

import { loadConfig } from '../src/config';

describe('loadConfig', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('loads defaults when optional inputs not provided', () => {
    vi.mocked(core.getInput).mockImplementation((name) => {
      const defaults: Record<string, string> = {
        'api-key': 'test-key',
        'model': '',
        'api-base-url': '',
        'max-tokens': '',
        'temperature': '',
        'review-tone': '',
        'focus-areas': '',
        'ignore-patterns': '',
        'max-files-per-review': '',
        'max-diff-lines': '',
      };
      return defaults[name] || '';
    });
    vi.mocked(core.getBooleanInput).mockReturnValue(true);

    const config = loadConfig();

    expect(config.model).toBe('gpt-4-turbo');
    expect(config.maxTokens).toBe(4000);
    expect(config.temperature).toBe(0.1);
    expect(config.reviewTone).toBe('balanced');
    expect(config.focusAreas).toEqual([]);
    expect(config.ignorePatterns).toEqual([]);
    expect(config.maxFilesPerReview).toBe(20);
    expect(config.maxDiffLines).toBe(3000);
    expect(config.postInlineComments).toBe(true);
    expect(config.postSummaryComment).toBe(true);
    expect(config.requireApproval).toBe(true);
  });

  it('parses custom values correctly', () => {
    vi.mocked(core.getInput).mockImplementation((name) => {
      const values: Record<string, string> = {
        'api-key': 'custom-key',
        'model': 'claude-3-sonnet',
        'api-base-url': 'https://proxy.example.com',
        'max-tokens': '2000',
        'temperature': '0.5',
        'review-tone': 'strict',
        'focus-areas': 'security, performance, testing',
        'ignore-patterns': '*.md, *.json',
        'max-files-per-review': '10',
        'max-diff-lines': '1000',
      };
      return values[name] || '';
    });
    vi.mocked(core.getBooleanInput).mockImplementation((name) => {
      return name === 'post-inline-comments' ? false : true;
    });

    const config = loadConfig();

    expect(config.model).toBe('claude-3-sonnet');
    expect(config.apiBaseUrl).toBe('https://proxy.example.com');
    expect(config.maxTokens).toBe(2000);
    expect(config.temperature).toBe(0.5);
    expect(config.reviewTone).toBe('strict');
    expect(config.focusAreas).toEqual(['security', 'performance', 'testing']);
    expect(config.ignorePatterns).toEqual(['*.md', '*.json']);
    expect(config.maxFilesPerReview).toBe(10);
    expect(config.maxDiffLines).toBe(1000);
    expect(config.postInlineComments).toBe(false);
  });

  it('falls back to default model for invalid model', () => {
    vi.mocked(core.getInput).mockImplementation((name) => {
      if (name === 'api-key') return 'key';
      if (name === 'model') return 'invalid-model';
      return '';
    });
    vi.mocked(core.getBooleanInput).mockReturnValue(true);

    const config = loadConfig();
    expect(config.model).toBe('gpt-4-turbo');
  });
});