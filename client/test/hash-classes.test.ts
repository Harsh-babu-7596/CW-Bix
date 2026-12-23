import { describe, expect, test } from 'vitest';
import { classCode, definedClasses, hashCode, hashSelector } from '../scripts/hash-classes';

const known = definedClasses(['.btn { color: red } .btn-line:hover, .hero--epson .hero__art { @apply rounded.x; } .is-on {} /* .comment {} */ .link { background: url(/a.webp) } .products {}']);
const c = classCode;

describe('class names in the published website', () => {
  test('come from our style sheets only', () => {
    expect([...known].sort()).toEqual(['btn', 'btn-line', 'hero', 'hero__art', 'is-on', 'link', 'products']);
  });
  test('are replaced in every place that holds a class', () => {
    const code = hashCode('const a = <p className="btn btn-line flex" />; const b = <p className={`hero hero--${id}${on ? \' is-on\' : \'\'}`} />; el.classList.add("is-on"); el.querySelector(".hero__art"); x({ className: "link" }); const s = [on && "is-on"];', 'a.tsx', known);
    expect(code).toBe(`const a = <p className="${c('btn')} ${c('btn-line')} flex" />; const b = <p className={\`${c('hero')} ${c('hero')}--\${id}\${on ? ' ${c('is-on')}' : ''}\`} />; el.classList.add("${c('is-on')}"); el.querySelector(".${c('hero__art')}"); x({ className: "${c('link')}" }); const s = [on && "${c('is-on')}"];`);
  });
  test('ordinary text, ids, addresses and comparisons stay as they are', () => {
    const code = '<a id="products" href="/#products" title="link" className={kind === "link" ? "x" : "y"}>products link</a>;';
    expect(hashCode(code, 'a.tsx', known)).toBe(code);
  });
  test('selectors change, numbers and files do not', () => {
    expect(hashSelector('.btn:hover{transition:.2s;background:url(/x.link.webp)}.flex{}', new Set(['btn']))).toBe(`.${c('btn')}:hover{transition:.2s;background:url(/x.link.webp)}.flex{}`);
  });
  test('codes are valid class names', () => { for (const n of known) expect(c(n)).toMatch(/^[a-z][a-z0-9]{5}$/); });
});
