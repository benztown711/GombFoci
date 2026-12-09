import type { Page } from '@playwright/test';

type Api = {
  state: () => { phase: { name: string; kicker?: number; team?: number }; score: [number, number] };
  step: (s: number) => void;
  confirm: () => boolean;
  phase: () => string;
  flick: (id: string, dx: number, dy: number, p: number) => boolean;
  screenPos: (idOrPoint: string | { x: number; y: number }) => { x: number; y: number };
  put: (id: string, x: number, y: number) => void;
  setPhase: (ph: unknown) => void;
};
declare global {
  interface Window {
    __gomb: Api;
  }
}

export async function startGame(page: Page, seed = 3): Promise<void> {
  await page.goto(`./?test&seed=${seed}`);
  await page.getByRole('button', { name: 'Anpfiff!' }).click();
  await page.evaluate(() => window.__gomb.step(2.1));
}

export const phase = (page: Page) => page.evaluate(() => window.__gomb.phase());
export const step = (page: Page, s: number) => page.evaluate((x) => window.__gomb.step(x), s);
export const screenPos = (page: Page, idOrPoint: string | { x: number; y: number }) =>
  page.evaluate((x) => window.__gomb.screenPos(x), idOrPoint);
