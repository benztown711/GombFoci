import {
  BALL_R,
  BOX,
  CENTER,
  CENTER_CIRCLE_R,
  FIELD,
  GOAL,
  PENALTY_DIST,
  POST_R,
  THROW_FLIGHT_S,
} from '../core/constants';
import { getBall, scatterRadius, type GameState } from '../core/game';
import type { Body } from '../core/physics';
import { add, len, norm, scale, sub, type Vec } from '../core/vec';
import { PALETTE } from './settings';
import { applyTransform, type View } from './view';

export interface Overlay {
  /** Schnipser-Zielhilfe */
  aim?: { pieceId: string; pull: Vec; power: number };
  /** Wurf-Zielhilfe */
  throwTarget?: Vec;
  /** gewählte Figur (Anstoß/Elfmeter) */
  selected?: string;
  confetti?: { p: Vec; vel: Vec; rot: number; color: string }[];
  time: number;
}

const CHALK = 'rgba(243,240,224,0.9)';

function drawField(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#3f8a4a';
  ctx.beginPath();
  ctx.roundRect(1, 1.5, 98, 147, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 8; i += 2) ctx.fillRect(FIELD.left, FIELD.top + (i * 134) / 8, 90, 134 / 8);
  ctx.strokeStyle = CHALK;
  ctx.lineWidth = 0.6;
  ctx.strokeRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
  ctx.beginPath();
  ctx.moveTo(FIELD.left, CENTER.y);
  ctx.lineTo(FIELD.right, CENTER.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, CENTER_CIRCLE_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(BOX.left, FIELD.top, BOX.right - BOX.left, BOX.depth);
  ctx.strokeRect(BOX.left, FIELD.bottom - BOX.depth, BOX.right - BOX.left, BOX.depth);
  ctx.fillStyle = CHALK;
  for (const p of [
    CENTER,
    { x: 50, y: FIELD.top + PENALTY_DIST },
    { x: 50, y: FIELD.bottom - PENALTY_DIST },
  ]) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tore mit Netz
  for (const [y0, dir] of [
    [FIELD.top, -1],
    [FIELD.bottom, 1],
  ] as const) {
    const y1 = y0 + dir * GOAL.depth;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(GOAL.left, Math.min(y0, y1), GOAL.right - GOAL.left, GOAL.depth);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 0.2;
    for (let x = GOAL.left; x <= GOAL.right; x += 1.5) {
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e9e9e9';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(GOAL.left, y0);
    ctx.lineTo(GOAL.left, y1);
    ctx.lineTo(GOAL.right, y1);
    ctx.lineTo(GOAL.right, y0);
    ctx.stroke();
    ctx.fillStyle = '#fafafa';
    for (const x of [GOAL.left, GOAL.right]) {
      ctx.beginPath();
      ctx.arc(x, y0, POST_R, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPiece(
  ctx: CanvasRenderingContext2D,
  b: Body,
  colorIdx: number,
  highlight: boolean,
  t: number,
): void {
  const c = PALETTE[colorIdx]!;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(b.pos.x + 0.6, b.pos.y + 0.9, b.r, b.r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  if (highlight) {
    ctx.strokeStyle = `rgba(255,211,107,${0.55 + 0.35 * Math.sin(t * 6)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(b.pos.x, b.pos.y, b.r + 1.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(
    b.pos.x - b.r * 0.35,
    b.pos.y - b.r * 0.4,
    b.r * 0.1,
    b.pos.x,
    b.pos.y,
    b.r * 1.05,
  );
  g.addColorStop(0, c.light);
  g.addColorStop(0.35, c.hex);
  g.addColorStop(1, c.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.pos.x, b.pos.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  if (b.keeper) {
    ctx.strokeStyle = colorIdx === 6 ? '#2b1a0e' : '#ffffff';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.arc(b.pos.x, b.pos.y, b.r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawButton(ctx: CanvasRenderingContext2D, p: Vec, r: number, lift = 0): void {
  if (lift > 0) {
    ctx.fillStyle = `rgba(0,0,0,${0.3 - lift * 0.15})`;
    ctx.beginPath();
    ctx.ellipse(p.x + lift * 3, p.y + lift * 5, r, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const rr = r * (1 + lift * 0.6);
  const q = { x: p.x, y: p.y - lift * 6 };
  const g = ctx.createRadialGradient(q.x - rr * 0.3, q.y - rr * 0.3, rr * 0.1, q.x, q.y, rr);
  g.addColorStop(0, '#f6e7c8');
  g.addColorStop(1, '#b98a4e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6232';
  ctx.lineWidth = 0.25;
  ctx.stroke();
  ctx.fillStyle = '#6d4b24';
  const o = rr * 0.28;
  for (const [dx, dy] of [
    [-o, -o],
    [o, -o],
    [-o, o],
    [o, o],
  ]) {
    ctx.beginPath();
    ctx.arc(q.x + dx!, q.y + dy!, rr * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
}

function arrow(ctx: CanvasRenderingContext2D, from: Vec, to: Vec, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  const d = norm(sub(to, from));
  const n = { x: -d.y, y: d.x };
  const tip = add(to, scale(d, 2.2));
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(to.x + n.x * 1.4, to.y + n.y * 1.4);
  ctx.lineTo(to.x - n.x * 1.4, to.y - n.y * 1.4);
  ctx.closePath();
  ctx.fill();
}

export function render(
  ctx: CanvasRenderingContext2D,
  view: View,
  dpr: number,
  s: GameState,
  colors: [number, number],
  ov: Overlay,
  selectable: Set<string>,
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  applyTransform(ctx, view, dpr);
  drawField(ctx);
  const ph = s.phase;

  // Aufstellbereiche
  if (ph.name === 'kickoffSetup') {
    const def = ph.kicker === 0 ? 1 : 0;
    ctx.fillStyle = 'rgba(255,211,107,0.10)';
    if (def === 0) ctx.fillRect(FIELD.left, CENTER.y, 90, FIELD.bottom - CENTER.y);
    else ctx.fillRect(FIELD.left, FIELD.top, 90, CENTER.y - FIELD.top);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, CENTER_CIRCLE_R, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ph.name === 'penaltyKeeper') {
    const y = ph.shooter === 0 ? FIELD.top : FIELD.bottom;
    ctx.strokeStyle = 'rgba(255,211,107,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(GOAL.left, y);
    ctx.lineTo(GOAL.right, y);
    ctx.stroke();
  }
  if (s.phase.name === 'penaltyKeeper' || s.phase.name === 'penaltyShot') {
    ctx.fillStyle = 'rgba(20,40,20,0.22)';
    ctx.fillRect(1, 1.5, 98, 147);
  }

  for (const b of s.bodies) {
    if (b.kind !== 'piece' || b.hidden) continue;
    drawPiece(ctx, b, colors[b.team!], selectable.has(b.id) || ov.selected === b.id, ov.time);
  }

  // Ball
  const ball = getBall(s);
  if (ph.name === 'throwFlight') {
    const p = 1 - ph.t / THROW_FLIGHT_S;
    const pos = add(ph.from, scale(sub(ph.landing, ph.from), p));
    drawButton(ctx, pos, BALL_R, Math.sin(Math.PI * p));
  } else if (!ball.hidden) {
    drawButton(ctx, ball.pos, BALL_R);
  }

  // Zielhilfe Schnipser
  if (ov.aim) {
    const piece = s.bodies.find((b) => b.id === ov.aim!.pieceId);
    if (piece) {
      ctx.setLineDash([1.6, 1.2]);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(piece.pos.x, piece.pos.y);
      const back = sub(piece.pos, ov.aim.pull);
      ctx.lineTo(back.x, back.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const dir = norm(ov.aim.pull);
      if (len(dir) > 0) {
        const start = add(piece.pos, scale(dir, piece.r + 0.8));
        arrow(ctx, start, add(start, scale(dir, 4 + ov.aim.power * 22)), '#ffd36b', 1.1);
      }
    }
  }
  // Zielhilfe Wurf
  if (ov.throwTarget && ph.name === 'throw') {
    const from = ph.from;
    const t = ov.throwTarget;
    const d = len(sub(t, from));
    const mid = scale(add(from, t), 0.5);
    const perp = norm({ x: -(t.y - from.y), y: t.x - from.x });
    const ctrl = add(mid, scale(perp, d * 0.35));
    ctx.setLineDash([1.6, 1.2]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, t.x, t.y);
    ctx.stroke();
    ctx.strokeStyle = '#ffd36b';
    ctx.fillStyle = 'rgba(255,211,107,0.18)';
    ctx.beginPath();
    ctx.arc(t.x, t.y, scatterRadius(d), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Konfetti
  if (ov.confetti) {
    for (const c of ov.confetti) {
      ctx.save();
      ctx.translate(c.p.x, c.p.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-1.1, -0.6, 2.2, 1.2);
      ctx.restore();
    }
  }
}
