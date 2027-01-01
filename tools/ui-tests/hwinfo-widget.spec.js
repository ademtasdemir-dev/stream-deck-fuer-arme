// PC-Wert und PC-Werte (HWiNFO): Zahlen, Warnfarben, Erklärung, fertige Seiten und der automatische Wechsel.
const { test, expect } = require('@playwright/test');
const templates = require('../../agent/PhoneBox.Agent/templates.json').filter((t) => t.id.startsWith('hw-'));
test.use({ locale: 'de-DE', viewport: { width: 915, height: 412 } });

const cells = (o = {}) => ({ source: 'memory', running: true, front: 'chrome', game: 'cod.exe', at: 1, names: { fan1: 'Gehäuse3' }, values: { cpuT: [61.4, '°C', 78], gpuL: [20, '%', 99], vramF: [14129.33, 'MB', 15000], fan1: [900, 'RPM', 1000], cpuD: [0, 'Yes/No', 0], ssdR: [12, 'MB/s', 20], v12: [11.9, 'V', 12], netD: [8400, 'KB/s', 9000], fps1: [118, 'FPS', 150], tCL: [18, 'T', 18], tRCD: [22, 'T', 22], tRP: [22, 'T', 22], tRAS: [42, 'T', 42], claude5: [1840000, 'tok', null], ...o.values }, ...o.top });
async function open(page, pages, answer) {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([pages, answer]) => {
    window.hwAnswer = answer;
    localStorage.setItem('pb-demo-config', JSON.stringify({ display: { language: 'de', theme: 'default', idleReturnSec: 0 }, pages }));
  }, [pages, answer]);
  await page.goto('/panel/');
  if (answer) await page.evaluate(() => { const f = window.fetch; window.fetch = (u, o) => (String(u?.url || u).includes('/api/hwinfo') ? ((window.hwAsked ??= []).push(String(u?.url || u)), Promise.resolve(Response.json(window.hwAnswer))) : f(u, o)); });
  return errors;
}
const tiles = (...ids) => [{ id: 'p', title: 'P', enabled: true, widgets: ids.map((s, i) => ({ id: 'w' + i, type: 'hwtile', x: (i % 4) * 3, y: Math.floor(i / 4) * 2, w: 3, h: 2, options: typeof s === 'string' ? { sensor: s } : s })) }];

test('Zahlen und Einheiten stehen so da, wie man sie liest', async ({ page }) => {
  const errors = await open(page, tiles('cpuT', 'vramF', 'fan1', 'cpuD', 'v12', 'netD', 'ramMain', 'claude5'), cells());
  const w = page.locator('.w-hwtile');
  for (const [i, label, value] of [[0, 'CPU Temperatur', '61°C'], [1, 'VRAM frei', '13,8GB'], [2, 'Gehäuse3', '900RPM'], [3, 'CPU gedrosselt?', 'Nein'], [4, 'Netzteil 12 V', '11,90V'], [5, 'Download', '8,4MB/s'], [6, 'RAM Timings', '18-22-22-42'], [7, 'Claude Code 5 Std.', '1,84Mio. Tokens']]) {
    await expect(w.nth(i).locator('.t-label')).toHaveText(label);
    await expect(w.nth(i).locator('.t-val')).toHaveText(value, { timeout: 8000 });
  }
  expect((await page.evaluate(() => window.hwAsked)).at(-1)).toContain('claude=true');
  expect(errors).toEqual([]);
});

test('rot über der Grenze, bei Minus darunter, und eine eigene Grenze geht vor', async ({ page }) => {
  await open(page, tiles('cpuT', 'fps1', 'v12', { sensor: 'gpuL', warn: 15 }, { sensor: 'gpuL', warn: '' }), cells({ values: { cpuT: [97, '°C', 99], fps: [160, 'FPS', 200], fps1: [41, 'FPS', 80], v12: [11.2, 'V', 12] } }));
  const w = page.locator('.w-hwtile');
  for (const i of [0, 1, 2, 3]) await expect(w.nth(i)).toHaveClass(/hw-bad/, { timeout: 8000 });
  await expect(w.nth(4)).not.toHaveClass(/hw-bad|hw-warn/);
});

test('ohne HWiNFO sagt die Kachel, was zu tun ist', async ({ page }) => {
  await open(page, tiles('cpuT'), { source: null, running: true, front: null, values: {}, names: {} });
  await expect(page.locator('.w-hwtile .t-sub')).toContainText('Shared Memory Support', { timeout: 8000 });
  await page.evaluate(() => { window.hwAnswer = { ...window.hwAnswer, running: false }; });
  await expect(page.locator('.w-hwtile .t-sub')).toHaveText('HWiNFO starten', { timeout: 8000 });
});

test('Antippen erklärt den Wert, ein zweites Antippen schließt', async ({ page }) => {
  const errors = await open(page, tiles('cpuT'), cells());
  await expect(page.locator('.w-hwtile .t-val')).toHaveText('61°C', { timeout: 8000 });
  await page.locator('.w-hwtile').click();
  await expect(page.locator('.hw-card')).toContainText('So heiß ist der Prozessor');
  await expect(page.locator('.hw-facts')).toContainText('78 °C');
  await page.locator('.hw-sheet').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('.hw-sheet')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('„Jetzt“ zeigt Gaming, KI, Video oder Alltag passend zum Programm vorne', async ({ page }) => {
  await open(page, [{ id: 'p', title: 'P', enabled: true, widgets: templates[0].widgets.map((w, i) => ({ id: 'n' + i, options: {}, ...w })) }], cells());
  const title = page.locator('.w-hwboard .w-title span').first();
  await expect(title).toHaveText('Jetzt: Alltag');
  for (const [front, name, load] of [['cod', 'Gaming', 20], ['Claude', 'KI + Coding', 20], ['obs64', 'Video', 20], ['chrome', 'Alltag', 20], ['chrome', 'KI + Coding', 90]]) {
    await page.evaluate(([f, l]) => { window.hwAnswer = { ...window.hwAnswer, front: f, values: { ...window.hwAnswer.values, gpuL: [l, '%', 99] } }; }, [front, load]);
    await expect(title).toHaveText('Jetzt: ' + name, { timeout: 12000 });
  }
  await expect(page.locator('.hw-k')).toHaveCount(14);
});

for (const [name, size] of [['quer', { width: 915, height: 412 }], ['kleines Handy', { width: 640, height: 320 }], ['hochkant', { width: 412, height: 915 }], ['Tablet', { width: 1280, height: 800 }]])
  test(`alle fertigen Seiten passen, ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await open(page, templates.map((t) => ({ id: t.id, title: t.title, icon: t.icon, enabled: true, widgets: t.widgets.map((w, i) => ({ id: t.id + i, options: {}, ...w })) })));
    expect(templates).toHaveLength(12);
    for (let i = 0; i < 12; i++) {
      await page.evaluate((i) => { const g = document.getElementById('pager'); g.scrollLeft = i * g.clientWidth; }, i);
      await expect.poll(() => page.evaluate((i) => [...document.querySelectorAll('.page')][i].querySelectorAll('.hw-tile .t-val b').length, i)).toBeGreaterThan(6);
      await expect.poll(() => page.evaluate((i) => [...[...document.querySelectorAll('.page')][i].querySelectorAll('.hw-tile')].filter((t) => t.querySelector('.t-val b').textContent === '—').map((t) => t.textContent), i), { timeout: 9000 }).toEqual([]);
      const cut = await page.evaluate((i) => [...[...document.querySelectorAll('.page')][i].querySelectorAll('.hw-tile')].flatMap((t) => {
        const box = t.getBoundingClientRect(), v = t.querySelector('.t-val'), r = document.createRange(); r.selectNodeContents(v);
        const q = r.getBoundingClientRect(), bar = t.querySelector('.hw-balken')?.getBoundingClientRect(), bad = [];
        if (q.right > box.right + 1 || q.bottom > box.bottom + 1) bad.push('Zahl abgeschnitten: ' + t.textContent);
        if (bar && q.bottom > bar.top + 2) bad.push('Balken über der Zahl: ' + t.textContent);
        const l = t.querySelector('.t-label'); if (l.scrollWidth > l.clientWidth + 1) bad.push('Titel gekürzt: ' + t.textContent);
        return bad;
      }), i);
      expect(cut, templates[i].id).toEqual([]);
    }
    expect(errors).toEqual([]);
  });

test('die Kacheln laufen in jedem Design ohne Fehler, mit Kurve', async ({ page }) => {
  test.setTimeout(240000);
  await page.goto('/settings/');
  await page.waitForFunction(() => cfg !== null && document.querySelector('[data-bind="display.theme"]')?.options.length > 3);
  const ids = await page.evaluate(() => [...document.querySelector('[data-bind="display.theme"]').options].map((o) => o.value));
  expect(ids.length).toBeGreaterThan(8);
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((a) => { window.hwAnswer = a; }, cells());
  for (const theme of ids) {
    await page.evaluate(([theme, pages]) => localStorage.setItem('pb-demo-config', JSON.stringify({ display: { language: 'de', theme, idleReturnSec: 0 }, pages })), [theme, tiles('cpuT', 'gpuL', 'fps1', 'ssdR', 'ramP', 'gpuH')]);
    await page.goto('/panel/');
    await expect(page.locator('.w-hwtile .t-val').first()).not.toHaveText('—', { timeout: 9000 });
    await page.waitForTimeout(2600); // zweite Messung: ab da wird die Kurve gezeichnet
    expect(errors, theme).toEqual([]);
    await expect(page.locator('body'), theme).not.toContainText('SyntaxError');
  }
});
