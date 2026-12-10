#!/usr/bin/env node
/**
 * Contrast audit for every themed screen, in both themes.
 *
 * It loads the app at a phone viewport, signs in with the QA account, walks
 * every visible text node, resolves the background actually behind it, and
 * reports anything below the WCAG AA ratio (4.5:1, or 3:1 for large text).
 *
 * Run it before a deploy that touches styling:
 *
 *   npm run build
 *   npm run preview &            # or point BASE_URL at the live site
 *   npm i --no-save playwright && npx playwright install chromium
 *   BASE_URL=http://127.0.0.1:4173 npm run audit:contrast
 *
 * Env:
 *   BASE_URL  default https://thabat-app-eight.vercel.app
 *   EMAIL / PASSWORD  the QA account, defaults to the one in the run book
 *   ROUTES    comma separated, defaults to every themed route
 *   THEMES    comma separated, defaults to light,dark
 *
 * Exits 1 when anything fails, so it can gate a check.
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'https://thabat-app-eight.vercel.app';
const EMAIL = process.env.EMAIL || 'qa.thabat390@example.com';
const PASSWORD = process.env.PASSWORD || 'QaPass12345!';
const ROUTES = (
  process.env.ROUTES ||
  '/dashboard,/dashboard/recite,/dashboard/listen,/dashboard/progress,/dashboard/community,/dashboard/profile,/dashboard/review,/dashboard/errors,/dashboard/mutashabihat,/dashboard/mutashabihat-review,/dashboard/settings'
).split(',');
const THEMES = (process.env.THEMES || 'light,dark').split(',');

const auditPage = () =>
  // eslint-disable-next-line no-undef
  page.evaluate(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d');
    const parse = (value) => {
      if (!value) return null;
      try {
        cx.clearRect(0, 0, 1, 1);
        cx.fillStyle = '#000';
        cx.fillStyle = value;
        cx.fillRect(0, 0, 1, 1);
        const d = cx.getImageData(0, 0, 1, 1).data;
        return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
      } catch {
        return null;
      }
    };
    const lum = ({ r, g, b }) => {
      const f = (v) => {
        const n = v / 255;
        return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a, b) => {
      const l1 = lum(a);
      const l2 = lum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const effectiveBackground = (el) => {
      let node = el;
      while (node && node !== document.documentElement) {
        const c = parse(getComputedStyle(node).backgroundColor);
        if (c && c.a > 0.6) return c;
        node = node.parentElement;
      }
      return parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    };

    const out = [];
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = (node.textContent || '').trim();
      if (text.length < 2) continue;
      const el = node.parentElement;
      if (!el || seen.has(el)) continue;
      seen.add(el);
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.15) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4 || rect.bottom < 0 || rect.top > window.innerHeight * 1.2) continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const bg = effectiveBackground(el);
      const cr = ratio(fg, bg);
      const size = parseFloat(cs.fontSize);
      const bold = Number(cs.fontWeight) >= 600;
      const large = size >= 24 || (size >= 18.66 && bold);
      const need = large ? 3 : 4.5;
      if (cr < need) {
        out.push({
          text: text.slice(0, 28),
          cls: (el.className || '').toString().slice(0, 90),
          color: cs.color,
          bg: `rgb(${bg.r},${bg.g},${bg.b})`,
          cr: Number(cr.toFixed(2)),
          size,
          need,
        });
      }
    }
    return out;
  });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  locale: 'ar-EG',
  serviceWorkers: 'block',
});
const page = await ctx.newPage();

await page.goto(BASE + '/login', { waitUntil: 'networkidle' });
await page.fill('input[type="email"]', EMAIL);
await page.fill('input[type="password"]', PASSWORD);
await page.click('button[type="submit"]');
await page.waitForTimeout(5000);

let failures = 0;
for (const theme of THEMES) {
  await page.evaluate((value) => localStorage.setItem('thabat_theme', value), theme);
  for (const route of ROUTES) {
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1800);
    const applied = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    const rows = await auditPage();
    failures += rows.length;
    console.log(`== ${theme} (applied ${applied}) ${route} -> ${rows.length}`);
    for (const r of rows.slice(0, 12)) {
      console.log(`   ${r.cr} need ${r.need} ${r.size}px | ${r.color} on ${r.bg} | ${r.cls} | "${r.text}"`);
    }
  }
}

await browser.close();
console.log(failures === 0 ? 'contrast audit passed' : `contrast audit failed: ${failures} low-contrast nodes`);
process.exit(failures === 0 ? 0 : 1);
