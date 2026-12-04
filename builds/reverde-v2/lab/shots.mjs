// node lab/shots.mjs WxH scene:sec ...  → lab/v/<scene>-<sec>-<W>.png
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const [W, H] = process.argv[2].split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(new URL('../index.html', import.meta.url).href);
if (process.env.CLEAN) await p.addStyleTag({ content: '.bar{display:none!important}' });
await p.waitForFunction(() => window.reverde && window.reverde.tl, null, { timeout: 240000 });
for (const a of process.argv.slice(3)) {
  const [id, sec] = a.split(':');
  await p.evaluate(([id, sec]) => { const r = window.reverde; r.goTo(r.SCENES.findIndex((s) => s.id === id)); r.tl.seek(+sec, false); r.tl.pause(); }, [id, sec]);
  await p.waitForTimeout(+(process.env.SETTLE || 3500));
  await p.screenshot({ path: new URL((process.env.OUT || "v") + `/${id}-${sec}-${W}.png`, import.meta.url).pathname.replaceAll("%20", " ") });
}
console.log(W, 'errors:', errs.length ? errs : 'none', 'total s:', await p.evaluate(() => window.reverde.SCENES.reduce((s, x) => s + x.sec, 0)));
await b.close();
