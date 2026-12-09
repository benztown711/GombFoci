import { describe, expect, it } from 'vitest';
import { BALL_R, CENTER, CENTER_CIRCLE_R, FIELD, GOAL, PENALTY_DIST, PIECE_R } from './constants';
import {
  basePositions,
  confirmSetup,
  createGame,
  drainEvents,
  EDGE_MARGIN,
  nudgeBall,
  flick,
  getBall,
  getPiece,
  pause,
  placePiece,
  resume,
  shootoutWinner,
  skipCelebration,
  throwBall,
  throwFor,
  tick,
  type GameState,
} from './game';
import {
  afterCoinToss,
  clearField,
  newGame,
  put,
  run,
  runWhileMoving,
  turnSituation,
} from './testkit';
import { dist } from './vec';

const up = { x: 0, y: -1 };
const down = { x: 0, y: 1 };

/** Team 0 schnippt t0p1 von (x,y) gerade nach oben */
function shootUp(s: GameState, from: { x: number; y: number }, power = 0.6, id = 't0p1') {
  put(s, id, from);
  expect(flick(s, id, up, power)).toBe(true);
  runWhileMoving(s);
}

describe('spielfeld', () => {
  it('Formation 2+1: jedes Team hat drei Figuren, davon ein Torwart', () => {
    const s = newGame({ formation: '2+1' });
    for (const t of [0, 1]) {
      const own = s.bodies.filter((b) => b.kind === 'piece' && b.team === t);
      expect(own).toHaveLength(3);
      expect(own.filter((b) => b.keeper)).toHaveLength(1);
    }
  });

  it('Grundaufstellung 3+1: alle in der eigenen Hälfte, keiner im Mittelkreis', () => {
    for (const team of [0, 1] as const) {
      const pos = basePositions('3+1', team);
      expect(pos).toHaveLength(4);
      for (const p of pos) {
        expect(team === 0 ? p.y > CENTER.y : p.y < CENTER.y).toBe(true);
        expect(dist(p, CENTER)).toBeGreaterThan(CENTER_CIRCLE_R + PIECE_R);
      }
    }
  });

  it('Torwart darf über die Mittellinie geschnippt werden', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 80, y: 120 });
    put(s, 't0p0', { x: 20, y: 110 });
    expect(flick(s, 't0p0', up, 0.9)).toBe(true);
    runWhileMoving(s);
    expect(getPiece(s, 't0p0')!.pos.y).toBeLessThan(CENTER.y);
  });

  it('Figur rutscht ins Aus und steht danach innerhalb der Linie', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: 40 });
    put(s, 't0p1', { x: 80, y: 100 });
    flick(s, 't0p1', { x: 1, y: 0 }, 1);
    runWhileMoving(s);
    expect(getPiece(s, 't0p1')!.pos.x).toBeLessThanOrEqual(FIELD.right);
  });
});

describe('schnipsen', () => {
  it('Gegnerfigur antippen: kein Schnipser möglich', () => {
    const s = turnSituation(0);
    expect(flick(s, 't1p1', up, 0.5)).toBe(false);
  });
  it('Minimales Ziehen gilt als Abbruch', () => {
    const s = turnSituation(0);
    expect(flick(s, 't0p1', up, 0.01)).toBe(false);
    expect(s.phase.name).toBe('turn');
  });
  it('Eingabe während der Bewegung wird ignoriert', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: 60 });
    put(s, 't0p1', { x: 50, y: 100 });
    flick(s, 't0p1', up, 0.6);
    tick(s, 0.05);
    expect(flick(s, 't0p2', up, 0.6)).toBe(false);
  });
});

describe('zugregeln', () => {
  it('Normaler Zugwechsel nach Treffer ohne Tor oder Aus', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: 85 });
    shootUp(s, { x: 50, y: 100 }, 0.35);
    expect(s.phase).toMatchObject({ name: 'turn', team: 1 });
    expect(s.fouls).toEqual([0, 0]);
  });

  it('Gegner zuerst getroffen: Foul', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 't1p1', { x: 50, y: 90 });
    put(s, 'ball', { x: 50, y: 70 });
    shootUp(s, { x: 50, y: 105 }, 0.6);
    expect(s.fouls[0]).toBe(1);
    expect(drainEvents(s).some((e) => e.type === 'foul')).toBe(true);
    expect(s.phase).toMatchObject({ name: 'turn', team: 1 });
  });

  it('Eigener Mitspieler zuerst, dann Ball: kein Foul', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 't0p2', { x: 53.5, y: 98 });
    put(s, 'ball', { x: 30, y: 88 });
    put(s, 't0p1', { x: 50, y: 110 });
    flick(s, 't0p1', up, 0.9);
    runWhileMoving(s);
    expect(s.fouls).toEqual([0, 0]);
  });

  it('Ball verfehlt (zu schwacher Schnipser): Foul, anderes Team ist dran', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 80, y: 50 });
    shootUp(s, { x: 40, y: 110 }, 0.3);
    expect(s.fouls).toEqual([1, 0]);
    expect(s.phase).toMatchObject({ name: 'turn', team: 1 });
  });

  it('Nur eigenen Mitspieler getroffen, Ball nie: Foul', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 't0p2', { x: 50, y: 90 });
    put(s, 'ball', { x: 80, y: 40 });
    shootUp(s, { x: 50, y: 105 }, 0.5);
    expect(s.fouls[0]).toBe(1);
  });

  it('Ball an der Seitenlinie wird eine Figurenbreite ins Feld gelegt (Ball am Rand)', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: FIELD.right - 6, y: 70 });
    put(s, 't0p1', { x: FIELD.right - 6, y: 85 });
    flick(s, 't0p1', up, 0.3);
    runWhileMoving(s);
    const b = getBall(s).pos;
    expect(b.x).toBeLessThanOrEqual(FIELD.right - EDGE_MARGIN + 1e-9);
    expect(s.phase.name).toBe('turn');
  });

  it('Ball in der Ecke wird von beiden Linien weg gelegt', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: FIELD.left + 1, y: FIELD.top + 1 });
    nudgeBall(s);
    expect(getBall(s).pos.x).toBeGreaterThanOrEqual(FIELD.left + EDGE_MARGIN);
    expect(getBall(s).pos.y).toBeGreaterThanOrEqual(FIELD.top + EDGE_MARGIN);
  });

  it('Tor nach Foul zählt nicht, Abstoß für das gefoulte Team', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 't1p1', { x: 50, y: 30 });
    put(s, 'ball', { x: 50, y: 22 });
    shootUp(s, { x: 50, y: 40 }, 1);
    expect(s.score).toEqual([0, 0]);
    expect(s.fouls[0]).toBe(1);
    expect(s.phase).toMatchObject({ name: 'throw', team: 1, kind: 'abstoss' });
  });

  it('Drittes Foul: Elfmeter für den Gegner, Zähler wieder 0', () => {
    const s = turnSituation(1);
    s.fouls[1] = 2;
    clearField(s);
    put(s, 't0p1', { x: 50, y: 60 });
    put(s, 'ball', { x: 50, y: 80 });
    put(s, 't1p1', { x: 50, y: 45 });
    expect(flick(s, 't1p1', down, 0.6)).toBe(true);
    runWhileMoving(s);
    expect(s.fouls[1]).toBe(0);
    expect(s.phase).toMatchObject({ name: 'penaltyKeeper', shooter: 0, mode: 'foul' });
  });

  it('Eigentor zählt für den Gegner', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: FIELD.bottom - 10 });
    put(s, 't0p1', { x: 50, y: FIELD.bottom - 25 });
    flick(s, 't0p1', down, 0.8);
    runWhileMoving(s);
    expect(s.score).toEqual([0, 1]);
    expect(s.phase).toMatchObject({ name: 'celebration', scorer: 1, kicker: 0 });
  });

  it('Anstoß nach Tor hat das Team, das das Tor kassiert hat', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: 25 });
    shootUp(s, { x: 50, y: 40 }, 0.9);
    expect(s.score).toEqual([1, 0]);
    skipCelebration(s);
    tick(s, 0.02);
    expect(s.phase).toMatchObject({ name: 'kickoffSetup', kicker: 1 });
  });
});

describe('standardsituationen', () => {
  it('Seitenaus: Spiel stoppt sofort, Einwurf für das Team, das nicht zuletzt berührt hat', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 85, y: 80 });
    put(s, 't0p1', { x: 75, y: 80 });
    flick(s, 't0p1', { x: 1, y: 0 }, 0.9);
    runWhileMoving(s);
    expect(s.phase).toMatchObject({ name: 'throw', team: 1, kind: 'einwurf' });
    expect(s.bodies.every((b) => b.vel.x === 0 && b.vel.y === 0)).toBe(true);
  });

  it('Wurfart nach Ort: Ecke und Abstoß', () => {
    // Verteidiger (Team 1) spielt über eigene Linie: Ecke für Team 0
    expect(throwFor({ x: 20, y: FIELD.top - 3 }, 0)).toEqual({
      kind: 'ecke',
      from: { x: FIELD.left, y: FIELD.top },
    });
    // Angreifer (Team 0) spielt über gegnerische Linie: Abstoß für Team 1
    expect(throwFor({ x: 20, y: FIELD.top - 3 }, 1).kind).toBe('abstoss');
  });

  function throwSituation(seed = 3) {
    const s = turnSituation(0, afterCoinToss(newGame({}, seed)));
    clearField(s);
    s.phase = {
      name: 'throw',
      team: 1,
      kind: 'einwurf',
      from: { x: FIELD.right, y: 70 },
      at: { x: FIELD.right + 3, y: 70 },
      t: 5,
    };
    put(s, 'ball', { x: FIELD.right, y: 70 });
    return s;
  }

  it('Wurf landet im Streukreis und danach hat der Werfer einen Schnipser', () => {
    const s = throwSituation();
    expect(throwBall(s, { x: 60, y: 70 })).toBe(true);
    expect(s.phase.name).toBe('throwFlight');
    if (s.phase.name !== 'throwFlight') return;
    const landing = s.phase.landing;
    expect(dist(landing, { x: 60, y: 70 })).toBeLessThanOrEqual(1.5 + 0.12 * 35 + 1e-9);
    runWhileMoving(s);
    expect(s.phase).toMatchObject({ name: 'turn', team: 1, bonus: true });
  });

  it('Zufall ist nachvollziehbar: gleicher Seed, gleiche Landung', () => {
    const land = () => {
      const s = throwSituation(99);
      throwBall(s, { x: 50, y: 60 });
      return s.phase.name === 'throwFlight' ? s.phase.landing : null;
    };
    expect(land()).toEqual(land());
  });

  it('Einwurf ins Aus: das andere Team wirft', () => {
    const s = throwSituation();
    throwBall(s, { x: FIELD.right + 30, y: 70 }); // wird auf Feldlänge/2 begrenzt, landet im Aus
    runWhileMoving(s);
    expect(s.phase).toMatchObject({ name: 'throw', team: 0 });
  });

  it('Wurf rollt ins Tor: kein Tor, Abstoß', () => {
    const s = throwSituation();
    s.phase = {
      name: 'throw',
      team: 0,
      kind: 'ecke',
      from: { x: FIELD.left, y: FIELD.top },
      at: { x: FIELD.left - 1, y: FIELD.top - 1 },
      t: 5,
    };
    // Ziel direkt im Tor
    throwBall(s, { x: 50, y: FIELD.top - 3 });
    runWhileMoving(s);
    expect(s.score).toEqual([0, 0]);
    expect(s.phase).toMatchObject({ name: 'throw', team: 1, kind: 'abstoss' });
  });

  it('Wurf prallt von Figur ins Tor: kein Tor, Abstoß', () => {
    const s = throwSituation(5);
    s.phase = {
      name: 'throw',
      team: 0,
      kind: 'ecke',
      from: { x: FIELD.left, y: FIELD.top },
      at: { x: FIELD.left - 1, y: FIELD.top - 1 },
      t: 5,
    };
    throwBall(s, { x: 50, y: FIELD.top + 6 });
    const ph = s.phase as GameState['phase'];
    if (ph.name !== 'throwFlight') throw new Error('kein Flug');
    // Figur direkt hinter die Landestelle, Rollrichtung aufs Tor zwingen
    ph.landing = { x: 50, y: FIELD.top + 8 };
    ph.rollVel = { x: 0, y: 100 };
    put(s, 't1p1', { x: 50, y: FIELD.top + 8 + BALL_R + PIECE_R + 1 });
    runWhileMoving(s);
    expect(s.score).toEqual([0, 0]);
    expect(s.phase).toMatchObject({ name: 'throw', kind: 'abstoss' });
  });
});

describe('anstoss', () => {
  it('Münzwurf bestimmt das anstoßende Team, dann Aufstellphase des Verteidigers', () => {
    const s = newGame({}, 11);
    expect(s.phase.name).toBe('coinToss');
    afterCoinToss(s);
    expect(s.phase.name).toBe('kickoffSetup');
    expect(getBall(s).pos).toEqual(CENTER);
  });

  it('Verteidiger darf Figuren nicht in den Mittelkreis oder die andere Hälfte ziehen', () => {
    const s = afterCoinToss(newGame({}, 11));
    if (s.phase.name !== 'kickoffSetup') throw new Error();
    const defender = s.phase.kicker === 0 ? 1 : 0;
    const id = `t${defender}p1`;
    expect(placePiece(s, id, { x: 50, y: 75 })).toBe(true);
    const p = getPiece(s, id)!.pos;
    expect(dist(p, CENTER)).toBeGreaterThanOrEqual(CENTER_CIRCLE_R + PIECE_R - 1e-9);
    expect(defender === 0 ? p.y >= CENTER.y : p.y <= CENTER.y).toBe(true);
    // Anstoßendes Team darf in der Aufstellphase nicht ziehen
    expect(placePiece(s, `t${s.phase.kicker}p1`, { x: 50, y: 70 })).toBe(false);
  });

  it('Aufstellphase endet nach 5 s oder mit "Fertig"', () => {
    const s = afterCoinToss(newGame({}, 11));
    expect(confirmSetup(s)).toBe(true);
    expect(s.phase.name).toBe('kickoffShot');
    const s2 = afterCoinToss(newGame({}, 11));
    run(s2, 5.05);
    expect(s2.phase.name).toBe('kickoffShot');
  });

  it('Anstoß ausführen: Figur an den Ball setzen und schnippen', () => {
    const s = afterCoinToss(newGame({}, 11));
    confirmSetup(s);
    if (s.phase.name !== 'kickoffShot') throw new Error();
    const k = s.phase.kicker;
    const id = `t${k}p1`;
    expect(placePiece(s, id, { x: 50, y: k === 0 ? 80 : 70 })).toBe(true);
    expect(flick(s, id, k === 0 ? up : down, 0.4)).toBe(true);
    runWhileMoving(s);
    expect(s.phase).toMatchObject({ name: 'turn', team: k === 0 ? 1 : 0 });
  });

  it('Anstoßzeit abgelaufen: Verteidiger ist am Zug', () => {
    const s = afterCoinToss(newGame({}, 11));
    confirmSetup(s);
    if (s.phase.name !== 'kickoffShot') throw new Error();
    const k = s.phase.kicker;
    run(s, 5.05);
    expect(s.phase).toMatchObject({ name: 'turn', team: k === 0 ? 1 : 0 });
  });
});

describe('elfmeter', () => {
  function penalty() {
    const s = turnSituation(1);
    s.fouls[1] = 2;
    clearField(s);
    put(s, 't0p1', { x: 50, y: 60 });
    put(s, 'ball', { x: 50, y: 80 });
    put(s, 't1p1', { x: 50, y: 45 });
    flick(s, 't1p1', down, 0.6);
    runWhileMoving(s);
    return s;
  }

  it('Nur Schütze, Torwart und Ball sind im Spiel, Ball auf dem Punkt', () => {
    const s = penalty();
    const visible = s.bodies.filter((b) => !b.hidden && b.kind === 'piece');
    expect(visible).toHaveLength(2);
    expect(getBall(s).pos).toEqual({ x: 50, y: FIELD.top + PENALTY_DIST });
  });

  it('Torwart lässt sich nur entlang der Torlinie verschieben', () => {
    const s = penalty();
    const y0 = getPiece(s, 't1p0')!.pos.y;
    expect(placePiece(s, 't1p0', { x: 90, y: 60 })).toBe(true);
    expect(getPiece(s, 't1p0')!.pos).toEqual({ x: GOAL.right, y: y0 });
  });

  it('Schusszeit abgelaufen: verschossen, Positionen zurück, Abstoß', () => {
    const s = penalty();
    const before = getPiece(s, 't1p2')!.pos;
    run(s, 5.05); // Torwartphase
    expect(s.phase.name).toBe('penaltyShot');
    run(s, 5.05);
    expect(s.score).toEqual([0, 0]);
    expect(getPiece(s, 't1p2')!.hidden).toBe(false);
    expect(getPiece(s, 't1p2')!.pos).toEqual(before);
    expect(s.phase).toMatchObject({ name: 'throw', team: 1, kind: 'abstoss' });
  });

  it('Verwandelter Elfmeter zählt, danach Anstoß des Gegners', () => {
    const s = penalty();
    placePiece(s, 't1p0', { x: GOAL.left, y: 0 });
    confirmSetup(s);
    const ball = getBall(s).pos;
    placePiece(s, 't0p1', { x: ball.x, y: ball.y + 8 });
    const shooter = getPiece(s, 't0p1')!.pos;
    flick(s, 't0p1', { x: ball.x - shooter.x, y: ball.y - shooter.y }, 1);
    runWhileMoving(s);
    expect(s.score).toEqual([1, 0]);
    expect(s.phase).toMatchObject({ name: 'celebration', kicker: 1 });
  });

  it('Elfmeterschießen: vorzeitige Entscheidung und Sudden Death', () => {
    expect(
      shootoutWinner([
        [true, true, true],
        [false, false, false],
      ]),
    ).toBe(0);
    expect(
      shootoutWinner([
        [true, true],
        [false, false],
      ]),
    ).toBe(null);
    const four = [true, true, true, true, false];
    expect(shootoutWinner([four, four])).toBe(null);
    expect(
      shootoutWinner([
        [...four, true],
        [...four, false],
      ]),
    ).toBe(0);
    expect(shootoutWinner([[...four, true], [...four]])).toBe(null);
  });
});

describe('spielzeit', () => {
  it('Uhr steht beim Torjubel', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: 25 });
    shootUp(s, { x: 50, y: 40 }, 0.9);
    const c = s.clock;
    run(s, 1);
    expect(s.phase.name).toBe('celebration');
    expect(s.clock).toBe(c);
  });

  it('Zug verfällt nach Ablauf der Zugzeit', () => {
    const s = turnSituation(0);
    run(s, 5.05);
    expect(s.phase).toMatchObject({ name: 'turn', team: 1 });
  });

  it('Pause hält Uhr und Zugtimer an, Restzeit bleibt erhalten', () => {
    const s = turnSituation(0);
    run(s, 2);
    pause(s);
    const clock = s.clock;
    const t = s.phase.name === 'turn' ? s.phase.t : -1;
    run(s, 60);
    expect(s.clock).toBe(clock);
    expect(s.phase.name === 'turn' && s.phase.t).toBe(t);
    resume(s);
    run(s, 1);
    expect(s.phase.name === 'turn' && s.phase.t).toBeCloseTo(t - 1, 1);
  });

  it('Spielende bei Gleichstand führt ins Elfmeterschießen', () => {
    const s = turnSituation(0, afterCoinToss(newGame({ matchSeconds: 120 })));
    s.clock = 0.5;
    run(s, 1);
    expect(s.shootout).not.toBeNull();
    expect(s.phase.name).toBe('penaltyKeeper');
  });

  it('Tor in letzter Sekunde zählt, dann Spielende', () => {
    const s = turnSituation(0);
    clearField(s);
    put(s, 'ball', { x: 50, y: 25 });
    s.clock = 0.05;
    shootUp(s, { x: 50, y: 40 }, 0.9);
    expect(s.score).toEqual([1, 0]);
    skipCelebration(s);
    tick(s, 0.02);
    expect(s.phase).toMatchObject({ name: 'ended', winner: 0 });
  });
});

describe('Determinismus', () => {
  it('gleiches Spiel mit gleichem Seed ergibt denselben Münzwurf', () => {
    expect(createGame(undefined, 5).firstKicker).toBe(createGame(undefined, 5).firstKicker);
  });
});
