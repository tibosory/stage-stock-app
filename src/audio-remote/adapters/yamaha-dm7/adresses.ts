/**
 * Adresses OSC Yamaha DM7 — spec V1.1.0 uniquement.
 * Exemples §1.4.2 : `/yosc:req/set/<Parameter ID>/<X>[/<Y>]` + argument typé.
 * Aucune adresse inventée.
 */

export const PORT_OSC_DM7 = 49900;

/** Capacités affichables — uniquement ce que la spec documente en `set`. */
export const CAPACITES_DM7 = {
  faders: true,
  mute: true,
  pan: true,
  haGain: true,
  toMix: true,
  dca: true,
  peq: true,
  scenes: true,
  metres: false,
  lectureEtat: false,
} as const;

export const INCH_MAX = 72;
export const MIX_MAX = 48;
export const DCA_MAX = 24;
export const PEQ_BANDS_INCH = 4;
export const TRANCHES_PAGE = 8;

export const P = {
  inchFader: 'MIXER:Current/InCh/Fader/Level',
  inchOn: 'MIXER:Current/InCh/Fader/On',
  inchPan: 'MIXER:Current/InCh/ToSt/Pan',
  inchHa: 'MIXER:Current/InCh/Port/HA/Gain',
  inchNom: 'MIXER:Current/InCh/Label/Name',
  inchToMixLevel: 'MIXER:Current/InCh/ToMix/Level',
  inchToMixOn: 'MIXER:Current/InCh/ToMix/On',
  inchToMixPan: 'MIXER:Current/InCh/ToMix/Pan',
  inchToMixPrePost: 'MIXER:Current/InCh/ToMix/PrePost',
  inchPeqOn: 'MIXER:Current/InCh/PEQ/On',
  inchPeqFreq: 'MIXER:Current/InCh/PEQ/Band/Freq',
  inchPeqGain: 'MIXER:Current/InCh/PEQ/Band/Gain',
  inchPeqQ: 'MIXER:Current/InCh/PEQ/Band/Q',
  inchPeqBypass: 'MIXER:Current/InCh/PEQ/Band/Bypass',
  inchPeqHighShelf: 'MIXER:Current/InCh/PEQ/HighShelving/On',
  inchPeqLowShelf: 'MIXER:Current/InCh/PEQ/LowShelving/On',
  inchCue: 'MIXER:Current/Cue/InCh/On',
  mixFader: 'MIXER:Current/Mix/Fader/Level',
  mixOn: 'MIXER:Current/Mix/Fader/On',
  mixNom: 'MIXER:Current/Mix/Label/Name',
  dcaFader: 'MIXER:Current/DCA/Fader/Level',
  dcaOn: 'MIXER:Current/DCA/Fader/On',
  dcaNom: 'MIXER:Current/DCA/Label/Name',
} as const;

export function adresseSet(paramId: string, x: number, y?: number): string {
  const base = `/yosc:req/set/${paramId}/${x}`;
  return y == null ? base : `${base}/${y}`;
}

export function formaterNumeroScene(n: number): string {
  const entier = Math.max(0, Math.min(499, Math.floor(n)));
  return `${entier}.00`;
}
