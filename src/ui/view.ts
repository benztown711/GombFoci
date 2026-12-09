import type { Vec } from '../core/vec';

/** Abbildung logischer Feldkoordinaten auf den Bildschirm (spielfeld: Ausrichtung nach Bildschirm) */
export interface View {
  landscape: boolean;
  scale: number;
  ox: number;
  oy: number;
}

export function computeView(w: number, h: number): View {
  const landscape = w > h;
  const ww = landscape ? 150 : 100;
  const wh = landscape ? 100 : 150;
  const scale = Math.min(w / ww, h / wh);
  return { landscape, scale, ox: (w - ww * scale) / 2, oy: (h - wh * scale) / 2 };
}

export function toScreen(v: View, p: Vec): Vec {
  return v.landscape
    ? { x: v.ox + p.y * v.scale, y: v.oy + (100 - p.x) * v.scale }
    : { x: v.ox + p.x * v.scale, y: v.oy + p.y * v.scale };
}

export function toWorld(v: View, s: Vec): Vec {
  const a = (s.x - v.ox) / v.scale;
  const b = (s.y - v.oy) / v.scale;
  return v.landscape ? { x: 100 - b, y: a } : { x: a, y: b };
}

/** Canvas-Transformation, damit in Weltkoordinaten gezeichnet werden kann */
export function applyTransform(ctx: CanvasRenderingContext2D, v: View, dpr: number): void {
  const s = v.scale * dpr;
  if (v.landscape) ctx.setTransform(0, -s, s, 0, v.ox * dpr, (v.oy + 100 * v.scale) * dpr);
  else ctx.setTransform(s, 0, 0, s, v.ox * dpr, v.oy * dpr);
}
