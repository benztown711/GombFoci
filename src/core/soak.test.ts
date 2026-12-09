import { describe, expect, it } from 'vitest';
import { DT } from './constants';
import {
  activeTeam,
  confirmSetup,
  createGame,
  flick,
  getBall,
  throwBall,
  tick,
  type GameState,
} from './game';
import { createRng } from './rng';
import { dist, sub } from './vec';

/** Einfacher Zufallsspieler, der ganze Spiele durchspielt (Integrationstest gegen Hänger) */
function act(s: GameState, rnd: () => number): void {
  const ph = s.phase;
  if (ph.name === 'kickoffSetup' || ph.name === 'penaltyKeeper') {
    if (rnd() < 0.5) confirmSetup(s);
    return;
  }
  if (ph.name === 'throw') {
    const goalY = ph.team === 0 ? 20 : 130;
    throwBall(s, { x: 30 + rnd() * 40, y: goalY + (rnd() - 0.5) * 60 });
    return;
  }
  if (ph.name === 'turn' || ph.name === 'kickoffShot' || ph.name === 'penaltyShot') {
    if (rnd() < 0.3) return; // manchmal zögern
    const team = activeTeam(s)!;
    const ball = getBall(s).pos;
    const own = s.bodies
      .filter((b) => b.kind === 'piece' && b.team === team && !b.hidden)
      .sort((a, b) => dist(a.pos, ball) - dist(b.pos, ball));
    const p = own[0]!;
    const dir = sub(ball, p.pos);
    flick(
      s,
      p.id,
      { x: dir.x + (rnd() - 0.5) * 8, y: dir.y + (rnd() - 0.5) * 8 },
      0.3 + rnd() * 0.7,
    );
  }
}

describe('Gesamtablauf (Zufallsspiele)', () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    it(`Spiel mit Seed ${seed} endet regulär ohne Hänger`, () => {
      const s = createGame(
        { formation: seed % 2 ? '2+1' : '4+1', matchSeconds: 120, turnSeconds: 5 },
        seed,
      );
      const rnd = createRng(seed * 77);
      let t = 0;
      let lastPhaseChange = 0;
      let lastPhase = '';
      while (s.phase.name !== 'ended' && t < 3600) {
        if (Math.round(t / DT) % 30 === 0) act(s, rnd);
        tick(s, DT);
        t += DT;
        const key = s.phase.name;
        if (key !== lastPhase) {
          lastPhase = key;
          lastPhaseChange = t;
        }
        expect(t - lastPhaseChange).toBeLessThan(60);
        for (const b of s.bodies) {
          expect(Number.isFinite(b.pos.x) && Number.isFinite(b.pos.y)).toBe(true);
        }
      }
      expect(s.phase.name).toBe('ended');
      if (s.phase.name === 'ended') expect(s.phase.winner).not.toBeNull();
    });
  }
});
