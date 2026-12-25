import type { DesignId } from './cards';
import type { DrawCount, GameState } from './game';

export interface Settings {
  design: DesignId;
  table: 'gruen' | 'blau' | 'rot' | 'graphit';
  drawCount: DrawCount;
  leftHanded: boolean;
  fourColor: boolean;
  autoFinish: boolean;
  showStats: boolean;
  sound: boolean;
  volume: number;
  vibration: boolean;
}

export interface Session {
  state: GameState;
  history: GameState[];
  seconds: number;
  counted: boolean;
}

export interface Stats {
  played: number;
  won: number;
  streak: number;
  bestSeconds: number | null;
  bestScore: number;
}

export const defaultSettings: Settings = {
  design: 'klassik',
  table: 'gruen',
  drawCount: 1,
  leftHanded: false,
  fourColor: false,
  autoFinish: true,
  showStats: true,
  sound: true,
  volume: 0.7,
  vibration: true,
};

export const defaultStats: Stats = { played: 0, won: 0, streak: 0, bestSeconds: null, bestScore: 0 };

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(`solitaer.${key}`) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(`solitaer.${key}`, JSON.stringify(value));
  } catch {
    // Speicher voll oder gesperrt (privater Modus): Spiel läuft ohne Speichern weiter.
  }
}

export const loadSettings = (): Settings => ({ ...defaultSettings, ...read<Settings>('settings') });
export const saveSettings = (s: Settings) => write('settings', s);
export const loadStats = (): Stats => ({ ...defaultStats, ...read<Stats>('stats') });
export const saveStats = (s: Stats) => write('stats', s);
export const loadSession = () => read<Session>('session');
export const saveSession = (s: Session) => write('session', s);
