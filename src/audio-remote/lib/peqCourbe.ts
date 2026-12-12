/** Courbe PEQ 4 bandes (approx. cloche log) pour l’EQ graphique. Pas d’OSC ici. */

export type BandePeq = { freqHz: number; gainDb: number; q: number };

export const PEQ_FREQ_MIN = 20;
export const PEQ_FREQ_MAX = 20000;
export const PEQ_GAIN_MIN = -18;
export const PEQ_GAIN_MAX = 18;

export function peqDefaut(): BandePeq[] {
  return [
    { freqHz: 80, gainDb: 0, q: 0.7 },
    { freqHz: 400, gainDb: 0, q: 1.2 },
    { freqHz: 2500, gainDb: 0, q: 1.2 },
    { freqHz: 10000, gainDb: 0, q: 0.7 },
  ];
}

export function bornerFreq(hz: number): number {
  if (!Number.isFinite(hz)) return 1000;
  return Math.max(PEQ_FREQ_MIN, Math.min(PEQ_FREQ_MAX, hz));
}

export function bornerGain(db: number): number {
  if (!Number.isFinite(db)) return 0;
  return Math.max(PEQ_GAIN_MIN, Math.min(PEQ_GAIN_MAX, db));
}

export function bornerQ(q: number): number {
  if (!Number.isFinite(q)) return 1.4;
  return Math.max(0.1, Math.min(16, q));
}

export function freqVersX(freqHz: number, width: number): number {
  const logMin = Math.log10(PEQ_FREQ_MIN);
  const logMax = Math.log10(PEQ_FREQ_MAX);
  const t = (Math.log10(bornerFreq(freqHz)) - logMin) / (logMax - logMin);
  return t * Math.max(1, width);
}

export function xVersFreq(x: number, width: number): number {
  const logMin = Math.log10(PEQ_FREQ_MIN);
  const logMax = Math.log10(PEQ_FREQ_MAX);
  const t = Math.max(0, Math.min(1, x / Math.max(1, width)));
  return 10 ** (logMin + t * (logMax - logMin));
}

export function gainVersY(gainDb: number, height: number): number {
  const t = (PEQ_GAIN_MAX - bornerGain(gainDb)) / (PEQ_GAIN_MAX - PEQ_GAIN_MIN);
  return t * Math.max(1, height);
}

export function yVersGain(y: number, height: number): number {
  const t = Math.max(0, Math.min(1, y / Math.max(1, height)));
  return PEQ_GAIN_MAX - t * (PEQ_GAIN_MAX - PEQ_GAIN_MIN);
}

export function magnitudeDb(freqHz: number, bandes: BandePeq[]): number {
  let db = 0;
  for (const b of bandes) {
    const f0 = Math.max(1, b.freqHz);
    const x = Math.log2(Math.max(1, freqHz) / f0);
    const w = Math.max(0.15, b.q);
    db += b.gainDb * Math.exp(-0.5 * (x * w * 1.8) ** 2);
  }
  return db;
}

export function echantillonsCourbe(bandes: BandePeq[], n = 48): number[] {
  const logMin = Math.log10(PEQ_FREQ_MIN);
  const logMax = Math.log10(PEQ_FREQ_MAX);
  const out: number[] = [];
  const denom = Math.max(1, n - 1);
  for (let i = 0; i < n; i++) {
    const f = 10 ** (logMin + (i / denom) * (logMax - logMin));
    out.push(magnitudeDb(f, bandes));
  }
  return out;
}

export function formaterFreq(hz: number): string {
  if (hz >= 10000) return `${(hz / 1000).toFixed(1)} k`;
  if (hz >= 1000) return `${(hz / 1000).toFixed(2)} k`;
  return `${Math.round(hz)} Hz`;
}
