// Generic slide checker. The deck must expose window.talk = {show(i, step), count, slides[i].{root,title}}.
// Opens every slide at its last step, with animations on, and fails on:
// console errors, content outside the slide, wrapping titles, charts without data marks,
// empty stat tiles, images that did not load, interactive controls (the talk is clicker-only).
// Usage: node tests/check.mjs [url]   (default: file:// path of ../index.html)
// Uses Playwright's bundled Chromium (no Google Chrome needed): run `npx playwright install chromium` once.
import {chromium} from 'playwright';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const url = process.argv[2] ?? `file://${path.join(here, '..', 'index.html')}`;
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport: {width: 1600, height: 946}});
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/WebGL/.test(m.text())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
const n = await page.evaluate(() => window.talk.count);
let bad = 0;
for (let i = 0; i < n; i++) {
  await page.evaluate((i) => window.talk.show(i, 'end'), i);
  await page.waitForTimeout(1600); // let transitions finish
  const r = await page.evaluate((i) => {
    const s = window.talk.slides[i], deck = document.getElementById('deck').getBoundingClientRect();
    const k = deck.width / 1600, out = [];
    for (const el of s.root.querySelectorAll('.slide-body *')) {
      if (el.closest('svg') && el.tagName !== 'svg') continue;
      if (el.closest('[hidden]')) continue;
      const ownText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      if (el.tagName !== 'svg' && !ownText && [...el.children].some((c) => c.getBoundingClientRect().height)) continue;
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      const bottom = (b.bottom - deck.top) / k, right = (b.right - deck.left) / k;
      if (bottom > 872 || right > 1590) out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${[...el.classList].join('.')} bottom=${bottom.toFixed(0)} right=${right.toFixed(0)}`);
    }
    // charts must contain visible data marks (not only axes and grid)
    for (const svg of s.root.querySelectorAll('svg.chart')) {
      if (svg.closest('[hidden]')) continue;
      const marks = [...svg.querySelectorAll('path, rect, circle, polygon, line')].filter((m) => {
        if (m.closest('.axis, .grid, defs, clipPath')) return false;
        const f = m.getAttribute('fill'), st = m.getAttribute('stroke');
        if ((f === 'transparent' || f === 'none' || !f) && (!st || st === 'none') && m.tagName !== 'line' && m.tagName !== 'path') return false;
        const b = m.getBBox();
        const stroked = m.tagName === 'line' || f === 'none' || (m.tagName === 'path' && !f);
        return stroked ? (b.width > 1.5 || b.height > 1.5) : (b.width > 1.5 && b.height > 1.5);
      });
      if (marks.length < 2) out.push(`empty chart in ${svg.parentElement.id || svg.parentElement.className}`);
    }
    for (const v of s.root.querySelectorAll('.stat .v')) if (!v.textContent.trim()) out.push('empty stat tile');
    for (const img of s.root.querySelectorAll('img')) if (!img.complete || !img.naturalWidth) out.push(`image not loaded: ${img.getAttribute('src')?.slice(0, 60)}`);
    for (const c of s.root.querySelectorAll('canvas')) if (!c.width || !c.height) out.push('canvas without size');
    for (const c of s.root.querySelectorAll('.slide-body :is(button, input, select, textarea, [draggable="true"], [role=slider], [role=tab])')) out.push(`interactive control: ${c.tagName.toLowerCase()}`);
    const h2 = s.root.querySelector('h2');
    if (h2 && h2.getBoundingClientRect().height / k > 60) out.push('title wraps');
    return {title: s.title, out: out.slice(0, 5)};
  }, i);
  if (r.out.length) { bad++; console.log(`✗ ${i + 1}. ${r.title}\n   ${r.out.join('\n   ')}`); }
  else console.log(`✓ ${i + 1}. ${r.title}`);
}
console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'no console errors');
await browser.close();
process.exit(bad || errors.length ? 1 : 0);
