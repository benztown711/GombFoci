import { DEFAULT_SETTINGS, type Formation, type Settings } from '../core/game';

export const PALETTE: { name: string; hex: string; dark: string; light: string }[] = [
  { name: 'Rot', hex: '#d63a2f', dark: '#5c0f0a', light: '#ffd2c8' },
  { name: 'Blau', hex: '#2f5fd6', dark: '#0d2459', light: '#d8e6ff' },
  { name: 'Grün', hex: '#2f9e57', dark: '#0d3d20', light: '#d4f5de' },
  { name: 'Gelb', hex: '#f2b632', dark: '#6b4a05', light: '#fff1c9' },
  { name: 'Orange', hex: '#e8742c', dark: '#5e2a08', light: '#ffe0c9' },
  { name: 'Lila', hex: '#7a3fc4', dark: '#2c0f52', light: '#ead9ff' },
  { name: 'Weiß', hex: '#f5f5f0', dark: '#8f8f86', light: '#ffffff' },
  { name: 'Schwarz', hex: '#1d1d1d', dark: '#000000', light: '#7a7a7a' },
];

export interface AppSettings {
  names: [string, string];
  colors: [number, number];
  formation: Formation;
  matchSeconds: number;
  turnSeconds: number;
  sound: boolean;
}

const KEY = 'gombfoci.settings.v1';

/** Vorauswahl der Formation nach Bildschirmgröße (spieleinrichtung: Formation wählen) */
export function defaultFormation(width: number, height: number): Formation {
  return Math.min(width, height) < 600 ? '2+1' : '3+1';
}

export function defaults(width: number, height: number): AppSettings {
  return {
    names: ['Heim', 'Gast'],
    colors: [0, 1],
    formation: defaultFormation(width, height),
    matchSeconds: DEFAULT_SETTINGS.matchSeconds,
    turnSeconds: DEFAULT_SETTINGS.turnSeconds,
    sound: true,
  };
}

export function loadSettings(width: number, height: number): AppSettings {
  const d = defaults(width, height);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw) as Partial<AppSettings>;
    const merged = { ...d, ...s } as AppSettings;
    if (merged.colors[0] === merged.colors[1]) merged.colors = [0, 1];
    return merged;
  } catch {
    return d;
  }
}

export function saveSettings(s: AppSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Speicher nicht verfügbar (z. B. privater Modus): ignorieren
  }
}

export function toGameSettings(s: AppSettings): Settings {
  return { formation: s.formation, matchSeconds: s.matchSeconds, turnSeconds: s.turnSeconds };
}
