// Die neue Oberfläche (studio.css, studio.js): Reiter, Bilder, Live-Bild, Hinzufügen und Speichern.
const { test, expect } = require('@playwright/test');
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 1500, height: 950 }, locale: 'de-DE' });

async function open(page) {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/settings/'); await expect(page.locator('#canvas .wb').first()).toBeVisible();
  return errors;
}

test('alle Reiter öffnen sich ohne Fehler und ohne Seitwärts-Scrollen', async ({ page }) => {
  const errors = await open(page);
  for (const name of ['Tasten', 'Automatik', 'Anzeige', 'Inhalte', 'Verbindungen', 'KI', 'Einstellungen', 'Belegung']) {
    await page.locator('#stTabs a', { hasText: new RegExp(`^${name}$`) }).click();
    await expect(page.locator('#stTabs a.on')).toHaveText(name);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('jede Einstellung hat Überschrift, Symbol und Erklärung', async ({ page }) => {
  const errors = await open(page);
  const routes = await page.evaluate(() => [...document.querySelectorAll('#nav a[data-slug]:not(.idx-off)')].map((a) => a.getAttribute('href')));
  expect(routes.length).toBeGreaterThan(45);
  for (const r of routes) {
    await page.evaluate((x) => { location.hash = x; }, r);
    await expect(page.locator('#nav a.on')).toHaveAttribute('href', r);
    expect((await page.locator('#stKopf h2').textContent()).length, r).toBeGreaterThan(1);
    expect((await page.locator('#stKopf p').textContent()).length, r).toBeGreaterThan(5);
    await expect(page.locator('#general .card:visible'), r).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test('jedes Widget hat ein Bild, eine Erklärung und den Text zum Antippen', async ({ page, request, baseURL }) => {
  await open(page);
  const list = await page.evaluate(() => [...document.querySelectorAll('.pal')].map((p) => [p.dataset.type, p.querySelector('.st-bild img')?.getAttribute('src'), p.querySelectorAll('small').length, p.querySelector('.st-tap')?.textContent]));
  const types = await page.evaluate(() => catalog.widgets.map((w) => w.type));
  expect(new Set(list.map((x) => x[0])).size).toBe(types.length);
  for (const [type, src, n, tap] of list) { expect(src, type).toBeTruthy(); expect(n, type).toBeGreaterThan(1); expect(tap, type).toBeTruthy(); }
  for (const type of types) expect((await request.get(new URL(`/panel/bilder/${type}.webp`, baseURL).href)).status(), type).toBe(200);
});

test('Widget hinzufügen, Live-Bild sehen, ändern und speichern', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#pageTabs .btn', { hasText: 'Neue Seite' }).click();
  await page.locator('.modal .tpl').first().click();
  const before = await page.locator('#canvas .wb').count();
  await page.locator('#palSearch').fill('Zähler');
  await page.locator('.pal[data-type="counter"]').first().click();
  await expect(page.locator('#canvas .wb')).toHaveCount(before + 1);
  await expect(page.locator('#inspector h3')).toContainText('Zähler');
  await expect(page.locator('#stInfo')).toContainText('Das passiert beim Antippen');
  const live = page.frameLocator('#stInfo iframe');
  await expect(live.locator('.w-counter')).toBeVisible();
  await expect(page.locator('#stFuss')).toHaveClass(/offen/);
  await expect(page.locator('#save')).toBeEnabled();
  await page.locator('#save').click();
  await expect(page.locator('#stFuss .st-stand')).toHaveText('Alles gespeichert.');
  expect(errors).toEqual([]);
});

test('Seite kopieren und löschen über die Knöpfe neben dem Namen', async ({ page }) => {
  await open(page); page.on('dialog', (d) => d.accept());
  const n = await page.locator('.ptab').count();
  await page.getByRole('button', { name: 'Seite kopieren' }).first().click(); await expect(page.locator('.ptab')).toHaveCount(n + 1);
  await page.locator('#peHead .pe-bar [title="Seite löschen"]').click(); await expect(page.locator('.ptab')).toHaveCount(n);
});

test('englische Oberfläche bleibt benutzbar', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ locale: 'en-US', baseURL, storageState: { cookies: [], origins: [] }, viewport: { width: 1500, height: 950 } })).newPage();
  await open(page); await expect(page.locator('#stTabs a.on')).toHaveText('Layout'); await expect(page.locator('.pal').first()).toBeVisible();
});

test('deutsche Texte aus katalog-de.txt kommen in der Oberfläche an', async ({ page }) => {
  await page.goto('/settings/#pages');
  await page.waitForFunction(() => cfg !== null);
  const t = await page.evaluate(() => { const o = [...document.querySelectorAll('*')].filter((e) => !e.children.length && e.tagName !== 'SCRIPT' && e.tagName !== 'STYLE').map((e) => e.textContent); return o.filter((x) => /Antigravitation|Resonanzboden|Second Hand|Spurweite|Auf der Luft|nach Preis/.test(x)); });
  expect(t).toEqual([]);
});

test('PC-Wert: Auswahl mit Suche und Erklärung, ein eigener Sensor wird gespeichert', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pb-demo-config', JSON.stringify({ display: { language: 'de' }, pages: [{ id: 'a', title: 'A', enabled: true, widgets: [{ id: 'w', type: 'hwtile', x: 0, y: 0, w: 4, h: 3, options: {} }] }] })));
  const errors = await open(page);
  await page.locator('#canvas .wb').first().click();
  const select = page.locator('#inspector select').filter({ has: page.locator('option[value="gpuH"]') });
  await expect(select).toHaveValue('cpuT');
  await expect(page.locator('#inspector')).toContainText('So heiß ist der Prozessor');
  await page.locator('#inspector input[type="search"]').fill('hotspot');
  await select.selectOption('gpuH');
  await expect(page.locator('#inspector')).toContainText('Die heißeste Stelle im Grafikchip');
  await page.locator('#inspector input[type="search"]').fill('vccsa');
  await select.selectOption('#100/1');
  expect(await page.evaluate(() => cfg.pages[0].widgets[0].options.sensor)).toBe('#100/1');
  expect(errors).toEqual([]);
});
