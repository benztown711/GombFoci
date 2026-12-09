/** Logische Feldmaße (Einheiten). x quer (0..100), y längs (0..150). */
export const TABLE_W = 100;
export const TABLE_L = 150;

/** Spielfeldlinien */
export const FIELD = { left: 5, right: 95, top: 8, bottom: 142 } as const;
export const CENTER = { x: 50, y: 75 } as const;
export const CENTER_CIRCLE_R = 12;

/** Tor: Breite 30 (ca. 7,5 Balldurchmesser, im Spieltest justieren), Tiefe 4,5 */
export const GOAL = { left: 35, right: 65, depth: 4.5 } as const;
export const POST_R = 0.8;

/** Strafraum */
export const BOX = { left: 25, right: 75, depth: 20 } as const;
/** Elfmeterpunkt: Startwert 50 % der Feldlänge vor dem Tor (im Spieltest justieren) */
export const PENALTY_DIST = (FIELD.bottom - FIELD.top) * 0.5;

export const PIECE_R = 3.6;
export const PIECE_M = 3;
export const BALL_R = 2;
export const BALL_M = 1;

/** Physik */
export const DT = 1 / 120;
export const DECEL_PIECE = 45; // Einheiten/s² Gleitreibung
export const DECEL_BALL = 55;
export const RESTITUTION = 0.9;
export const RESTITUTION_STATIC = 0.55;
export const REST_SPEED = 0.6;
export const MAX_FLICK_SPEED = 110;
export const MIN_FLICK_POWER = 0.05;

/** Handflächen-Wurf */
export const MAX_THROW_DIST = (FIELD.bottom - FIELD.top) / 2;
export const THROW_FLIGHT_S = 0.7;

/** Zeiten (Sekunden) */
export const SETUP_S = 5;
export const KICKOFF_S = 5;
export const PENALTY_S = 5;
export const CELEBRATION_S = 3;
export const COIN_TOSS_S = 2;
export const FOULS_FOR_PENALTY = 3;
export const SHOOTOUT_ROUNDS = 5;
