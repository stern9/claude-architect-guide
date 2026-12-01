import ts from 'typescript';

declare const process: { exitCode?: number };

interface Finding {
  file: string;
  line: number;
  message: string;
}

const findings: Finding[] = [];

function checkFile(file: string): void {
  const text = ts.sys.readFile(file);
  if (text === undefined) {
    findings.push({ file, line: 1, message: 'Could not read the file.' });
    return;
  }

  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function report(offset: number, message: string): void {
    const { line } = source.getLineAndCharacterOfPosition(offset);
    findings.push({ file, line: line + 1, message });
  }

  if (file.endsWith('.css')) {
    checkKeyframes(text, report);
    return;
  }

  function visit(node: ts.Node, inButton = false): void {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      if (inButton && /^h[1-6]$/.test(tag)) {
        report(node.getStart(source), `Move <${tag}> outside its enclosing <button>.`);
      }
      if (tag === 'div' && node.attributes.properties.some(isDialogRole)) {
        report(node.getStart(source), 'Open a native <dialog> with showModal().');
      }
    }

    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      const literal = node.getText(source);
      for (const [pattern, message] of classRules) {
        for (const match of literal.matchAll(pattern)) {
          report(node.getStart(source) + match.index, `${message} (${match[0]})`);
        }
      }
    }

    if (
      ts.isPropertyAssignment(node)
      && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
      && node.name.text === 'behavior'
      && hasUnguardedSmooth(node.initializer)
    ) {
      report(node.getStart(source), 'Use a reduced-motion helper before enabling smooth scrolling.');
    }

    const insideButton = inButton || (ts.isJsxElement(node) && node.openingElement.tagName.getText(source) === 'button');
    ts.forEachChild(node, (child) => visit(child, insideButton));
  }

  visit(source);
}

const classRules: [RegExp, string][] = [
  [/(?<![\w-])(?:bg|text|border|from|via|to|ring|fill|stroke)-\[#[0-9a-f]{3,8}\]/gi, 'Use a semantic color token'],
  [/(?<![\w-])text-slate-500(?![\w-])/g, 'Use a muted text token with sufficient contrast'],
  [/(?<![\w-])text-\[(?:0*(?:\d|1[01])(?:\.\d+)?|\.\d+)px\]/g, 'Use text-xs or a size of at least 12px'],
];

function isDialogRole(attribute: ts.JsxAttributeLike): boolean {
  if (!ts.isJsxAttribute(attribute) || attribute.name.getText() !== 'role') return false;
  const value = attribute.initializer;
  if (value && ts.isStringLiteral(value)) return value.text === 'dialog';
  return Boolean(value && ts.isJsxExpression(value) && value.expression && isText(value.expression, 'dialog'));
}

function isText(expression: ts.Expression, value: string): boolean {
  return ts.isStringLiteralLike(expression) && expression.text === value;
}

function hasUnguardedSmooth(expression: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(expression)) return hasUnguardedSmooth(expression.expression);
  if (ts.isConditionalExpression(expression)) {
    if (/prefers-reduced-motion|reducedMotion/i.test(expression.condition.getText())) return false;
    return hasUnguardedSmooth(expression.whenTrue) || hasUnguardedSmooth(expression.whenFalse);
  }
  return isText(expression, 'smooth');
}

function checkKeyframes(text: string, report: (offset: number, message: string) => void): void {
  const blocks: boolean[] = [];
  let ruleStart = 0;
  const tokens = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|@(?:-webkit-)?keyframes\b|[{};]/gi;
  for (const match of text.matchAll(tokens)) {
    const token = match[0];
    if (token === '{') {
      const header = text.slice(ruleStart, match.index).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      blocks.push(/^@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)$/i.test(header));
    } else if (token === '}') {
      blocks.pop();
    } else if (token.startsWith('@') && !blocks.includes(true)) {
      report(match.index, 'Declare keyframes inside @media (prefers-reduced-motion: no-preference).');
    }

    if (token === '{' || token === '}' || token === ';') ruleStart = match.index + 1;
  }
}

const files = [
  'src/App.tsx',
  'src/components/formatters.ts',
  'src/index.css',
  ...ts.sys.readDirectory('src/components', ['.tsx']),
];
for (const file of files.sort()) checkFile(file);

if (findings.length > 0) {
  for (const { file, line, message } of findings) console.error(`${file}:${line} ${message}`);
  console.error(`UI check failed with ${findings.length} issue(s).`);
  process.exitCode = 1;
} else {
  console.log('UI check passed.');
}
