import { expect, test } from '@playwright/test';

test('Offline spielen nach dem ersten Laden (plattform: App-Symbol und offline)', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Service-Worker-Offline-Test nur in Chromium zuverlässig');
  await page.goto('./');
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Gomb Foci' })).toBeVisible();
  await page.getByRole('button', { name: 'Anpfiff!' }).click();
  await expect(page.locator('#cv')).toBeVisible();
  await context.setOffline(false);
});

test('Manifest für App-Symbol ist vorhanden', async ({ page }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const res = await page.request.get(new URL(href!, page.url()).toString());
  const m = await res.json();
  expect(m.name).toBe('Gomb Foci');
  expect(m.icons.length).toBeGreaterThanOrEqual(2);
});
