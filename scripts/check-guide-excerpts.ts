/**
 * Checks that every fixed-mock citation with authority 'exam-guide-v1.1' quotes the
 * Exam Guide text verbatim (ignoring whitespace, quote style and PDF line breaks).
 *
 * Usage: npx tsx scripts/check-guide-excerpts.ts <path to CCAR-F_Exam_Guide_v1.1_clean.txt>
 * Without a guide file it prints SKIP and exits 0, because the guide text is not shipped in
 * this repository.
 */
import ts from 'typescript';
import { MOCK_QUESTIONS } from '../src/data/index.ts';

function normalizeGuideText(text: string): string {
  return text
    // A word hyphenated across a PDF line break ("well-\nsupported", "step-\nby-step")
    // keeps its hyphen and loses the break.
    .replace(/-[ \t]*\r?\n[ \t]*/g, '-')
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const guidePath = ts.sys.args[0];
if (!guidePath || !ts.sys.fileExists(guidePath)) {
  console.log('SKIP guide excerpt check: pass the path to the Exam Guide v1.1 text file.');
  process.exit(0);
}

const guide = normalizeGuideText(ts.sys.readFile(guidePath) ?? '');
const missing: string[] = [];
let checked = 0;
const seen = new Set<string>();
for (const question of MOCK_QUESTIONS) {
  for (const citation of question.citations) {
    if (citation.authority !== 'exam-guide-v1.1') continue;
    const key = normalizeGuideText(citation.excerpt);
    if (seen.has(key)) continue;
    seen.add(key);
    checked += 1;
    if (!guide.includes(key)) missing.push(`${question.id}: "${citation.excerpt}"`);
  }
}

console.log(`checked ${checked} distinct guide excerpts in the fixed mocks`);
if (missing.length) {
  missing.forEach((line) => console.log(`ERROR not found verbatim: ${line}`));
  process.exit(1);
}
console.log('OK');
