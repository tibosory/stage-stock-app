import { faderVersPercent } from '../adapters/yamaha-dm7/fader';

/** Disposition Mix / bus de retour selon la taille et le sens de l’écran. */

export type MixDisposition = {
  paysage: boolean;
  /** Voies visibles d’un coup (le reste par pages). */
  tranches: number;
  stripW: number;
  inspectorW: number;
  compact: boolean;
  /** SEL et CUE sur une rangée pour gagner de la hauteur. */
  keysEnRangee: boolean;
  /** SEL, CUE et ON sur une seule rangée (paysage bas). */
  keysUneRangee: boolean;
  /** Hauteur imposée de la piste (ne doit pas se comprimer). */
  faderMinH: number;
  /** Inspecteur HA/Pan sous les faders (portrait haut seulement). */
  inspectorPortrait: boolean;
};

export type BusDisposition = {
  colonnes: number;
  lignes: number;
  cote: number;
};

const GAP = 6;

export function dispositionMix(largeur: number, hauteur: number): MixDisposition {
  const w = Math.max(1, Math.round(largeur));
  const h = Math.max(1, Math.round(hauteur));
  const paysage = w > h;
  const compact = h < 520;
  const keysUneRangee = true;
  const keysEnRangee = true;
  const inspectorW = paysage ? Math.round(Math.min(176, Math.max(132, w * 0.22))) : w;
  const dispoStrips = paysage ? Math.max(1, w - inspectorW) : w;
  const minStrip = compact ? 76 : 88;
  const maxStrip = paysage ? 132 : 160;
  let tranches = 8;
  if (!paysage) {
    tranches = w >= 520 ? 6 : 4;
  } else if (dispoStrips / 8 < minStrip) {
    tranches = Math.max(4, Math.floor(dispoStrips / minStrip));
  }
  const inner = Math.max(1, dispoStrips - 12 - GAP * Math.max(0, tranches - 1));
  const stripW = Math.max(minStrip, Math.min(maxStrip, Math.floor(inner / tranches)));
  const chrome = paysage ? 132 : 188;
  const faderMinH = paysage
    ? Math.max(176, h - chrome)
    : Math.max(240, Math.min(h - chrome, 480));
  const inspectorPortrait = !paysage && h >= 780;
  return {
    paysage,
    tranches,
    stripW,
    inspectorW,
    compact,
    keysEnRangee,
    keysUneRangee,
    faderMinH,
    inspectorPortrait,
  };
}

/** Grille de tous les bus Mix, entièrement visible (sans défilement). */
export function dispositionBus(largeur: number, hauteurMax: number, n = 48): BusDisposition {
  const w = Math.max(1, Math.round(largeur));
  const h = Math.max(48, Math.round(hauteurMax));
  let meilleur: BusDisposition = { colonnes: 8, lignes: Math.ceil(n / 8), cote: 28 };
  for (const colonnes of [16, 12, 8, 10, 6]) {
    const lignes = Math.ceil(n / colonnes);
    const coteW = Math.floor((w - GAP * Math.max(0, colonnes - 1)) / colonnes);
    const coteH = Math.floor((h - GAP * Math.max(0, lignes - 1)) / lignes);
    const cote = Math.max(28, Math.min(56, Math.min(coteW, coteH)));
    const tient = cote * colonnes + GAP * (colonnes - 1) <= w && cote * lignes + GAP * (lignes - 1) <= h;
    if (tient && cote >= meilleur.cote) {
      meilleur = { colonnes, lignes, cote };
    }
  }
  return meilleur;
}

export type CoucheMix = {
  page: number;
  debut: number;
  fin: number;
  libelle: string;
};

/** Couches type console : CH 1–8, MIX 1–8… */
export function couchesMix(nbVoies: number, tranches: number, prefix = ''): CoucheMix[] {
  const t = Math.max(1, Math.round(tranches));
  const n = Math.max(0, Math.round(nbVoies));
  if (n === 0) return [];
  const pages = Math.ceil(n / t);
  const out: CoucheMix[] = [];
  for (let i = 0; i < pages; i++) {
    const debut = i * t + 1;
    const fin = Math.min(n, (i + 1) * t);
    const num = debut === fin ? `${debut}` : `${debut}–${fin}`;
    out.push({
      page: i,
      debut,
      fin,
      libelle: prefix ? `${prefix} ${num}` : num,
    });
  }
  return out;
}

/** Hauteur de VU locale (0–100) d’après le fader. Pas un retour console (spec sans mètres). */
export function vuNiveauLocal(faderEntier: number, on: boolean): number {
  if (!on) return 0;
  return faderVersPercent(faderEntier);
}
