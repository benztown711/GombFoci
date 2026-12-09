import { expect, test } from '@playwright/test';

test('Startseite zeigt den Titel (spieleinrichtung: Spiel öffnen)', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Gomb Foci' })).toBeVisible();
});
