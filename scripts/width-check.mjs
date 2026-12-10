/**
 * Width check: every screen at every width, no horizontal overflow, nothing clipped.
 *
 * Run it before a deploy:
 *   BASE_URL=https://thabat-app-eight.vercel.app EMAIL=... PASSWORD=... node scripts/width-check.mjs
 *
 * Without BASE_URL it checks the local preview on :4173. Without EMAIL/PASSWORD
 * it checks the public screens only and says out loud which ones it skipped,
 * rather than reporting a pass it did not earn.
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const WIDTHS = (process.env.WIDTHS || '1280,1024,768,440,390,360,320').split(',').map(Number);
const EMAIL = process.env.EMAIL || '';
const PASSWORD = process.env.PASSWORD || '';
const PUBLIC_ROUTES = ['/login', '/register', '/about'];
const PRIVATE_ROUTES = [
  '/dashboard',
  '/dashboard/progress',
  '/dashboard/recite',
  '/dashboard/listen',
  '/dashboard/community',
  '/dashboard/review',
  '/dashboard/errors',
  '/dashboard/mutashabihat',
  '/dashboard/profile',
  '/dashboard/settings',
];
const ROUTES = process.env.ROUTES ? process.env.ROUTES.split(',') : [...PUBLIC_ROUTES, ...PRIVATE_ROUTES];
const OUT = process.env.OUT_DIR || '/tmp/width-shots';
const SETTLE = Number(process.env.SETTLE_MS || 3200);

const measure = () => {
  const vw = window.innerWidth;
  const docOverflow = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw;
  const problems = [];
  document.querySelectorAll('body *').forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const text = (el.textContent || '').trim();
    if (text && !el.children.length) {
      if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
        problems.push({ kind: 'clipped', text: text.slice(0, 40), scroll: el.scrollWidth, client: el.clientWidth });
      }
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 || r.left < -1) {
        problems.push({ kind: 'outside', text: text.slice(0, 40), left: Math.round(r.left), right: Math.round(r.right) });
      }
    }
  });
  return { docOverflow, problems: problems.slice(0, 5), problemCount: problems.length };
};

const browser = await chromium.launch();
let state;
if (EMAIL && PASSWORD) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ar-EG', serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(9000);
  state = await ctx.storageState();
  await ctx.close();
}

const failures = [];
const skipped = [];
const checked = [];

const checkRoute = async (width, route) => {
  if (!state && PRIVATE_ROUTES.includes(route)) {
    skipped.push(`${route} (needs sign-in, no EMAIL/PASSWORD given)`);
    return;
  }
  const ctx = await browser.newContext({
    viewport: { width, height: 844 },
    locale: 'ar-EG',
    serviceWorkers: 'block',
    // Public screens are checked signed out; with a session they redirect away.
    ...(state && !PUBLIC_ROUTES.includes(route) ? { storageState: state } : {}),
  });
  const page = await ctx.newPage();
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(SETTLE);
  const landed = new URL(page.url()).pathname;
  if (landed !== route) {
    skipped.push(`${route} at ${width} (redirected to ${landed}, not a screen of its own)`);
    await ctx.close();
    return;
  }
  // A screen that navigates while we are measuring kills the context, so retry
  // rather than crashing the whole run.
  let r = null;
  for (let attempt = 0; attempt < 3 && !r; attempt += 1) {
    try {
      r = await page.evaluate(measure);
    } catch {
      await page.waitForTimeout(900);
    }
  }
  if (!r) {
    skipped.push(`${route} at ${width} (kept navigating, could not measure)`);
    await ctx.close();
    return;
  }
  checked.push(`${width} ${route}`);
  if (r.docOverflow > 1 || r.problemCount > 0) {
    failures.push({ width, route, docOverflow: r.docOverflow, problems: r.problems });
    await page.screenshot({ path: `${OUT}/${width}${route.replace(/\//g, '_') || '_root'}.png` });
  }
  await ctx.close();
};

const chunks = [];
for (let i = 0; i < WIDTHS.length; i += 4) chunks.push(WIDTHS.slice(i, i + 4));
for (const chunk of chunks) {
  await Promise.all(chunk.flatMap((w) => ROUTES.map((route) => checkRoute(w, route))));
}
await browser.close();

const uniqueSkipped = [...new Set(skipped.map((s) => s.replace(/ at \d+/, '')))];
console.log(`Checked ${checked.length} screen/width combinations at ${WIDTHS.join(', ')} against ${BASE}.`);
if (uniqueSkipped.length) {
  console.log(`\nSkipped ${uniqueSkipped.length}:`);
  uniqueSkipped.forEach((s) => console.log('  - ' + s));
}
if (failures.length) {
  console.log(`\nFAILED ${failures.length}:`);
  failures.slice(0, 12).forEach((f) => console.log('  ' + JSON.stringify(f)));
  console.log(`Screenshots in ${OUT}`);
  process.exit(1);
}
console.log('\nNo horizontal overflow and nothing clipped on the screens that were checked.');
