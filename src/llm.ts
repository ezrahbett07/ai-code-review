import { ReviewConfig, loadConfig } from './config';
import { PRContext, FileChange } from './github';

export interface ReviewResult {
  summary: string;
  inlineComments: Array<{
    path: string;
    line: number;
    body: string;
    severity: 'info' | 'warning' | 'error';
    suggestion?: string;
  }>;
  overallScore: number;
  requiresChanges: boolean;
}

const SYSTEM_PROMPTS = {
  strict: `You are a senior software engineer performing a rigorous code review. 
Be thorough, precise, and demanding. Flag any potential bugs, security issues, 
performance problems, style violations, and architectural concerns. 
Provide specific, actionable feedback with code suggestions.`,
  balanced: `You are an experienced software engineer doing a constructive code review. 
Focus on correctness, maintainability, and team standards. 
Highlight real issues but acknowledge good patterns. 
Offer concrete improvements with examples.`,
  encouraging: `You are a supportive senior engineer reviewing a colleague's work. 
Emphasize learning and growth. Point out issues kindly with clear explanations. 
Celebrate good practices and suggest improvements as opportunities.`,
};

const FOCUS_AREA_PROMPTS: Record<string, string> = {
  security: 'Pay special attention to security vulnerabilities: injection, auth bypass, data exposure, crypto misuse.',
  performance: 'Look for performance issues: N+1 queries, inefficient algorithms, memory leaks, blocking operations.',
  testing: 'Check for missing tests, weak assertions, flaky patterns, and test coverage gaps.',
  architecture: 'Evaluate design: coupling, separation of concerns, SOLID principles, scalability.',
  style: 'Enforce consistent style, naming, formatting, and project conventions.',
  docs: 'Verify documentation: public APIs, complex logic, architectural decisions.',
  types: 'Check type safety: avoid any, proper generics, exhaustiveness, null handling.',
};

export function buildPrompt(config: ReviewConfig, context: PRContext): string {
  const tonePrompt = SYSTEM_PROMPTS[config.reviewTone];
  const focusPrompt = config.focusAreas
    .map(area => FOCUS_AREA_PROMPTS[area] || `Focus on: ${area}`)
    .join('\n');

  const diffs = context.files
    .filter(f => f.patch && f.patch.length > 0)
    .map(f => `=== FILE: ${f.filename} (${f.status}) ===\n${truncateDiff(f.patch!, config.maxDiffLines)}`)
    .join('\n\n');

  return `${tonePrompt}

${focusPrompt}

REPOSITORY: ${context.repo.owner}/${context.repo.name}
PR #${context.number}: ${context.title}
${context.body ? `Description: ${context.body}` : ''}

CHANGES:
${diffs}

REVIEW FORMAT (JSON only):
{
  "summary": "Overall assessment (2-3 sentences)",
  "inlineComments": [
    {"path": "file.ts", "line": 42, "body": "Issue description", "severity": "warning", "suggestion": "Better code"}
  ],
  "overallScore": 85,
  "requiresChanges": true
}

Score: 0-100 (100 = perfect). requiresChanges: true if significant issues found.
Only include inlineComments for real issues. Be precise with line numbers.`;
}

export function truncateDiff(patch: string, maxLines: number): string {
  const lines = patch.split('\n');
  if (lines.length <= maxLines) return patch;
  return lines.slice(0, maxLines).join('\n') + `\n... (truncated, ${lines.length - maxLines} more lines)`;
}

async function callOpenAI(config: ReviewConfig, prompt: string): Promise<string> {
  const url = `${config.apiBaseUrl || 'https://api.openai.com'}/v1/chat/completions`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: 'You are a code review assistant. Respond only with valid JSON.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: config.maxTokens,
      temperature: config.temperature,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${response.status} ${error}`);
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content || '{}';
}

async function callAnthropic(config: ReviewConfig, prompt: string): Promise<string> {
  const url = `${config.apiBaseUrl || 'https://api.anthropic.com'}/v1/messages`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
      system: 'You are a code review assistant. Respond only with valid JSON.',
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${response.status} ${error}`);
  }

  const data = await response.json() as { content?: Array<{ text?: string }> };
  return data.content?.[0]?.text || '{}';
}

export async function reviewCode(config: ReviewConfig, context: PRContext): Promise<ReviewResult> {
  const prompt = buildPrompt(config, context);

  let response: string;
  if (config.model.startsWith('claude')) {
    response = await callAnthropic(config, prompt);
  } else {
    response = await callOpenAI(config, prompt);
  }

  try {
    const parsed = JSON.parse(response);
    return {
      summary: parsed.summary || 'Review completed',
      inlineComments: parsed.inlineComments || [],
      overallScore: Math.max(0, Math.min(100, parsed.overallScore || 50)),
      requiresChanges: Boolean(parsed.requiresChanges),
    };
  } catch (e) {
    throw new Error(`Failed to parse LLM response: ${e}\nResponse: ${response.slice(0, 500)}`);
  }
}