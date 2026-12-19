import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildPrompt, truncateDiff } from '../src/llm';
import { ReviewConfig } from '../src/config';
import { PRContext, FileChange } from '../src/github';

const mockConfig: ReviewConfig = {
  model: 'gpt-4-turbo',
  apiKey: 'test-key',
  maxTokens: 4000,
  temperature: 0.1,
  reviewTone: 'balanced',
  focusAreas: ['security', 'performance'],
  ignorePatterns: [],
  maxFilesPerReview: 20,
  maxDiffLines: 100,
  postInlineComments: true,
  postSummaryComment: true,
  requireApproval: false,
};

const mockContext: PRContext = {
  number: 42,
  title: 'Add user authentication',
  body: 'Implements JWT-based auth',
  base: { ref: 'main', sha: 'abc123' },
  head: { ref: 'feature/auth', sha: 'def456' },
  files: [
    {
      filename: 'src/auth.ts',
      status: 'added',
      additions: 50,
      deletions: 0,
      patch: `@@ -0,0 +1,50 @@\n+export function login() {}\n+export function logout() {}`,
    },
    {
      filename: 'src/types.ts',
      status: 'modified',
      additions: 5,
      deletions: 2,
      patch: `@@ -10,7 +10,10 @@\n type User = {\n-  name: string\n+  name: string\n+  email: string\n }`,
    },
  ],
  repo: { owner: 'testorg', name: 'testrepo' },
};

describe('truncateDiff', () => {
  it('returns original if under limit', () => {
    const diff = 'line1\nline2\nline3';
    expect(truncateDiff(diff, 10)).toBe(diff);
  });

  it('truncates and adds notice when over limit', () => {
    const lines = Array(150).fill('line').join('\n');
    const result = truncateDiff(lines, 100);
    expect(result.split('\n').length).toBe(101);
    expect(result).toContain('(truncated, 50 more lines)');
  });
});

describe('buildPrompt', () => {
  it('includes all required sections', () => {
    const prompt = buildPrompt(mockConfig, mockContext);
    
    expect(prompt).toContain('REPOSITORY: testorg/testrepo');
    expect(prompt).toContain('PR #42: Add user authentication');
    expect(prompt).toContain('Implements JWT-based auth');
    expect(prompt).toContain('src/auth.ts');
    expect(prompt).toContain('src/types.ts');
    expect(prompt).toContain('security');
    expect(prompt).toContain('performance');
    expect(prompt).toContain('REVIEW FORMAT (JSON only)');
    expect(prompt).toContain('overallScore');
    expect(prompt).toContain('requiresChanges');
  });

  it('uses strict tone when configured', () => {
    const strictConfig = { ...mockConfig, reviewTone: 'strict' as const };
    const prompt = buildPrompt(strictConfig, mockContext);
    expect(prompt).toContain('rigorous code review');
    expect(prompt).toContain('demanding');
  });

  it('uses encouraging tone when configured', () => {
    const encouragingConfig = { ...mockConfig, reviewTone: 'encouraging' as const };
    const prompt = buildPrompt(encouragingConfig, mockContext);
    expect(prompt).toContain('supportive');
    expect(prompt).toContain('learning and growth');
  });

  it('uses all files in context (filtering happens upstream)', () => {
    const configWithIgnore = { 
      ...mockConfig, 
      ignorePatterns: ['*.md', 'test/*'],
      maxDiffLines: 1000,
    };
    const contextWithIgnored = {
      ...mockContext,
      files: [
        ...mockContext.files,
        { filename: 'README.md', status: 'modified' as const, additions: 10, deletions: 5, patch: 'patch' },
        { filename: 'test/auth.test.ts', status: 'added' as const, additions: 30, deletions: 0, patch: 'patch' },
      ],
    };
    const prompt = buildPrompt(configWithIgnore, contextWithIgnored);
    // buildPrompt includes all files passed to it; filtering is done in getPRContext
    expect(prompt).toContain('README.md');
    expect(prompt).toContain('test/auth.test.ts');
    expect(prompt).toContain('src/auth.ts');
  });
});