import { DT } from './constants';
import {
  createGame,
  getBall,
  getPiece,
  tick,
  type GameState,
  type Settings,
  type Team,
} from './game';
import type { Vec } from './vec';

/** Testhilfen: Spiel in definierte Lage bringen */
export function newGame(settings?: Partial<Settings>, seed = 1): GameState {
  return createGame({ formation: '2+1', matchSeconds: 300, turnSeconds: 5, ...settings }, seed);
}

export function afterCoinToss(s: GameState): GameState {
  while (s.phase.name === 'coinToss') tick(s, DT);
  return s;
}

/** Spiel direkt in einen normalen Zug versetzen, alle Figuren weit weg vom Geschehen. */
export function turnSituation(team: Team, s = afterCoinToss(newGame())): GameState {
  s.clockStarted = true;
  s.phase = { name: 'turn', team, t: s.settings.turnSeconds, bonus: false };
  s.events = [];
  return s;
}

export function put(s: GameState, id: string, pos: Vec): void {
  const b = id === 'ball' ? getBall(s) : getPiece(s, id)!;
  b.pos = { ...pos };
  b.vel = { x: 0, y: 0 };
}

/** Alle Figuren in die Ecken parken, damit Testszenen ungestört sind */
export function clearField(s: GameState): void {
  let i = 0;
  for (const b of s.bodies) {
    if (b.kind !== 'piece') continue;
    b.pos = { x: 8 + (i % 2) * 84, y: 12 + Math.floor(i / 2) * 10 };
    b.vel = { x: 0, y: 0 };
    i++;
  }
}

export function runWhileMoving(s: GameState, maxSeconds = 30): void {
  let t = 0;
  while ((s.phase.name === 'moving' || s.phase.name === 'throwFlight') && t < maxSeconds) {
    tick(s, DT);
    t += DT;
  }
}

export function run(s: GameState, seconds: number): void {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) tick(s, DT);
}
