/** Courbe PEQ + coupe-bas / coupe-haut (Butterworth) pour l’affichage. Pas d’OSC ici. */

export type BandePeq = { freqHz: number; gainDb: number; q: number };
export type OrdreCoupe = 1 | 2 | 3 | 4;
export type FiltreCoupe = { on: boolean; freqHz: number; ordre: OrdreCoupe };
export type PeqCible = { kind: 'bande'; index: number } | { kind: 'hpf' } | { kind: 'lpf' };

export type PeqEtat = {
  bandes: BandePeq[];
  bypass: boolean[];
  shelfLo: boolean;
  shelfHi: boolean;
  hpf: FiltreCoupe;
  lpf: FiltreCoupe;
};

export const PEQ_FREQ_MIN = 20;
export const PEQ_FREQ_MAX = 20000;
export const PEQ_GAIN_MIN = -18;
export const PEQ_GAIN_MAX = 18;
export const ORDRES_COUPE: OrdreCoupe[] = [1, 2, 3, 4];

export function peqDefaut(): BandePeq[] {
  return etatPeqDefaut().bandes;
}

export function etatPeqDefaut(): PeqEtat {
  return {
    bandes: [
      { freqHz: 80, gainDb: 0, q: 0.7 },
      { freqHz: 400, gainDb: 0, q: 1.2 },
      { freqHz: 2500, gainDb: 0, q: 1.2 },
      { freqHz: 10000, gainDb: 0, q: 0.7 },
    ],
    bypass: [false, false, false, false],
    shelfLo: false,
    shelfHi: false,
    hpf: { on: false, freqHz: 80, ordre: 2 },
    lpf: { on: false, freqHz: 16000, ordre: 2 },
  };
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

export function bornerOrdre(n: number): OrdreCoupe {
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

export function penteDbParOct(ordre: OrdreCoupe): number {
  return ordre * 6;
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

/** Butterworth coupe-bas (HPF) : 6/12/18/24 dB/oct. */
export function hpfDb(freqHz: number, fc: number, ordre: OrdreCoupe): number {
  const r = Math.max(1e-9, freqHz) / Math.max(1, fc);
  const mag = 1 / Math.sqrt(1 + r ** (-2 * ordre));
  return 20 * Math.log10(Math.max(1e-12, mag));
}

/** Butterworth coupe-haut (LPF). */
export function lpfDb(freqHz: number, fc: number, ordre: OrdreCoupe): number {
  const r = Math.max(1e-9, freqHz) / Math.max(1, fc);
  const mag = 1 / Math.sqrt(1 + r ** (2 * ordre));
  return 20 * Math.log10(Math.max(1e-12, mag));
}

function peakDb(freqHz: number, f0: number, gainDb: number, q: number): number {
  if (Math.abs(gainDb) < 0.02) return 0;
  const x = Math.log2(Math.max(1e-9, freqHz) / Math.max(1, f0));
  const w = Math.max(0.12, q);
  return gainDb * Math.exp(-0.5 * (x * w * 1.6) ** 2);
}

function lowShelfDb(freqHz: number, f0: number, gainDb: number, q: number): number {
  if (Math.abs(gainDb) < 0.02) return 0;
  const A = 10 ** (gainDb / 20);
  const s = (Math.max(1e-9, freqHz) / Math.max(1, f0)) ** (2 * Math.max(0.35, q));
  const mag = Math.sqrt((A * A + s) / (1 + s));
  return 20 * Math.log10(Math.max(1e-12, mag));
}

function highShelfDb(freqHz: number, f0: number, gainDb: number, q: number): number {
  if (Math.abs(gainDb) < 0.02) return 0;
  const A = 10 ** (gainDb / 20);
  const s = (Math.max(1, f0) / Math.max(1e-9, freqHz)) ** (2 * Math.max(0.35, q));
  const mag = Math.sqrt((A * A + s) / (1 + s));
  return 20 * Math.log10(Math.max(1e-12, mag));
}

export function magnitudeDb(freqHz: number, bandes: BandePeq[]): number {
  return magnitudeEtat(freqHz, { ...etatPeqDefaut(), bandes });
}

export function magnitudeEtat(freqHz: number, etat: PeqEtat): number {
  let db = 0;
  if (etat.hpf.on) db += hpfDb(freqHz, etat.hpf.freqHz, etat.hpf.ordre);
  if (etat.lpf.on) db += lpfDb(freqHz, etat.lpf.freqHz, etat.lpf.ordre);
  etat.bandes.forEach((b, i) => {
    if (etat.bypass[i]) return;
    const shelf = (i === 0 && etat.shelfLo) || (i === etat.bandes.length - 1 && etat.shelfHi);
    if (shelf && i === 0) db += lowShelfDb(freqHz, b.freqHz, b.gainDb, b.q);
    else if (shelf) db += highShelfDb(freqHz, b.freqHz, b.gainDb, b.q);
    else db += peakDb(freqHz, b.freqHz, b.gainDb, b.q);
  });
  return db;
}

export function echantillonsCourbe(bandes: BandePeq[], n = 48): number[] {
  return echantillonsEtat({ ...etatPeqDefaut(), bandes }, n);
}

export function echantillonsEtat(etat: PeqEtat, n = 96): number[] {
  const logMin = Math.log10(PEQ_FREQ_MIN);
  const logMax = Math.log10(PEQ_FREQ_MAX);
  const out: number[] = [];
  const denom = Math.max(1, n - 1);
  for (let i = 0; i < n; i++) {
    const f = 10 ** (logMin + (i / denom) * (logMax - logMin));
    out.push(magnitudeEtat(f, etat));
  }
  return out;
}

export function formaterFreq(hz: number): string {
  if (hz >= 10000) return `${(hz / 1000).toFixed(1)} kHz`;
  if (hz >= 1000) return `${(hz / 1000).toFixed(2)} kHz`;
  return `${Math.round(hz)} Hz`;
}

export function formaterPente(ordre: OrdreCoupe): string {
  return `${penteDbParOct(ordre)} dB/oct`;
}
