import { Fragment } from 'react';

export interface InlineCodeToken {
  text: string;
  isCode: boolean;
}

const PATH_CHARS = '[A-Za-z0-9._/*-]';

/**
 * Alternatives are ordered most-specific first. A single global pass picks the
 * leftmost match; at the same start position the earliest alternative wins.
 * Group 1 captures the inner text of explicit backtick spans.
 */
const INLINE_CODE_PATTERNS: string[] = [
  // 1. Explicit inline backticks (inner text captured).
  '`([^`\\n]+)`',
  // 2. Env var expansion.
  '\\$\\{[A-Z][A-Z0-9_]*\\}',
  // 3. Claude config paths, dotfiles and globs.
  '~\\/\\.claude\\.json\\b',
  `~\\/\\.claude(?:\\/${PATH_CHARS}+)+`,
  `(?<![A-Za-z0-9_])\\.claude\\/${PATH_CHARS}+`,
  '(?<![A-Za-z0-9_])\\.mcp\\.json\\b',
  '\\b(?:CLAUDE\\.md|CLAUDE\\.local\\.md|AGENTS\\.md|SKILL\\.md|CHANGELOG\\.md|NOTES\\.md)\\b',
  `(?<![A-Za-z0-9_])(?:\\*\\*\\/${PATH_CHARS}+|[a-z0-9_-]+\\/${PATH_CHARS}*\\*${PATH_CHARS}*)`,
  // 4. CLI commands, flags and slash commands.
  '\\bclaude\\s+-p\\b',
  '(?<![A-Za-z0-9_-])--[a-z][a-zA-Z0-9-]*(?:\\s+(?:json|stream-json|text))?',
  '(?<![A-Za-z0-9_/])\\/(?:memory|compact|context(?:\\s+all)?|plan|clear|agents)\\b',
  '(?<![A-Za-z0-9_])@import\\b',
  // 5. Frontmatter / hyphenated Claude settings.
  '\\b(?:context:\\s*fork|allowed-tools|disallowed-tools|argument-hint)\\b',
  '\\bpaths:',
  // 6. Exact Claude / MCP dotted and camelCase identifiers.
  '\\b(?:output_config\\.format|hookSpecificOutput(?:\\.(?:updatedToolOutput|updatedMCPToolOutput|permissionDecision|permissionDecisionReason|hookEventName))?|isError|errorCategory|isRetryable|allowedTools|disallowedTools|structuredContent|outputSchema|updatedToolOutput|updatedMCPToolOutput|permissionDecision|permissionDecisionReason|hookEventName|AgentDefinition|CallToolResult|ClaudeAgentOptions|PreToolUse|PostToolUse|SessionStart)\\b',
  // 7. snake_case technical identifiers.
  '\\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\\b',
  // 8. Quoted exact Claude enum / tool values.
  '"(?:tool_use|end_turn|max_tokens|refusal|auto|any|none|Task|Agent|unclear|other|transient|validation|permission|business|deny|allow|success|error)"',
  // 9. Unambiguous capitalized built-in tool names.
  '\\b(?:Grep|Glob|Bash)\\b',
];

const INLINE_CODE_SOURCE = INLINE_CODE_PATTERNS.join('|');

/** Trailing sentence punctuation that path-like matches can swallow. */
const TRAILING_PUNCTUATION = /[.\-]+$/;

export function splitInlineCodeTokens(text: string): InlineCodeToken[] {
  const tokens: InlineCodeToken[] = [];
  let cursor = 0;

  const pushPlain = (end: number): void => {
    if (end > cursor) {
      tokens.push({ text: text.slice(cursor, end), isCode: false });
    }
  };

  for (const match of text.matchAll(new RegExp(INLINE_CODE_SOURCE, 'g'))) {
    const start = match.index;
    pushPlain(start);

    if (match[1] !== undefined) {
      tokens.push({ text: match[1], isCode: true });
      cursor = start + match[0].length;
      continue;
    }

    let raw = match[0];
    const trimmed = raw.replace(TRAILING_PUNCTUATION, '');
    if (trimmed.length > 0) raw = trimmed;

    tokens.push({ text: raw, isCode: true });
    cursor = start + raw.length;
  }

  pushPlain(text.length);
  return tokens;
}

export function InlineCodeText({ text }: { text: string }) {
  const parts = splitInlineCodeTokens(text);

  return (
    <>
      {parts.map((part, index) =>
        part.isCode ? (
          <code
            key={index}
            className="rounded bg-surface-elevated px-1 py-0.5 font-mono text-[0.92em] font-medium break-words text-foreground ring-1 ring-border-subtle"
          >
            {part.text}
          </code>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}
