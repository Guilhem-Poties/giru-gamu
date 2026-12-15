/**
 * Exports every screen and the component sheet as static HTML pages that the
 * html.to.design Figma plugin can import as editable layers.
 *
 *   npm run export:figma            (English)
 *   npm run export:figma -- --lang fr
 *
 * Needs Playwright with Chromium, used only by this script:
 *   npm i --no-save playwright && npx playwright install chromium
 *
 * It starts its own Vite dev server and a local PeerJS server (so room screens
 * work offline), walks through the app, and writes design/figma-export/:
 *   index.html          gallery of every page
 *   <screen>.html       one page per screen and size, no JavaScript
 *   png/<screen>.png    preview images
 *   assets/             shared stylesheet and fonts
 */
import { createRequire } from 'node:module';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is missing. Run:\n  npm i --no-save playwright && npx playwright install chromium');
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'design', 'figma-export');
const lang = process.argv.includes('--lang') ? process.argv[process.argv.indexOf('--lang') + 1] : 'en';
const VITE_PORT = 5199;
const PEER_PORT = 9099;

const SIZES = {
  mobile: { width: 393, height: 852 },
  desktop: { width: 1440, height: 900 },
};

/* ------------------------------------------------------------ servers */

const { PeerServer } = require('peer');
const peer = PeerServer({ port: PEER_PORT, path: '/giru', host: '127.0.0.1' });

Object.assign(process.env, {
  VITE_PEER_HOST: '127.0.0.1',
  VITE_PEER_PORT: String(PEER_PORT),
  VITE_PEER_PATH: '/giru',
  VITE_PEER_SECURE: 'false',
  VITE_METERED_APP: '', // no TURN needed locally
});
const { createServer } = await import('vite');
const vite = await createServer({ root, logLevel: 'error', server: { port: VITE_PORT, strictPort: true, host: '127.0.0.1' } });
await vite.listen();
const base = `http://127.0.0.1:${VITE_PORT}/`;

/* ------------------------------------------------------------ browser */

const browser = await chromium.launch();
const pages = []; // { file, title, size }
const assetFiles = new Map(); // absolute url -> local name
const cssRules = new Set(); // every rule seen on any page, in order (games load their own CSS)

async function context(size) {
  const ctx = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await ctx.addInitScript((l) => {
    localStorage.setItem('giru.lang', JSON.stringify(l));
  }, lang);
  return ctx;
}

async function fillProfile(page, name, avatarIndex = 0) {
  await page.fill('input[autocomplete=nickname]', name);
  const icons = page.locator('.avatar-picker__icon');
  if (await icons.count()) await icons.nth(avatarIndex % (await icons.count())).click();
}

/** Freezes the page in its current state and saves it as static HTML + PNG. */
async function capture(page, name, title, size) {
  await page.addStyleTag({
    content: FREEZE,
  });
  await page.waitForTimeout(250);

  const snap = await page.evaluate(() => {
    for (const el of document.querySelectorAll('input, textarea')) el.setAttribute('value', el.value);
    for (const el of document.querySelectorAll('input[type=checkbox]')) el.toggleAttribute('checked', el.checked);
    const css = [];
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) css.push(rule.cssText);
      } catch {
        /* cross-origin sheet */
      }
    }
    const body = document.body.cloneNode(true);
    body.querySelectorAll('script, noscript, vite-error-overlay').forEach((n) => n.remove());
    return {
      css,
      body: body.innerHTML,
      htmlLang: document.documentElement.lang,
      height: document.documentElement.scrollHeight,
    };
  });

  for (const rule of snap.css) cssRules.add(rule);
  await localizeAssets(snap.css.join('\n'), page);

  const { width } = SIZES[size] ?? { width: page.viewportSize().width };
  const file = `${name}.html`;
  const html = `<!doctype html>
<html lang="${snap.htmlLang || lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${width}">
<title>${title}</title>
<link rel="stylesheet" href="assets/styles.css">
<style>${FREEZE}</style>
</head>
<body style="width:${width}px;min-height:${SIZES[size]?.height ?? snap.height}px;margin:0">
${snap.body}
</body>
</html>
`;
  await writeFile(path.join(out, file), html);
  await page.screenshot({ path: path.join(out, 'png', `${name}.png`), fullPage: true });
  pages.push({ file, title, size, width });
  console.log('  ✓', file);
}

/** Copies the fonts the CSS points at into assets/ and rewrites the URLs. */
async function localizeAssets(css, page) {
  const urls = [...new Set([...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]))].filter((u) => !u.startsWith('data:'));
  for (const u of urls) {
    if (assetFiles.has(u)) continue;
    const abs = new URL(u, base).href;
    const local = path.basename(new URL(abs).pathname).replace(/[^\w.-]/g, '_');
    const res = await page.request.get(abs);
    if (!res.ok()) continue;
    await writeFile(path.join(out, 'assets', local), await res.body());
    assetFiles.set(u, local);
  }
}

function rewriteUrls(css) {
  return css.replace(/url\(["']?([^"')]+)["']?\)/g, (m, u) => (assetFiles.has(u) ? `url("${assetFiles.get(u)}")` : m));
}

// No animation, and sticky bars placed at the end of the page instead of
// floating mid-way in a full-length capture.
const FREEZE =
  '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' +
  '.start-bar,.sticky-cta{position:relative!important;bottom:auto!important}';

async function settle(page, ms = 1200) {
  await page.waitForTimeout(ms);
}

/* ------------------------------------------------------------ screens */

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'png'), { recursive: true });
await mkdir(path.join(out, 'assets'), { recursive: true });

for (const size of Object.keys(SIZES)) {
  console.log(`\n${size}`);
  const ctx = await context(size);
  const page = await ctx.newPage();
  const go = async (hash, ms) => {
    await page.goto(base + '#' + hash);
    await page.reload(); // fresh app state for every screen
    await settle(page, ms);
  };

  await page.goto(base);
  await settle(page, 2300);
  await capture(page, `01-intro-${size}`, 'Intro', size);

  await go('/', 300);
  await page.mouse.click(SIZES[size].width / 2, SIZES[size].height / 2); // skip the intro
  await settle(page, 1200);
  await capture(page, `02-home-${size}`, 'Home', size);

  await go('/party', 1200);
  await capture(page, `03-mode-party-${size}`, 'Room or one phone (party)', size);
  await go('/board', 1200);
  await capture(page, `04-mode-board-${size}`, 'Room or one phone (board)', size);

  await go('/solo');
  await page.locator('.game-card').first().click();
  await settle(page, 600);
  await capture(page, `05-solo-${size}`, 'Solo lobby', size);

  await go('/party/local', 800);
  for (const n of ['Hana', 'Leo', 'Mia', 'Sam']) {
    await page.locator('.name-row--draft input').type(n);
    await page.keyboard.press('Enter');
  }
  await page.locator('.game-card').first().click();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await settle(page, 600);
  await capture(page, `06-one-phone-lobby-${size}`, "One phone: who's playing", size);

  await page.locator('.start-bar--bottom .cta--primary').click();
  await settle(page, 900);
  await capture(page, `07-game-coming-soon-${size}`, 'Game: coming soon', size);

  await go('/party/room', 800);
  await fillProfile(page, 'Hana', 6);
  await capture(page, `08-host-profile-${size}`, 'Host: your profile', size);

  // A real room with three guests.
  await page.click('button[type=submit]');
  await page.waitForFunction(() => document.querySelector('.room-code__code') && !document.querySelector('.room-code-wrap.is-opening'), null, { timeout: 20000 });
  const code = (await page.textContent('.room-code__code')).trim();
  await settle(page, 600);
  await capture(page, `09-room-empty-${size}`, 'Room: waiting for players', size);

  const guests = [];
  for (const [i, n] of ['Leo', 'Mia', 'Sam'].entries()) {
    const gctx = await context(size);
    const g = await gctx.newPage();
    await g.goto(base + '#/join/' + code);
    await settle(g, 500);
    await fillProfile(g, n, i * 3 + 1);
    if (i === 0) {
      await settle(g, 300);
      await capture(g, `12-guest-profile-${size}`, 'Guest: join with code', size);
    }
    await g.click('button[type=submit]');
    await g.waitForSelector('.lobby--guest', { timeout: 20000 });
    guests.push({ g, gctx });
  }
  await settle(guests[0].g, 900);
  await capture(guests[0].g, `13-guest-waiting-${size}`, 'Guest: host is picking', size);

  await page.locator('.game-card').first().click();
  await settle(page, 1000);
  await capture(page, `10-room-lobby-${size}`, 'Room: lobby with players', size);
  await settle(guests[0].g, 600);
  await capture(guests[0].g, `14-guest-lobby-${size}`, "Guest: host's pick", size);

  await page.locator('.player-slot').nth(1).click();
  await settle(page, 700);
  await capture(page, `11-room-kick-${size}`, 'Room: remove a player', size);

  for (const { gctx } of guests) await gctx.close();

  await go('/join', 800);
  await capture(page, `15-join-code-${size}`, 'Join: enter a code', size);

  await go('/join/ZZZZ', 600);
  await fillProfile(page, 'Leo', 1);
  await page.click('button[type=submit]');
  await page.waitForSelector('.center-screen .big-emoji', { timeout: 20000 });
  await settle(page, 600);
  await capture(page, `16-join-error-${size}`, 'Join: room not found', size);

  await ctx.close();
}

// The component sheet, once at a desktop width and once on mobile.
for (const [size, viewport] of [['desktop', { width: 1200, height: 900 }], ['mobile', SIZES.mobile]]) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript((l) => localStorage.setItem('giru.lang', JSON.stringify(l)), lang);
  const page = await ctx.newPage();
  await page.goto(base + '#/design');
  await settle(page, 1500);
  SIZES[`components-${size}`] = viewport;
  await capture(page, `00-components-${size}`, 'Components', `components-${size}`);
  await ctx.close();
}

await writeFile(path.join(out, 'assets', 'styles.css'), rewriteUrls([...cssRules].join('\n')));

/* ------------------------------------------------------------ gallery */

pages.sort((a, b) => a.file.localeCompare(b.file));
const gallery = `<!doctype html>
<html><head><meta charset="utf-8"><title>Giru Gamu: Figma export</title>
<style>
body{margin:0;padding:32px;background:#111;color:#eee;font:15px/1.5 system-ui,sans-serif}
h1{margin:0 0 6px}p{margin:0 0 28px;color:#999}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:24px}
a{color:inherit;text-decoration:none}figure{margin:0}
img{width:100%;height:340px;object-fit:cover;object-position:top;border-radius:14px;background:#222;border:1px solid #333}
figcaption{margin-top:8px}small{color:#888}
</style></head><body>
<h1>Giru Gamu: Figma export</h1>
<p>Each page imports into Figma with the html.to.design plugin. Language: ${lang.toUpperCase()}. See README.md in this folder.</p>
<div class="grid">
${pages
  .map((p) => `<a href="${p.file}"><figure><img src="png/${p.file.replace('.html', '.png')}" loading="lazy" alt=""><figcaption>${p.title}<br><small>${p.file} · ${p.width}px</small></figcaption></figure></a>`)
  .join('\n')}
</div></body></html>
`;
await writeFile(path.join(out, 'index.html'), gallery);

await browser.close();
await vite.close();
peer.close?.();
console.log(`\nDone: ${pages.length} pages in design/figma-export/`);
process.exit(0);
