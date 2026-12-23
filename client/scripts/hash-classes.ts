import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import type { Plugin } from 'vite';

/**
 * Published pages show short codes instead of our class names: "site-header__link is-active" becomes "k3f9x2 a81mzq".
 * Only builds are changed. The source, `npm run dev` and the tests keep the readable names.
 *
 * How it stays safe:
 *  - A name is replaced only if one of our own .css files defines it. Tailwind and library classes are left alone.
 *  - Code is changed only where a class name can be: className, classList, querySelector, closest, and "is-..." states.
 *    Ordinary text, ids and addresses that happen to look the same are never touched.
 *  - Endings after "--" stay readable, because some are put together in the browser (`brand-hero--${id}`).
 *  - The same name always gives the same code, so the prerendered HTML and the JavaScript agree.
 * This hides names from people who look at the page; it does not protect anything. Security is the server's job.
 */
const NAME = /-?[_a-zA-Z][\w-]*/;
const baseOf = (name: string) => name.split('--')[0];

export function classCode(base: string) {
  const n = BigInt(`0x${crypto.createHash('sha256').update(`computer-world:${base}`).digest('hex').slice(0, 14)}`).toString(36).padStart(6, '0');
  return String.fromCharCode(97 + (parseInt(n[0], 36) % 26)) + n.slice(-5); // starts with a letter, as CSS requires
}

/** Every class name (up to "--") that our own style sheets define. */
export function definedClasses(css: string[]) {
  const names = new Set<string>();
  for (const text of css) {
    const selectors = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(import|reference|apply)[^;]*;/g, '').replace(/"[^"]*"|url\([^)]*\)/g, '');
    for (const m of selectors.matchAll(new RegExp(`\\.(${NAME.source})`, 'g'))) names.add(baseOf(m[1]));
  }
  return names;
}

/** Replaces known names in a list like "btn btn-line " or a piece of one like "brand-hero brand-hero--". */
export const hashList = (text: string, known: Set<string>) =>
  text.replace(new RegExp(NAME.source, 'g'), (name) => (known.has(baseOf(name)) ? classCode(baseOf(name)) + name.slice(baseOf(name).length) : name));
/** The same for selectors: only what follows a dot. */
export const hashSelector = (text: string, known: Set<string>) =>
  text.replace(new RegExp(`\\.(${NAME.source})`, 'g'), (all, name: string) => (known.has(baseOf(name)) ? `.${hashList(name, known)}` : all));

const SELECTOR_CALLS = new Set(['querySelector', 'querySelectorAll', 'closest', 'matches']);

export function hashCode(code: string, file: string, known: Set<string>) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const edits: [start: number, end: number, text: string][] = [];
  const isText = (n: ts.Node): n is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail =>
    ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n);
  /** 'x' in `kind === 'x'` is a value being compared, not a class. */
  const compared = (n: ts.Node) => ts.isBinaryExpression(n.parent) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(n.parent.operatorToken.kind);
  const change = (n: ts.Node, how: typeof hashList) => {
    const old = code.slice(n.getStart(source), n.end), next = how(old, known);
    if (next !== old) edits.push([n.getStart(source), n.end, next]);
  };
  const visit = (n: ts.Node, mode: 'none' | 'list' | 'selector') => {
    if (isText(n)) {
      if (mode === 'selector') change(n, hashSelector);
      else if (!compared(n) && (mode === 'list' || (ts.isStringLiteral(n) && /^is-[a-z-]+$/.test(n.text)))) change(n, hashList);
      return;
    }
    if (ts.isJsxAttribute(n)) { n.forEachChild((c) => visit(c, n.name.getText(source) === 'className' ? 'list' : 'none')); return; }
    if (ts.isPropertyAssignment(n) && n.name.getText(source) === 'className') { visit(n.initializer, 'list'); return; }
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(n.left) && n.left.name.text === 'className') { visit(n.right, 'list'); return; }
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
      const owner = n.expression.expression;
      if (SELECTOR_CALLS.has(n.expression.name.text)) { visit(owner, mode); n.arguments.forEach((a) => visit(a, 'selector')); return; }
      if (ts.isPropertyAccessExpression(owner) && owner.name.text === 'classList') { n.arguments.forEach((a) => visit(a, isText(a) ? 'list' : 'none')); return; }
    }
    n.forEachChild((c) => visit(c, mode));
  };
  visit(source, 'none');
  return edits.sort((a, b) => b[0] - a[0]).reduce((text, [start, end, next]) => text.slice(0, start) + next + text.slice(end), code);
}

export function hashClasses(): Plugin[] {
  const src = path.resolve(import.meta.dirname, '../src');
  let known = new Set<string>();
  const ours = (id: string, type: RegExp) => { const file = id.split('?')[0]; return type.test(file) && path.resolve(file).startsWith(src + path.sep) ? file : null; };
  return [
    {
      name: 'hash-classes:code', apply: 'build', enforce: 'pre',
      buildStart() {
        const files = fs.readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css'));
        known = definedClasses(files.map((f) => fs.readFileSync(path.join(src, f), 'utf8')));
        const codes = new Map<string, string>();
        for (const name of known) {
          const other = codes.get(classCode(name));
          if (other) this.error(`The classes "${name}" and "${other}" get the same code. Rename one of them.`);
          codes.set(classCode(name), name);
        }
      },
      transform(code, id) {
        const file = ours(id, /\.tsx?$/);
        return file ? { code: hashCode(code, file, known), map: null } : null;
      },
    },
    {
      // After Tailwind has produced plain CSS, and before the file gets its name, so that the name changes with the content.
      name: 'hash-classes:css', apply: 'build',
      transform(code, id) { return ours(id, /\.css$/) ? { code: hashSelector(code, known), map: null } : null; },
    },
  ];
}
