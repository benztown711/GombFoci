import {
  BALL_R,
  DECEL_BALL,
  DECEL_PIECE,
  FIELD,
  GOAL,
  POST_R,
  RESTITUTION,
  RESTITUTION_STATIC,
  REST_SPEED,
} from './constants';
import { add, dot, len, scale, sub, type Vec } from './vec';

export type Team = 0 | 1;

export interface Body {
  id: string;
  kind: 'piece' | 'ball';
  team?: Team;
  keeper?: boolean;
  pos: Vec;
  vel: Vec;
  r: number;
  m: number;
  /** ausgeblendet (z. B. beim Elfmeter) */
  hidden?: boolean;
}

export interface Contact {
  a: string;
  b: string;
}

interface Segment {
  a: Vec;
  b: Vec;
}

/** Torpfosten als feste Kreise */
export const POSTS: Vec[] = [
  { x: GOAL.left, y: FIELD.top },
  { x: GOAL.right, y: FIELD.top },
  { x: GOAL.left, y: FIELD.bottom },
  { x: GOAL.right, y: FIELD.bottom },
];

/** Tornetze als feste Linien */
export const NETS: Segment[] = [
  { a: { x: GOAL.left, y: FIELD.top }, b: { x: GOAL.left, y: FIELD.top - GOAL.depth } },
  {
    a: { x: GOAL.left, y: FIELD.top - GOAL.depth },
    b: { x: GOAL.right, y: FIELD.top - GOAL.depth },
  },
  { a: { x: GOAL.right, y: FIELD.top - GOAL.depth }, b: { x: GOAL.right, y: FIELD.top } },
  { a: { x: GOAL.left, y: FIELD.bottom }, b: { x: GOAL.left, y: FIELD.bottom + GOAL.depth } },
  {
    a: { x: GOAL.left, y: FIELD.bottom + GOAL.depth },
    b: { x: GOAL.right, y: FIELD.bottom + GOAL.depth },
  },
  { a: { x: GOAL.right, y: FIELD.bottom + GOAL.depth }, b: { x: GOAL.right, y: FIELD.bottom } },
];

export function isMoving(b: Body): boolean {
  return b.vel.x !== 0 || b.vel.y !== 0;
}

export function anyMoving(bodies: Body[]): boolean {
  return bodies.some((b) => !b.hidden && isMoving(b));
}

function bounceStatic(b: Body, normal: Vec, overlap: number): void {
  b.pos = add(b.pos, scale(normal, overlap));
  const vn = dot(b.vel, normal);
  if (vn < 0) b.vel = sub(b.vel, scale(normal, (1 + RESTITUTION_STATIC) * vn));
}

/**
 * Ein fester Zeitschritt. Gibt neu entstandene Kontakte zwischen Körpern in
 * Reihenfolge zurück (für die Ball-zuerst-Regel).
 */
export function step(bodies: Body[], dt: number): Contact[] {
  const active = bodies.filter((b) => !b.hidden);
  const contacts: Contact[] = [];

  for (const b of active) {
    const speed = len(b.vel);
    if (speed === 0) continue;
    const decel = b.kind === 'ball' ? DECEL_BALL : DECEL_PIECE;
    const ns = speed - decel * dt;
    if (ns <= REST_SPEED) {
      b.vel = { x: 0, y: 0 };
    } else {
      b.vel = scale(b.vel, ns / speed);
      b.pos = add(b.pos, scale(b.vel, dt));
    }
  }

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i]!;
      const b = active[j]!;
      const d = sub(b.pos, a.pos);
      const dl = len(d);
      const minD = a.r + b.r;
      if (dl >= minD || dl === 0) continue;
      const n = scale(d, 1 / dl);
      const ima = 1 / a.m;
      const imb = 1 / b.m;
      const overlap = minD - dl;
      a.pos = sub(a.pos, scale(n, (overlap * ima) / (ima + imb)));
      b.pos = add(b.pos, scale(n, (overlap * imb) / (ima + imb)));
      const vrel = dot(sub(b.vel, a.vel), n);
      if (vrel < 0) {
        const jImp = (-(1 + RESTITUTION) * vrel) / (ima + imb);
        a.vel = sub(a.vel, scale(n, jImp * ima));
        b.vel = add(b.vel, scale(n, jImp * imb));
        contacts.push({ a: a.id, b: b.id });
      }
    }
  }

  for (const b of active) {
    for (const p of POSTS) {
      const d = sub(b.pos, p);
      const dl = len(d);
      const minD = b.r + POST_R;
      if (dl < minD && dl > 0) bounceStatic(b, scale(d, 1 / dl), minD - dl);
    }
    for (const s of NETS) {
      const ab = sub(s.b, s.a);
      const t = Math.max(0, Math.min(1, dot(sub(b.pos, s.a), ab) / dot(ab, ab)));
      const closest = add(s.a, scale(ab, t));
      const d = sub(b.pos, closest);
      const dl = len(d);
      if (dl < b.r && dl > 0) bounceStatic(b, scale(d, 1 / dl), b.r - dl);
    }
  }

  return contacts;
}

export type BallState = { kind: 'in' } | { kind: 'goal'; goalOf: Team } | { kind: 'out'; at: Vec };

/**
 * Wo ist der Ball? Team 0 verteidigt das untere Tor (y = FIELD.bottom),
 * Team 1 das obere.
 */
export function ballState(pos: Vec, r = BALL_R): BallState {
  const inMouth = pos.x > GOAL.left && pos.x < GOAL.right;
  if (pos.y + r < FIELD.top)
    return inMouth ? { kind: 'goal', goalOf: 1 } : { kind: 'out', at: pos };
  if (pos.y - r > FIELD.bottom)
    return inMouth ? { kind: 'goal', goalOf: 0 } : { kind: 'out', at: pos };
  if (pos.x + r < FIELD.left || pos.x - r > FIELD.right) return { kind: 'out', at: pos };
  return { kind: 'in' };
}
