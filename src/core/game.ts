/**
 * Gomb Foci Spiellogik als reine Zustandsmaschine.
 * Keine Abhängigkeit zu Bildschirm, Uhrzeit oder Math.random:
 * Zeit kommt über tick(), Zufall aus dem Seed. Dadurch vollständig testbar,
 * und ein späterer Computergegner nutzt dieselben Befehle.
 *
 * Team 0 (Heim) verteidigt das untere Tor (y groß) und spielt nach oben,
 * Team 1 (Gast) verteidigt das obere Tor.
 */
import {
  BALL_M,
  BALL_R,
  BOX,
  CELEBRATION_S,
  CENTER,
  CENTER_CIRCLE_R,
  COIN_TOSS_S,
  DT,
  FIELD,
  FOULS_FOR_PENALTY,
  GOAL,
  KICKOFF_S,
  MAX_FLICK_SPEED,
  MAX_THROW_DIST,
  MIN_FLICK_POWER,
  PENALTY_DIST,
  PENALTY_S,
  PIECE_M,
  PIECE_R,
  SETUP_S,
  SHOOTOUT_ROUNDS,
  THROW_FLIGHT_S,
} from './constants';
import { anyMoving, ballState, step, type Body, type Team } from './physics';
import { createRng } from './rng';
import { add, clamp, dist, len, norm, scale, sub, v, type Vec } from './vec';

/** Mindestabstand des ruhenden Balls zu den Linien: eine Figurenbreite */
export const EDGE_MARGIN = PIECE_R * 2;

export type { Team } from './physics';
export type Formation = '1+1' | '2+1' | '3+1' | '4+1';
export type ThrowKind = 'einwurf' | 'ecke' | 'abstoss';
export type PenaltyMode = 'foul' | 'shootout';

export interface Settings {
  formation: Formation;
  matchSeconds: number;
  turnSeconds: number;
}

export const DEFAULT_SETTINGS: Settings = { formation: '2+1', matchSeconds: 300, turnSeconds: 5 };

interface MoveCtx {
  kind: 'flick' | 'throw' | 'penalty';
  team: Team;
  pieceId?: string;
  firstContact: 'ball' | 'own' | 'opp' | null;
  /** hat die geschnippte Figur den Ball irgendwann berührt? */
  touchedBall: boolean;
  goalOf: Team | null;
  penaltyMode?: PenaltyMode;
}

export type Phase =
  | { name: 'coinToss'; t: number; kicker: Team }
  | { name: 'kickoffSetup'; kicker: Team; t: number }
  | { name: 'kickoffShot'; kicker: Team; t: number }
  | { name: 'turn'; team: Team; t: number; bonus: boolean }
  | { name: 'throw'; team: Team; kind: ThrowKind; from: Vec; at: Vec; t: number }
  | { name: 'throwFlight'; team: Team; from: Vec; landing: Vec; rollVel: Vec; t: number }
  | { name: 'moving'; ctx: MoveCtx }
  | { name: 'celebration'; scorer: Team; t: number; then: 'kickoff' | 'end'; kicker: Team }
  | { name: 'penaltyKeeper'; shooter: Team; mode: PenaltyMode; t: number }
  | { name: 'penaltyShot'; shooter: Team; mode: PenaltyMode; t: number }
  | { name: 'ended'; winner: Team | null };

export type GameEvent =
  | { type: 'coinToss'; kicker: Team }
  | { type: 'kickoff'; kicker: Team }
  | { type: 'foul'; team: Team; count: number }
  | { type: 'penalty'; shooter: Team; mode: PenaltyMode }
  | { type: 'penaltyResult'; shooter: Team; scored: boolean; mode: PenaltyMode }
  | { type: 'goal'; scorer: Team }
  | { type: 'noGoal'; reason: 'foul' | 'throw' }
  | { type: 'throw'; team: Team; kind: ThrowKind }
  | { type: 'timeout'; team: Team }
  | { type: 'turn'; team: Team }
  | { type: 'collision'; speed: number }
  | { type: 'flick'; team: Team }
  | { type: 'timeUp' }
  | { type: 'shootoutStart' }
  | { type: 'ballNudged' }
  | { type: 'end'; winner: Team | null };

export interface GameState {
  settings: Settings;
  bodies: Body[];
  score: [number, number];
  fouls: [number, number];
  clock: number;
  clockStarted: boolean;
  timeUp: boolean;
  paused: boolean;
  phase: Phase;
  lastTouch: Team | null;
  firstKicker: Team;
  shootout: { shots: [boolean[], boolean[]]; next: Team } | null;
  saved: { id: string; pos: Vec }[] | null;
  events: GameEvent[];
  acc: number;
  rng: () => number;
}

const other = (t: Team): Team => (t === 0 ? 1 : 0);

// ---------- Aufstellung ----------

const FORMATIONS: Record<Formation, Vec[]> = {
  '1+1': [v(50, 100)],
  '2+1': [v(35, 100), v(65, 100)],
  '3+1': [v(30, 108), v(70, 108), v(50, 93)],
  '4+1': [v(28, 112), v(72, 112), v(36, 93), v(64, 93)],
};
const KEEPER_POS = v(50, 134);

/** Grundaufstellung (spielfeld: Grundaufstellung). Team 1 gespiegelt. */
export function basePositions(formation: Formation, team: Team): Vec[] {
  const own = [KEEPER_POS, ...FORMATIONS[formation]];
  return team === 0 ? own : own.map((p) => v(100 - p.x, 150 - p.y));
}

function createBodies(formation: Formation): Body[] {
  const bodies: Body[] = [];
  for (const team of [0, 1] as Team[]) {
    basePositions(formation, team).forEach((pos, i) =>
      bodies.push({
        id: `t${team}p${i}`,
        kind: 'piece',
        team,
        keeper: i === 0,
        pos: { ...pos },
        vel: v(0, 0),
        r: PIECE_R,
        m: PIECE_M,
      }),
    );
  }
  bodies.push({ id: 'ball', kind: 'ball', pos: { ...CENTER }, vel: v(0, 0), r: BALL_R, m: BALL_M });
  return bodies;
}

export function getBall(s: GameState): Body {
  return s.bodies.find((b) => b.kind === 'ball')!;
}
export function getPiece(s: GameState, id: string): Body | undefined {
  return s.bodies.find((b) => b.id === id && b.kind === 'piece');
}
const pieces = (s: GameState, team?: Team) =>
  s.bodies.filter((b) => b.kind === 'piece' && (team === undefined || b.team === team));

// ---------- Erzeugen ----------

export function createGame(settings: Settings = DEFAULT_SETTINGS, seed = Date.now()): GameState {
  const rng = createRng(seed);
  const kicker: Team = rng() < 0.5 ? 0 : 1;
  const s: GameState = {
    settings,
    bodies: createBodies(settings.formation),
    score: [0, 0],
    fouls: [0, 0],
    clock: settings.matchSeconds,
    clockStarted: false,
    timeUp: false,
    paused: false,
    phase: { name: 'coinToss', t: COIN_TOSS_S, kicker },
    lastTouch: null,
    firstKicker: kicker,
    shootout: null,
    saved: null,
    events: [{ type: 'coinToss', kicker }],
    acc: 0,
    rng,
  };
  return s;
}

/** Ereignisse für die Oberfläche abholen */
export function drainEvents(s: GameState): GameEvent[] {
  const e = s.events;
  s.events = [];
  return e;
}

// ---------- Phasenwechsel ----------

function startKickoff(s: GameState, kicker: Team): void {
  const f = s.settings.formation;
  for (const team of [0, 1] as Team[]) {
    const pos = basePositions(f, team);
    pieces(s, team).forEach((p, i) => {
      p.pos = { ...pos[i]! };
      p.vel = v(0, 0);
      p.hidden = false;
    });
  }
  const ball = getBall(s);
  ball.pos = { ...CENTER };
  ball.vel = v(0, 0);
  ball.hidden = false;
  s.lastTouch = null;
  s.clockStarted = true;
  s.phase = { name: 'kickoffSetup', kicker, t: SETUP_S };
  s.events.push({ type: 'kickoff', kicker });
}

function startTurn(s: GameState, team: Team, bonus = false): void {
  s.phase = { name: 'turn', team, t: s.settings.turnSeconds, bonus };
  s.events.push({ type: 'turn', team });
}

/** Wurfart nach Ort und werfendem Team (standardsituationen: Art des Wurfs) */
export function throwFor(at: Vec, thrower: Team): { kind: ThrowKind; from: Vec } {
  const pastTop = at.y < FIELD.top;
  const pastBottom = at.y > FIELD.bottom;
  if (!pastTop && !pastBottom) {
    const x = at.x < CENTER.x ? FIELD.left : FIELD.right;
    return { kind: 'einwurf', from: v(x, clamp(at.y, FIELD.top, FIELD.bottom)) };
  }
  const lineOwner: Team = pastTop ? 1 : 0;
  const lineY = pastTop ? FIELD.top : FIELD.bottom;
  if (lineOwner === thrower) {
    const y = pastTop ? FIELD.top + BOX.depth : FIELD.bottom - BOX.depth;
    return { kind: 'abstoss', from: v(CENTER.x, y) };
  }
  return { kind: 'ecke', from: v(at.x < CENTER.x ? FIELD.left : FIELD.right, lineY) };
}

function startThrow(s: GameState, thrower: Team, at: Vec): void {
  const { kind, from } = throwFor(at, thrower);
  const ball = getBall(s);
  ball.pos = { ...from };
  ball.vel = v(0, 0);
  ball.hidden = false;
  s.phase = { name: 'throw', team: thrower, kind, from, at: { ...at }, t: s.settings.turnSeconds };
  s.events.push({ type: 'throw', team: thrower, kind });
}

function penaltySpot(shooter: Team): Vec {
  return shooter === 0 ? v(50, FIELD.top + PENALTY_DIST) : v(50, FIELD.bottom - PENALTY_DIST);
}

function startPenalty(s: GameState, shooter: Team, mode: PenaltyMode): void {
  const keeperTeam = other(shooter);
  if (mode === 'foul') s.saved = s.bodies.map((b) => ({ id: b.id, pos: { ...b.pos } }));
  const shooterPiece = pieces(s, shooter).find((p) => !p.keeper) ?? pieces(s, shooter)[0]!;
  const keeper = pieces(s, keeperTeam).find((p) => p.keeper)!;
  for (const p of pieces(s)) {
    p.hidden = p !== shooterPiece && p !== keeper;
    p.vel = v(0, 0);
  }
  const spot = penaltySpot(shooter);
  const ball = getBall(s);
  ball.pos = { ...spot };
  ball.vel = v(0, 0);
  ball.hidden = false;
  const dir = shooter === 0 ? 1 : -1; // weg vom Tor
  shooterPiece.pos = v(spot.x, spot.y + dir * (PIECE_R + BALL_R + 4));
  keeper.pos = v(CENTER.x, shooter === 0 ? FIELD.top + PIECE_R : FIELD.bottom - PIECE_R);
  s.phase = { name: 'penaltyKeeper', shooter, mode, t: SETUP_S };
  s.events.push({ type: 'penalty', shooter, mode });
}

function finishMatch(s: GameState): void {
  if (s.score[0] === s.score[1]) {
    s.shootout = { shots: [[], []], next: s.firstKicker };
    s.events.push({ type: 'shootoutStart' });
    startPenalty(s, s.firstKicker, 'shootout');
    return;
  }
  endGame(s, s.score[0] > s.score[1] ? 0 : 1);
}

function endGame(s: GameState, winner: Team | null): void {
  for (const b of s.bodies) b.vel = v(0, 0);
  s.phase = { name: 'ended', winner };
  s.events.push({ type: 'end', winner });
}

/** Elfmeterschießen entschieden? (elfmeter: Elfmeterschießen bei Unentschieden) */
export function shootoutWinner(shots: [boolean[], boolean[]]): Team | null {
  const goals = shots.map((x) => x.filter(Boolean).length) as [number, number];
  const taken = shots.map((x) => x.length) as [number, number];
  if (taken[0] <= SHOOTOUT_ROUNDS && taken[1] <= SHOOTOUT_ROUNDS) {
    const left = [SHOOTOUT_ROUNDS - taken[0], SHOOTOUT_ROUNDS - taken[1]];
    if (goals[0] > goals[1] + left[1]!) return 0;
    if (goals[1] > goals[0] + left[0]!) return 1;
    return null;
  }
  if (taken[0] === taken[1] && goals[0] !== goals[1]) return goals[0] > goals[1] ? 0 : 1;
  return null;
}

// ---------- Befehle ----------

function placementAllowed(s: GameState, p: Body): boolean {
  const ph = s.phase;
  if (ph.name === 'kickoffSetup') return p.team === other(ph.kicker);
  if (ph.name === 'kickoffShot') return p.team === ph.kicker;
  if (ph.name === 'penaltyKeeper') return p.team === other(ph.shooter) && !!p.keeper && !p.hidden;
  if (ph.name === 'penaltyShot') return p.team === ph.shooter && !p.hidden;
  return false;
}

/** Figur versetzen (Aufstellphase, Anstoß, Elfmeter). Ungültige Orte werden korrigiert. */
export function placePiece(s: GameState, id: string, target: Vec): boolean {
  if (s.paused) return false;
  const p = getPiece(s, id);
  if (!p || !placementAllowed(s, p)) return false;
  const ph = s.phase;
  const r = PIECE_R;
  let pos = v(
    clamp(target.x, FIELD.left + r, FIELD.right - r),
    clamp(target.y, FIELD.top + r, FIELD.bottom - r),
  );
  const ownHalf = (t: Team, q: Vec) =>
    v(q.x, t === 0 ? Math.max(q.y, CENTER.y + r) : Math.min(q.y, CENTER.y - r));
  if (ph.name === 'kickoffSetup') {
    pos = ownHalf(p.team!, pos);
    const d = dist(pos, CENTER);
    const minD = CENTER_CIRCLE_R + r;
    if (d < minD) {
      const dir = d === 0 ? v(0, p.team === 0 ? 1 : -1) : norm(sub(pos, CENTER));
      pos = add(CENTER, scale(dir, minD));
      pos = ownHalf(p.team!, pos);
    }
  } else if (ph.name === 'kickoffShot' || ph.name === 'penaltyShot') {
    const ball = getBall(s).pos;
    if (ph.name === 'kickoffShot') pos = ownHalf(p.team!, pos);
    const d = dist(pos, ball);
    const maxD = ph.name === 'kickoffShot' ? CENTER_CIRCLE_R + r : 12;
    const minD = r + BALL_R + 0.1;
    if (d > maxD || d < minD) {
      const dir = d === 0 ? v(0, p.team === 0 ? 1 : -1) : norm(sub(pos, ball));
      pos = add(ball, scale(dir, clamp(d, minD, maxD)));
    }
    if (ph.name === 'kickoffShot') pos = ownHalf(p.team!, pos);
  } else if (ph.name === 'penaltyKeeper') {
    pos = v(clamp(target.x, GOAL.left, GOAL.right), p.pos.y);
  }
  p.pos = pos;
  return true;
}

/** Aufstellphase vorzeitig beenden ("Fertig") */
export function confirmSetup(s: GameState): boolean {
  if (s.paused) return false;
  const ph = s.phase;
  if (ph.name === 'kickoffSetup') {
    s.phase = { name: 'kickoffShot', kicker: ph.kicker, t: KICKOFF_S };
    return true;
  }
  if (ph.name === 'penaltyKeeper') {
    s.phase = { name: 'penaltyShot', shooter: ph.shooter, mode: ph.mode, t: PENALTY_S };
    return true;
  }
  return false;
}

/** Wer darf gerade schnippen? */
export function activeTeam(s: GameState): Team | null {
  const ph = s.phase;
  if (ph.name === 'turn') return ph.team;
  if (ph.name === 'kickoffShot') return ph.kicker;
  if (ph.name === 'penaltyShot') return ph.shooter;
  if (ph.name === 'throw') return ph.team;
  if (ph.name === 'kickoffSetup') return other(ph.kicker);
  if (ph.name === 'penaltyKeeper') return other(ph.shooter);
  return null;
}

/**
 * Schnipser: Richtung (beliebige Länge) und Kraft 0..1 (schnipsen: Schleuder-Schnipser).
 */
export function flick(s: GameState, id: string, dir: Vec, power: number): boolean {
  if (s.paused || power < MIN_FLICK_POWER || len(dir) === 0) return false;
  const ph = s.phase;
  const p = getPiece(s, id);
  if (!p || p.hidden) return false;
  let team: Team;
  let kind: MoveCtx['kind'] = 'flick';
  let penaltyMode: PenaltyMode | undefined;
  if (ph.name === 'turn') team = ph.team;
  else if (ph.name === 'kickoffShot') team = ph.kicker;
  else if (ph.name === 'penaltyShot') {
    team = ph.shooter;
    kind = 'penalty';
    penaltyMode = ph.mode;
  } else return false;
  if (p.team !== team) return false;
  p.vel = scale(norm(dir), clamp(power, 0, 1) * MAX_FLICK_SPEED);
  s.phase = {
    name: 'moving',
    ctx: {
      kind,
      team,
      pieceId: id,
      firstContact: null,
      touchedBall: false,
      goalOf: null,
      penaltyMode,
    },
  };
  s.events.push({ type: 'flick', team });
  return true;
}

/** Handflächen-Wurf auf einen Zielpunkt (standardsituationen: Handflächen-Wurf) */
export function throwBall(s: GameState, target: Vec): boolean {
  if (s.paused) return false;
  const ph = s.phase;
  if (ph.name !== 'throw') return false;
  let delta = sub(target, ph.from);
  const d = Math.min(len(delta), MAX_THROW_DIST);
  if (d === 0) delta = sub(CENTER, ph.from);
  const dir = norm(delta);
  const aim = add(ph.from, scale(dir, d));
  const { landing, rollVel } = throwOutcome(aim, dir, d, s.rng);
  s.lastTouch = ph.team;
  getBall(s).hidden = true;
  s.phase = {
    name: 'throwFlight',
    team: ph.team,
    from: ph.from,
    landing,
    rollVel,
    t: THROW_FLIGHT_S,
  };
  return true;
}

/** Streukreis-Radius für eine Wurfweite (für Anzeige und Logik gleich) */
export function scatterRadius(d: number): number {
  return 1.5 + 0.12 * d;
}

export function throwOutcome(aim: Vec, dir: Vec, d: number, rng: () => number) {
  const rad = scatterRadius(d) * Math.sqrt(rng());
  const ang = rng() * Math.PI * 2;
  const landing = add(aim, v(Math.cos(ang) * rad, Math.sin(ang) * rad));
  const rollVel = scale(dir, 8 + rng() * 22);
  return { landing, rollVel };
}

export function skipCelebration(s: GameState): boolean {
  if (s.phase.name !== 'celebration') return false;
  s.phase.t = 0;
  return true;
}

export function pause(s: GameState): void {
  if (s.phase.name !== 'ended') s.paused = true;
}
export function resume(s: GameState): void {
  s.paused = false;
}

// ---------- Zeit ----------

const CLOCK_PHASES = new Set<Phase['name']>([
  'kickoffSetup',
  'kickoffShot',
  'turn',
  'throw',
  'throwFlight',
  'moving',
]);

const isEnded = (s: GameState): boolean => s.phase.name === 'ended';

/** Zeit voranschreiten lassen (Sekunden). Läuft intern in festen Schritten. */
export function tick(s: GameState, dt: number): void {
  if (s.paused || s.phase.name === 'ended') return;
  s.acc += dt;
  while (s.acc >= DT - 1e-9) {
    s.acc -= DT;
    fixedStep(s);
    if (s.paused || isEnded(s)) {
      s.acc = 0;
      return;
    }
  }
}

function clockRuns(s: GameState): boolean {
  if (!s.clockStarted || s.timeUp || !CLOCK_PHASES.has(s.phase.name)) return false;
  return !(s.phase.name === 'moving' && s.phase.ctx.kind === 'penalty');
}

function fixedStep(s: GameState): void {
  if (clockRuns(s)) {
    s.clock = Math.max(0, s.clock - DT);
    if (s.clock === 0) {
      s.timeUp = true;
      s.events.push({ type: 'timeUp' });
      const n = s.phase.name;
      if (n !== 'moving' && n !== 'throwFlight') {
        finishMatch(s);
        return;
      }
    }
  }
  const ph = s.phase;
  switch (ph.name) {
    case 'coinToss':
      if ((ph.t -= DT) <= 0) startKickoff(s, ph.kicker);
      return;
    case 'kickoffSetup':
      if ((ph.t -= DT) <= 0) s.phase = { name: 'kickoffShot', kicker: ph.kicker, t: KICKOFF_S };
      return;
    case 'kickoffShot':
      if ((ph.t -= DT) <= 0) {
        s.events.push({ type: 'timeout', team: ph.kicker });
        startTurn(s, other(ph.kicker));
      }
      return;
    case 'turn':
      if ((ph.t -= DT) <= 0) {
        s.events.push({ type: 'timeout', team: ph.team });
        startTurn(s, other(ph.team));
      }
      return;
    case 'throw':
      if ((ph.t -= DT) <= 0) {
        s.events.push({ type: 'timeout', team: ph.team });
        // Gleicher Ort, anderes Team
        startThrow(s, other(ph.team), ph.at);
      }
      return;
    case 'throwFlight':
      if ((ph.t -= DT) <= 0) {
        const ball = getBall(s);
        ball.hidden = false;
        ball.pos = { ...ph.landing };
        ball.vel = { ...ph.rollVel };
        s.phase = {
          name: 'moving',
          ctx: {
            kind: 'throw',
            team: ph.team,
            firstContact: null,
            touchedBall: false,
            goalOf: null,
          },
        };
        checkBall(s);
      }
      return;
    case 'moving':
      simulate(s, ph.ctx);
      return;
    case 'celebration':
      if ((ph.t -= DT) <= 0) {
        if (ph.then === 'end') finishMatch(s);
        else startKickoff(s, ph.kicker);
      }
      return;
    case 'penaltyKeeper':
      if ((ph.t -= DT) <= 0) confirmSetup(s);
      return;
    case 'penaltyShot':
      if ((ph.t -= DT) <= 0) {
        s.events.push({ type: 'timeout', team: ph.shooter });
        resolvePenalty(s, ph.shooter, ph.mode, false);
      }
      return;
    default:
      return;
  }
}

function simulate(s: GameState, ctx: MoveCtx): void {
  const contacts = step(s.bodies, DT);
  for (const c of contacts) {
    const a = s.bodies.find((b) => b.id === c.a)!;
    const b = s.bodies.find((x) => x.id === c.b)!;
    const rel = len(sub(a.vel, b.vel));
    if (rel > 15) s.events.push({ type: 'collision', speed: rel });
    if (
      ctx.pieceId &&
      ctx.firstContact === null &&
      (a.id === ctx.pieceId || b.id === ctx.pieceId)
    ) {
      const o = a.id === ctx.pieceId ? b : a;
      ctx.firstContact = o.kind === 'ball' ? 'ball' : o.team === ctx.team ? 'own' : 'opp';
    }
    const ballHit = a.kind === 'ball' ? b : b.kind === 'ball' ? a : null;
    if (ballHit?.team !== undefined) s.lastTouch = ballHit.team;
    if (ballHit && ballHit.id === ctx.pieceId) ctx.touchedBall = true;
  }
  if (s.phase.name !== 'moving') return;
  if (checkBall(s)) return;
  if (!anyMoving(s.bodies)) resolveRest(s, ctx);
}

/** Prüft Tor/Aus während der Bewegung. true, wenn die Bewegung damit beendet ist. */
function checkBall(s: GameState): boolean {
  if (s.phase.name !== 'moving') return false;
  const ctx = s.phase.ctx;
  const ball = getBall(s);
  const st = ballState(ball.pos);
  if (st.kind === 'in') return false;
  if (st.kind === 'goal') {
    if (ctx.goalOf === null) ctx.goalOf = st.goalOf;
    if (ctx.kind === 'flick' && ctx.firstContact !== 'opp' && ctx.goalOf === st.goalOf) {
      ball.vel = v(0, 0); // Ball bleibt im Netz liegen
      return false; // Tor zählt, übrige Bewegung läuft zu Ende
    }
  }
  // Aus, Tor aus Wurf, Tor nach Foul, Elfmeter-Entscheidung: sofort anhalten
  for (const b of s.bodies) b.vel = v(0, 0);
  resolveRest(s, ctx);
  return true;
}

function settlePieces(s: GameState): void {
  for (const p of pieces(s)) {
    if (p.hidden) continue;
    p.pos = v(
      clamp(p.pos.x, FIELD.left + PIECE_R * 0.5, FIELD.right - PIECE_R * 0.5),
      clamp(p.pos.y, FIELD.top + PIECE_R * 0.5, FIELD.bottom - PIECE_R * 0.5),
    );
  }
}

function resolveRest(s: GameState, ctx: MoveCtx): void {
  const ball = getBall(s);
  if (ctx.kind === 'penalty') {
    const scored = ballState(ball.pos).kind === 'goal' && ctx.goalOf === other(ctx.team);
    resolvePenalty(s, ctx.team, ctx.penaltyMode!, scored);
    return;
  }
  settlePieces(s);
  const st = ballState(ball.pos);

  if (ctx.kind === 'throw') {
    if (st.kind === 'goal') {
      s.events.push({ type: 'noGoal', reason: 'throw' });
      startThrow(s, st.goalOf, ball.pos);
    } else if (st.kind === 'out') {
      startThrow(s, other(ctx.team), st.at);
    } else if (s.timeUp) {
      finishMatch(s);
    } else {
      nudgeBall(s);
      startTurn(s, ctx.team, true);
    }
    return;
  }

  // Schnipser: Gegner zuerst oder Ball nie berührt = Foul
  const fouled = ctx.firstContact === 'opp' || !ctx.touchedBall;
  if (fouled) {
    s.fouls[ctx.team] += 1;
    s.events.push({ type: 'foul', team: ctx.team, count: s.fouls[ctx.team] });
    if (s.fouls[ctx.team] >= FOULS_FOR_PENALTY) {
      s.fouls[ctx.team] = 0;
      if (st.kind === 'goal') s.events.push({ type: 'noGoal', reason: 'foul' });
      startPenalty(s, other(ctx.team), 'foul');
      return;
    }
    if (st.kind === 'goal') {
      s.events.push({ type: 'noGoal', reason: 'foul' });
      startThrow(s, other(ctx.team), ball.pos);
      return;
    }
    if (st.kind === 'out') {
      startThrow(s, other(ctx.team), st.at);
      return;
    }
    if (s.timeUp) return finishMatch(s);
    nudgeBall(s);
    startTurn(s, other(ctx.team));
    return;
  }
  if (st.kind === 'goal') {
    const scorer = other(st.goalOf);
    s.score[scorer] += 1;
    s.events.push({ type: 'goal', scorer });
    s.phase = {
      name: 'celebration',
      scorer,
      t: CELEBRATION_S,
      then: s.timeUp ? 'end' : 'kickoff',
      kicker: st.goalOf,
    };
    return;
  }
  if (st.kind === 'out') {
    startThrow(s, other(s.lastTouch ?? ctx.team), st.at);
    return;
  }
  if (s.timeUp) return finishMatch(s);
  nudgeBall(s);
  startTurn(s, other(ctx.team));
}

/** Ball am Rand eine Figurenbreite ins Feld legen (zugregeln: Ball am Rand) */
export function nudgeBall(s: GameState): void {
  const ball = getBall(s);
  const m = EDGE_MARGIN;
  const lo = { x: FIELD.left + m, y: FIELD.top + m };
  const hi = { x: FIELD.right - m, y: FIELD.bottom - m };
  let p = v(clamp(ball.pos.x, lo.x, hi.x), clamp(ball.pos.y, lo.y, hi.y));
  if (p.x === ball.pos.x && p.y === ball.pos.y) return;
  // Richtung ins Feld (für den Fall, dass dort eine Figur liegt)
  const dir = norm(sub(CENTER, p));
  for (let i = 0; i < 40; i++) {
    const blocked = pieces(s).some((q) => !q.hidden && dist(q.pos, p) < q.r + ball.r + 0.2);
    if (!blocked) break;
    p = add(p, scale(dir, 1));
  }
  ball.pos = p;
  s.events.push({ type: 'ballNudged' });
}

function resolvePenalty(s: GameState, shooter: Team, mode: PenaltyMode, scored: boolean): void {
  for (const b of s.bodies) b.vel = v(0, 0);
  s.events.push({ type: 'penaltyResult', shooter, scored, mode });
  if (mode === 'shootout') {
    const so = s.shootout!;
    so.shots[shooter].push(scored);
    const w = shootoutWinner(so.shots);
    if (w !== null) return endGame(s, w);
    startPenalty(s, other(shooter), 'shootout');
    return;
  }
  for (const p of pieces(s)) p.hidden = false;
  if (scored) {
    s.score[shooter] += 1;
    s.events.push({ type: 'goal', scorer: shooter });
    s.saved = null;
    s.phase = {
      name: 'celebration',
      scorer: shooter,
      t: CELEBRATION_S,
      then: s.timeUp ? 'end' : 'kickoff',
      kicker: other(shooter),
    };
    return;
  }
  if (s.saved) {
    for (const sp of s.saved) {
      const b = s.bodies.find((x) => x.id === sp.id);
      if (b && b.kind === 'piece') b.pos = { ...sp.pos };
    }
    s.saved = null;
  }
  if (s.timeUp) return finishMatch(s);
  // Abstoß für den Verteidiger
  const defender = other(shooter);
  startThrow(
    s,
    defender,
    defender === 1 ? v(CENTER.x, FIELD.top - 1) : v(CENTER.x, FIELD.bottom + 1),
  );
}
