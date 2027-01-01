// node branding/bilder.js <Adresse der Demo> <Ausgabeordner>: echte Bilder aller Widgets aus dem Panel, leere werden als Beispiel gezeichnet.
const path = require('path'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '../tools/ui-tests/node_modules/@playwright/test'));
const [base, out, ...only] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const g = await (await b.newContext({ locale: 'de-DE', viewport: { width: 1000, height: 700 } })).newPage();
  await g.goto(base + '/settings/'); await g.waitForTimeout(3000);
  await g.addScriptTag({ path: path.join(__dirname, 'beispiele.js') });
  const bsp = await g.evaluate(() => Object.keys(BEISPIELE));
  for (const t of bsp) if (!only.length || only.includes(t)) {
    await g.evaluate((t) => { document.getElementById('bsp')?.remove(); const d = document.createElement('div'); d.id = 'bsp'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:999;padding:6px;background:#07080b;width:384px;height:231px;box-sizing:border-box'; d.append(BEISPIELE[t]); document.body.append(d); }, t);
    await g.locator('#bsp').screenshot({ path: `${out}/${t}.png` });
  }
  if (process.env.NUR_BEISPIELE) return b.close();
  await g.evaluate(() => { document.body.replaceChildren(); document.body.style.margin = 0; const f = document.createElement('iframe'); f.id = 'pf'; f.src = '../panel/?preview=1'; f.style.cssText = 'border:0;width:780px;height:360px;position:fixed;left:0;top:0;z-index:99'; window.__rdy = new Promise((r) => addEventListener('message', (e) => { if (e.data?.type === 'phonebox-preview-ready') r(); })); document.body.append(f); });
  await g.evaluate(() => window.__rdy); await g.waitForTimeout(1500);
  const types = (await g.evaluate(() => catalog.widgets.map((w) => [w.type, w.w, w.h]))).filter((t) => !bsp.includes(t[0]) && (!only.length || only.includes(t[0])));
  for (const [type, w, h] of types) {
    await g.evaluate(({ type, w, h }) => { const c = JSON.parse(JSON.stringify(cfg)), id = 'bild' + Math.random().toString(36).slice(2, 7); c.display = { ...c.display, language: 'de', theme: 'default' }; c.pages = [{ id, title: 'x', icon: '◻', widgets: [{ id: 'w' + id, type, x: 0, y: 0, w: Math.min(w, 12), h: Math.min(h, 6), options: defaultOptions(type) }] }]; document.getElementById('pf').contentWindow.postMessage({ type: 'phonebox-preview', config: c, page: 0 }, location.origin); }, { type, w, h });
    await g.waitForTimeout(1300);
    const fr = g.frames().find((f) => f.url().includes('/panel/'));
    const r = await fr.evaluate(() => { const e = [...document.querySelectorAll('.page .w')].find((x) => x.getBoundingClientRect().width > 40); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
    await g.screenshot({ path: `${out}/${type}.png`, clip: r ? { x: Math.max(0, r.x - 4), y: Math.max(0, r.y - 4), width: Math.min(776, r.w + 8), height: Math.min(356, r.h + 8) } : { x: 0, y: 0, width: 780, height: 340 } });
  }
  await b.close();
})();
