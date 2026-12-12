/** Échelle fader Yamaha OSC : entier ×100 dB, −32768 = −∞, 1000 = +10 dB (spec table 1). */

export const FADER_INF = -32768;
export const FADER_MAX = 1000;
export const FADER_SCALE = 100;
export const FADER_DB_MIN_UI = -72;
export const FADER_DB_MAX_UI = 10;

export function dbVersEntier(db: number): number {
  if (!Number.isFinite(db) || db <= FADER_DB_MIN_UI) return FADER_INF;
  return Math.max(FADER_INF, Math.min(FADER_MAX, Math.round(db * FADER_SCALE)));
}

export function percentVersFader(p: number): number {
  const x = Math.max(0, Math.min(100, p));
  if (x <= 0) return FADER_INF;
  const db = FADER_DB_MIN_UI + ((FADER_DB_MAX_UI - FADER_DB_MIN_UI) * x) / 100;
  return dbVersEntier(db);
}

export function faderVersPercent(v: number): number {
  if (v <= FADER_INF) return 0;
  const db = v / FADER_SCALE;
  return Math.max(
    0,
    Math.min(100, Math.round(((db - FADER_DB_MIN_UI) / (FADER_DB_MAX_UI - FADER_DB_MIN_UI)) * 100))
  );
}

export function formaterDb(v: number): string {
  if (v <= FADER_INF) return '−∞';
  const db = v / FADER_SCALE;
  const signe = db > 0 ? '+' : '';
  return `${signe}${db.toFixed(1)} dB`;
}

/** HA gain : −600…6600, scale 100 dB. */
export function haVersEntier(db: number): number {
  return Math.max(-600, Math.min(6600, Math.round(db * 100)));
}

export function entierVersHa(v: number): number {
  return v / 100;
}

export function panVersEntier(p: number): number {
  return Math.max(-63, Math.min(63, Math.round(p)));
}

export function panVersPercent(p: number): number {
  return Math.max(0, Math.min(100, ((p + 63) / 126) * 100));
}

export function percentVersPan(pct: number): number {
  return panVersEntier((Math.max(0, Math.min(100, pct)) / 100) * 126 - 63);
}

export const HA_DB_MIN = -6;
export const HA_DB_MAX = 66;

export function haVersPercent(entier: number): number {
  const db = entierVersHa(entier);
  return Math.max(0, Math.min(100, ((db - HA_DB_MIN) / (HA_DB_MAX - HA_DB_MIN)) * 100));
}

export function percentVersHa(pct: number): number {
  const db = HA_DB_MIN + (Math.max(0, Math.min(100, pct)) / 100) * (HA_DB_MAX - HA_DB_MIN);
  return haVersEntier(db);
}

export function peqFreqVersEntier(hz: number): number {
  return Math.max(200, Math.min(200000, Math.round(hz * 10)));
}

export function peqGainVersEntier(db: number): number {
  return Math.max(-1800, Math.min(1800, Math.round(db * 10)));
}

export function peqQVersEntier(q: number): number {
  return Math.max(100, Math.min(16000, Math.round(q * 1000)));
}
