// Joins lab/pdf/*.png (in presentation order) into one 16:9 PDF: node lab/pdf.mjs out.pdf
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const dir = new URL('pdf/', import.meta.url).pathname.replaceAll('%20', ' ');
const order = 'inicio problema kit conectar escaneo medir datos hacer mercurio tiempo existe negocio costos impacto evidencia equipo cierre-4 cierre-20'.split(' ');
const files = order.map((k) => require_(k));
function require_(k) { const f = readFileSync; const { readdirSync } = createRequire(import.meta.url)('node:fs'); const n = readdirSync(dir).find((x) => x.startsWith(k + (k.includes('-') ? '' : '-'))); if (!n) throw new Error('missing ' + k); return dir + n; }
const html = '<style>@page{size:1920px 1080px;margin:0}body{margin:0}img{display:block;width:1920px;height:1080px;break-after:page}</style>' +
  files.map((f) => `<img src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('');
const b = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome' });
const p = await b.newPage(); await p.setContent(html);
await p.pdf({ path: process.argv[2], width: '1920px', height: '1080px', printBackground: true });
console.log(files.length, 'pages'); await b.close();
