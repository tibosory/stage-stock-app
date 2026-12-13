import { faderVersPercent } from '../adapters/yamaha-dm7/fader';

/** 8 voies en paysage, 4 en portrait pour laisser la place aux faders. */
export function tranchesParPage(paysage: boolean): number {
  return paysage ? 8 : 4;
}

/**
 * Hauteur de VU locale (0–100) d’après le fader.
 * La spec DM7 n’expose pas de mètres OSC : ce n’est pas un retour console.
 */
export function vuNiveauLocal(faderEntier: number, on: boolean): number {
  if (!on) return 0;
  return faderVersPercent(faderEntier);
}
