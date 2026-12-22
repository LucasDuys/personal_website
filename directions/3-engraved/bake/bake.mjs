// node bake.mjs  (server on 4190 running). Writes ../assets/<fig>-{tone,edge,hair}.webp and <fig>.bin (half floats: height, soft tone) and plates.json
import { createRequire } from 'node:module'; import { homedir } from 'node:os'; import { join, dirname } from 'node:path'; import { writeFileSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(join(homedir(), 'CLAUDE-SESSIONS-2026-12-22/personal-site/tools/shot.mjs'))('playwright-core'), out = join(dirname(fileURLToPath(import.meta.url)), '../assets'), dbg = process.argv[2];
const half = (v) => { const f = new Float32Array([v]), x = new Uint32Array(f.buffer)[0], s = (x >> 16) & 0x8000; let e = ((x >> 23) & 255) - 112; const m = x & 0x7fffff; if (e <= 0) return e < -10 ? s : s | (((m | 0x800000) >> (1 - e)) >> 13); return e > 30 ? s | 0x7c00 : (s | (e << 10) | (m >> 13)) + ((m >> 12) & 1); };
const b = await chromium.launch({ executablePath: join(homedir(), 'Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'), headless: true });
try {
  const p = await b.newPage(); p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log(String(e))); await p.goto('http://127.0.0.1:4190/3-engraved/bake/'); await p.waitForFunction(() => window.bake); const meta = {};
  for (const n of ['back', 'talk', 'portrait']) {
    const t = Date.now(), r = await p.evaluate((n) => window.bake(n), n); for (const [k, q] of [['tone', 88], ['sdf', 92], ['hair', 84]]) { const f = join(out, `${n}-${k}.png`); writeFileSync(f, Buffer.from(r[k], 'base64')); execFileSync('cwebp', ['-quiet', '-m', '6', '-q', String(q), f, '-o', f.replace('.png', '.webp')]); if (dbg) execFileSync('cp', [f, dbg]); rmSync(f); }
    if (dbg) for (const k of ['field', 'height']) writeFileSync(join(dbg, `${n}-${k}.png`), Buffer.from(r[k], 'base64'));
    const fl = new Float32Array(new Uint8Array(Buffer.from(r.bin, 'base64')).buffer); writeFileSync(join(out, `${n}.bin`), Buffer.from(Uint16Array.from(fl, half).buffer)); meta[n] = { w: r.w, h: r.h, wl: r.wl, hl: r.hl, crop: r.crop }; console.log(n, Date.now() - t, 'ms', JSON.stringify(meta[n]));
  }
  writeFileSync(join(out, 'plates.json'), JSON.stringify(meta));
} finally { await b.close(); }
