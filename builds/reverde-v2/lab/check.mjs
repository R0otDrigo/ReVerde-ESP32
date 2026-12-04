// Offline smoke test: opens index.html from disk with the network off, checks keys, notes, autoplay, console.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, offline: true });
const p = await ctx.newPage(); const errs = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 160)); });
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
await p.goto(new URL('../index.html', import.meta.url).href);
await p.waitForFunction(() => window.reverde && window.reverde.tl, null, { timeout: 60000 });
await p.evaluate(() => { const r = window.reverde; r.goTo(2); r.tl.pause(); r.tl.seek(14.2, false); });
await p.waitForTimeout(6000); await p.screenshot({ path: new URL('fm/kit-14.2.png', import.meta.url).pathname.replaceAll("%20", " ") });
await p.keyboard.press('Home'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
console.log('keys →', await p.evaluate(() => window.reverde.cur));
await p.keyboard.press('n'); console.log('notes open', await p.evaluate(() => !document.getElementById('notes').hidden));
console.log('total s', await p.evaluate(() => window.reverde.SCENES.reduce((s, x) => s + x.sec, 0)));
console.log('errors/warnings:', errs.length ? errs : 'none');
await b.close();
