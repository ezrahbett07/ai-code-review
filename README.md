# AI Code Review Bot

A GitHub Action that uses LLMs (OpenAI GPT-4, Anthropic Claude) to automatically review pull requests.

## Features

- **Automated code review** on every PR
- **Multiple LLM support**: OpenAI (GPT-4, GPT-4 Turbo) and Anthropic (Claude 3 Opus, Sonnet)
- **Configurable review tone**: Strict, Balanced, or Encouraging
- **Focus areas**: Security, Performance, Testing, Architecture, Style, Documentation, Types
- **Inline comments** with specific line-level feedback
- **Summary comment** with overall score and assessment
- **Fail on issues** option for required approval gates

## Usage

Add to your workflow (`.github/workflows/code-review.yml`):

```yaml
name: AI Code Review

on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  ai-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: AI Code Review
        uses: your-org/ai-code-review@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          api-key: ${{ secrets.OPENAI_API_KEY }}
          # Optional configuration:
          model: 'gpt-4-turbo'
          review-tone: 'balanced'
          focus-areas: 'security,performance,testing'
          post-inline-comments: 'true'
          post-summary-comment: 'true'
          require-approval: 'false'
```

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `github-token` | Yes | - | GitHub token for API access |
| `api-key` | Yes | - | LLM API key (OpenAI or Anthropic) |
| `model` | No | `gpt-4-turbo` | Model to use: `gpt-4`, `gpt-4-turbo`, `claude-3-opus`, `claude-3-sonnet` |
| `api-base-url` | No | - | Custom API base URL for proxies/self-hosted |
| `max-tokens` | No | `4000` | Maximum tokens for LLM response |
| `temperature` | No | `0.1` | LLM temperature (0-1) |
| `review-tone` | No | `balanced` | Review tone: `strict`, `balanced`, `encouraging` |
| `focus-areas` | No | `` | Comma-separated: `security,performance,testing,architecture,style,docs,types` |
| `ignore-patterns` | No | `` | Comma-separated glob patterns to ignore |
| `max-files-per-review` | No | `20` | Maximum files to review per PR |
| `max-diff-lines` | No | `3000` | Maximum diff lines per file |
| `post-inline-comments` | No | `true` | Post inline review comments |
| `post-summary-comment` | No | `true` | Post summary comment on PR |
| `require-approval` | No | `false` | Fail action if changes required |

## Outputs

| Output | Description |
|--------|-------------|
| `score` | Overall review score (0-100) |
| `requires-changes` | Whether changes are required (`true`/`false`) |
| `summary` | Review summary text |

## Configuration Examples

### Strict Security-Focused Review

```yaml
- uses: your-org/ai-code-review@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    api-key: ${{ secrets.OPENAI_API_KEY }}
    model: 'gpt-4'
    review-tone: 'strict'
    focus-areas: 'security,types'
    require-approval: 'true'
```

### Encouraging Team Review

```yaml
- uses: your-org/ai-code-review@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    api-key: ${{ secrets.ANTHROPIC_API_KEY }}
    model: 'claude-3-sonnet'
    review-tone: 'encouraging'
    focus-areas: 'architecture,testing,docs'
    ignore-patterns: '*.md,*.json,test/*,**/*.test.ts'
```

### Lightweight Summary Only

```yaml
- uses: your-org/ai-code-review@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    api-key: ${{ secrets.OPENAI_API_KEY }}
    post-inline-comments: 'false'
    post-summary-comment: 'true'
    max-files-per-review: '10'
```

## How It Works

1. **Trigger**: Runs on `pull_request` events (opened, synchronize, reopened)
2. **Fetch Context**: Gets PR metadata, changed files, and diffs
3. **Filter**: Applies ignore patterns and file limits
4. **Build Prompt**: Constructs review prompt with context and configuration
5. **LLM Review**: Sends to configured LLM with structured output format
6. **Post Results**: Creates review with inline comments and/or summary comment

## Development

```bash
# Install dependencies
npm ci

# Run tests
npm test

# Type check
npm run typecheck

# Build action (compiles TypeScript + bundles with ncc)
npm run build
```

## License

MIT