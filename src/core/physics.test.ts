import { describe, expect, it } from 'vitest';
import { BALL_M, BALL_R, DT, FIELD, PIECE_M, PIECE_R } from './constants';
import { anyMoving, ballState, step, type Body } from './physics';

const piece = (id: string, x: number, y: number, team: 0 | 1 = 0): Body => ({
  id,
  kind: 'piece',
  team,
  pos: { x, y },
  vel: { x: 0, y: 0 },
  r: PIECE_R,
  m: PIECE_M,
});
const ball = (x: number, y: number): Body => ({
  id: 'ball',
  kind: 'ball',
  pos: { x, y },
  vel: { x: 0, y: 0 },
  r: BALL_R,
  m: BALL_M,
});

function run(bodies: Body[], max = 2000) {
  const contacts = [];
  for (let i = 0; i < max && anyMoving(bodies); i++) contacts.push(...step(bodies, DT));
  return contacts;
}

describe('Bewegungsphysik (schnipsen)', () => {
  it('Reibung bremst eine Figur bis zum Stillstand ab', () => {
    const p = piece('p', 50, 100);
    p.vel = { x: 0, y: -60 };
    run([p]);
    expect(anyMoving([p])).toBe(false);
    expect(p.pos.y).toBeLessThan(100);
  });

  it('Gerader Treffer: Ball rollt in Schussrichtung weiter, Figur wird langsamer', () => {
    const p = piece('p', 50, 100);
    const b = ball(50, 80);
    p.vel = { x: 0, y: -80 };
    let hit = false;
    for (let i = 0; i < 500 && !hit; i++) hit = step([p, b], DT).length > 0;
    expect(hit).toBe(true);
    expect(b.vel.y).toBeLessThan(0);
    expect(Math.abs(b.vel.x)).toBeLessThan(1e-6);
    expect(Math.abs(p.vel.y)).toBeLessThan(Math.abs(b.vel.y));
  });

  it('Schräger Treffer: Ball läuft entsprechend dem Trefferwinkel schräg weg', () => {
    const p = piece('p', 47, 100);
    const b = ball(50, 80);
    p.vel = { x: 0, y: -80 };
    run([p, b]);
    expect(b.pos.x).toBeGreaterThan(52);
  });

  it('Wiederholbarkeit: gleicher Schnipser ergibt identische Endpositionen', () => {
    const make = () => {
      const bodies = [piece('p', 46, 110), ball(50, 80), piece('q', 55, 60, 1)];
      bodies[0]!.vel = { x: 8, y: -90 };
      run(bodies);
      return bodies.map((b) => b.pos);
    };
    expect(make()).toEqual(make());
  });

  it('Pfostentreffer: Ball prallt ab', () => {
    const b = ball(40, 30);
    b.vel = { x: 0, y: -100 };
    run([b]);
    expect(b.pos.y).toBeGreaterThan(FIELD.top);
  });
});

describe('ballState (zugregeln: Torerkennung)', () => {
  it('Ball vollständig hinter der Linie im Tor zählt als Tor', () => {
    expect(ballState({ x: 50, y: FIELD.top - BALL_R - 0.1 })).toEqual({ kind: 'goal', goalOf: 1 });
    expect(ballState({ x: 50, y: FIELD.bottom + BALL_R + 0.1 })).toEqual({
      kind: 'goal',
      goalOf: 0,
    });
  });
  it('Ball auf der Linie: kein Tor', () => {
    expect(ballState({ x: 50, y: FIELD.top })).toEqual({ kind: 'in' });
  });
  it('Seitenaus erst, wenn der Ball die Linie vollständig überquert hat', () => {
    expect(ballState({ x: FIELD.left - BALL_R + 0.1, y: 70 }).kind).toBe('in');
    expect(ballState({ x: FIELD.left - BALL_R - 0.1, y: 70 }).kind).toBe('out');
  });
});
