import { describe, expect, it } from 'vitest';
import { computeView, toScreen, toWorld } from './view';

describe('View (spielfeld: Ausrichtung nach Bildschirm)', () => {
  it('Hochformat: Feld senkrecht, Querformat: Feld waagerecht', () => {
    expect(computeView(390, 700).landscape).toBe(false);
    expect(computeView(844, 390).landscape).toBe(true);
  });
  it('Umrechnung hin und zurück ist verlustfrei', () => {
    for (const [w, h] of [
      [390, 700],
      [844, 390],
    ] as const) {
      const v = computeView(w, h);
      const p = { x: 23, y: 117 };
      const back = toWorld(v, toScreen(v, p));
      expect(back.x).toBeCloseTo(p.x, 9);
      expect(back.y).toBeCloseTo(p.y, 9);
    }
  });
  it('Querformat: Heim-Tor (unten) liegt rechts', () => {
    const v = computeView(844, 390);
    expect(toScreen(v, { x: 50, y: 142 }).x).toBeGreaterThan(toScreen(v, { x: 50, y: 8 }).x);
  });
});
