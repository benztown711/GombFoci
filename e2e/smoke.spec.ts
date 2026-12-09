import { expect, test } from '@playwright/test';
import { phase, screenPos, startGame, step } from './helpers';

test('Spiel öffnen: Startbildschirm mit Titel und Anpfiff (spieleinrichtung)', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Gomb Foci' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Anpfiff!' })).toBeVisible();
});

test('Einstellungen werden gemerkt (spieleinrichtung: Einstellungen merken)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Grün' }).first().click();
  await page.getByRole('button', { name: '10 min' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Grün (gewählt)' })).toBeVisible();
  await expect(page.getByRole('button', { name: '10 min' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('Gleiche Farbe für beide Teams ist nicht wählbar', async ({ page }) => {
  await page.goto('./');
  // Team 2 hat Blau: Blau bei Team 1 ist gesperrt
  await expect(page.locator('.swatch[data-team="0"][data-color="1"]')).toBeDisabled();
});

test('Anstoß per Touch/Maus: Aufstellen, Fertig, Schnipser per Ziehen (anstoss, schnipsen)', async ({
  page,
}) => {
  await startGame(page);
  expect(await phase(page)).toBe('kickoffSetup');
  await page.getByRole('button', { name: 'Fertig' }).click();
  expect(await phase(page)).toBe('kickoffShot');
  const kicker = await page.evaluate(() => window.__gomb.state().phase.kicker!);
  const id = `t${kicker}p1`;
  // Figur neben den Ball setzen: Tippen neben den Ball
  const target = await screenPos(page, { x: 50, y: kicker === 0 ? 82 : 68 });
  await page.mouse.click(target.x, target.y);
  // Schleuder: von der Figur weg ziehen und loslassen
  const p = await screenPos(page, id);
  const pull = await screenPos(page, { x: 50, y: kicker === 0 ? 100 : 50 });
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(pull.x, pull.y, { steps: 5 });
  await expect(page.locator('#powerVal')).not.toHaveText('0 %');
  await page.mouse.up();
  expect(await phase(page)).toBe('moving');
  await step(page, 6);
  expect(['turn', 'throw', 'celebration']).toContain(await phase(page));
});

test('Tor: Jubel erscheint und lässt sich überspringen (spielanzeige: Tor-Jubel)', async ({
  page,
}) => {
  await startGame(page);
  await page.evaluate(() => {
    const g = window.__gomb;
    g.setPhase({ name: 'turn', team: 0, t: 5, bonus: false });
    g.put('ball', 50, 25);
    g.put('t0p1', 50, 40);
    for (const id of ['t1p0', 't1p1', 't1p2']) g.put(id, 90, 140);
    g.flick('t0p1', 0, -1, 0.9);
    g.step(1.2);
  });
  await expect(page.getByText('TOR!')).toBeVisible();
  await expect(page.locator('#score')).toHaveText('1 : 0');
  await page.locator('#banner').click();
  await step(page, 0.1);
  await expect(page.locator('#banner')).toBeHidden();
  expect(await phase(page)).toBe('kickoffSetup');
});

test('Pause-Menü stoppt das Spiel (spielzeit: Pause)', async ({ page }) => {
  await startGame(page);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Weiter' })).toBeVisible();
  const clock = await page.locator('#clock').textContent();
  await step(page, 3);
  await expect(page.locator('#clock')).toHaveText(clock!);
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByRole('button', { name: 'Weiter' })).toBeHidden();
});

test('Kleinster Bildschirm: Feld, Anzeigetafel und Pause sichtbar ohne Scrollen (plattform)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await startGame(page);
  for (const sel of ['#cv', '.scoreboard', '#pauseBtn']) {
    const box = (await page.locator(sel).boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(740);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  }
  const scrollH = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(scrollH).toBeLessThanOrEqual(740);
});

test('Keine Datenübertragung während des Spiels (plattform: Kostenlos und ohne Daten)', async ({
  page,
}) => {
  await startGame(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.getByRole('button', { name: 'Fertig' }).click();
  await step(page, 20);
  expect(requests).toEqual([]);
});

test('Kraft durch Halten: ohne Ziehen lädt die Kraft und zielt auf den Ball (schnipsen)', async ({
  page,
}) => {
  await startGame(page);
  await page.evaluate(() => {
    const g = window.__gomb;
    g.setPhase({ name: 'turn', team: 0, t: 15, bonus: false });
    g.put('ball', 90, 60);
    g.put('t0p1', 90, 80);
  });
  const p = await screenPos(page, 't0p1');
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await step(page, 1.6);
  await expect(page.locator('#powerVal')).toHaveText('100 %');
  await page.mouse.up();
  expect(await phase(page)).toBe('moving');
});

test('Endbildschirm: Hauptmenü und Revanche funktionieren', async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    window.__gomb.setPhase({ name: 'ended', winner: 0 });
    window.__gomb.step(0.05);
  });
  await page.getByRole('button', { name: 'Hauptmenü' }).click();
  await expect(page.getByRole('button', { name: 'Anpfiff!' })).toBeVisible();
  await page.getByRole('button', { name: 'Anpfiff!' }).click();
  await page.evaluate(() => {
    window.__gomb.setPhase({ name: 'ended', winner: 1 });
    window.__gomb.step(0.05);
  });
  await page.getByRole('button', { name: 'Revanche' }).click();
  await expect(page.locator('#cv')).toBeVisible();
});

test('Countdown als Kreis mit Sekunden (spielzeit: Zugtimer)', async ({ page }) => {
  await startGame(page);
  await expect(page.locator('#timer svg')).toBeVisible();
  await expect(page.locator('#timer svg')).toHaveAttribute('aria-label', /Noch \d Sekunden/);
});

test('Spielende im echten Spielablauf: Hauptmenü-Knopf reagiert', async ({ page }) => {
  await page.goto('./?test&loop&seed=3');
  await page.getByRole('button', { name: 'Anpfiff!' }).click();
  await page.evaluate(() => {
    const g = window.__gomb.state() as unknown as {
      clock: number;
      clockStarted: boolean;
      score: number[];
    };
    g.clock = 0.3;
    g.clockStarted = true;
    g.score = [1, 0];
    window.__gomb.setPhase({ name: 'turn', team: 0, t: 5, bonus: false });
  });
  await expect(page.getByRole('button', { name: 'Hauptmenü' })).toBeVisible();
  await page.getByRole('button', { name: 'Hauptmenü' }).click();
  await expect(page.getByRole('button', { name: 'Anpfiff!' })).toBeVisible();
});
