import { describe, expect, it } from 'vitest';
import { splitInlineCodeTokens } from '../InlineCodeText';

function codeOf(text: string): string[] {
  return splitInlineCodeTokens(text)
    .filter((token) => token.isCode)
    .map((token) => token.text);
}

describe('splitInlineCodeTokens', () => {
  it.each([
    'stop_reason',
    '"tool_use"',
    '"end_turn"',
    'CLAUDE.md',
    '.claude/rules/',
    '~/.claude.json',
    '${GITHUB_TOKEN}',
    '--resume',
    '--output-format json',
    '/compact',
    '/context all',
    'allowed-tools',
    'context: fork',
    'PreToolUse',
    'get_customer',
    'Grep',
  ])('marks %s as code', (literal) => {
    expect(codeOf(`Use ${literal} here`)).toEqual([literal]);
  });

  it('strips explicit backticks and keeps the inner text as code', () => {
    expect(splitInlineCodeTokens('Set `custom` now')).toEqual([
      { text: 'Set ', isCode: false },
      { text: 'custom', isCode: true },
      { text: ' now', isCode: false },
    ]);
  });

  it('produces no code tokens for plain English', () => {
    const sentence = '"Read the plan, edit the task, and write an agent"';
    expect(codeOf(sentence)).toEqual([]);
    expect(codeOf('Stop and Read the Task, then Write or Edit the Agent output.')).toEqual([]);
  });

  it('keeps trailing punctuation outside the code token', () => {
    expect(splitInlineCodeTokens('Check stop_reason.')).toEqual([
      { text: 'Check ', isCode: false },
      { text: 'stop_reason', isCode: true },
      { text: '.', isCode: false },
    ]);
    expect(codeOf('Put it in .claude/rules/.')).toEqual(['.claude/rules/']);
    expect(splitInlineCodeTokens('(CLAUDE.md)')).toEqual([
      { text: '(', isCode: false },
      { text: 'CLAUDE.md', isCode: true },
      { text: ')', isCode: false },
    ]);
  });

  it('splits key/value pairs around the colon', () => {
    expect(splitInlineCodeTokens('tool_choice: "any"')).toEqual([
      { text: 'tool_choice', isCode: true },
      { text: ': ', isCode: false },
      { text: '"any"', isCode: true },
    ]);
  });

  it('round-trips plain text content without loss (except stripped backticks)', () => {
    const text = 'When stop_reason is "end_turn", read ${ENV_VAR} via /memory.';
    const joined = splitInlineCodeTokens(text)
      .map((token) => token.text)
      .join('');
    expect(joined).toBe(text);
  });

  it('does not match slash commands inside other words or paths', () => {
    expect(codeOf('see and/compact or docs/plan notes')).toEqual([]);
  });
});
