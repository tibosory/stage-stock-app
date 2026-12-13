/** Commandes LAN Panasonic PT-RZ120 — liste officielle (PON, QPW, OSH, IIS…). */

export function trameLan(commande: string, hashHex?: string): string {
  const cmd = commande.replace(/[\r\n]/g, '');
  const prefix = hashHex && hashHex.length === 32 ? `${hashHex}00` : '00';
  return `${prefix}${cmd}\r`;
}

export function parserReponseLan(brut: string): { ok: true; corps: string } | { ok: false; erreur: string } {
  const t = brut.trim();
  if (!t) return { ok: false, erreur: 'vide' };
  if (/^ERR[1-5A]$/i.test(t)) return { ok: false, erreur: t.toUpperCase() };
  const corps = t.replace(/^00/, '');
  return { ok: true, corps };
}

/** QPW : 000 / 001 — notice. */
export function parserQpw(corps: string): 'veille' | 'marche' | null {
  const c = corps.replace(/\s/g, '');
  if (c === '000' || c.endsWith('000')) return 'veille';
  if (c === '001' || c.endsWith('001')) return 'marche';
  return null;
}

/** QSH : 0 ouvert, 1 fermé. */
export function parserQsh(corps: string): 'ouvert' | 'ferme' | null {
  const c = corps.replace(/[^0-9]/g, '');
  if (c === '0') return 'ouvert';
  if (c === '1') return 'ferme';
  return null;
}

export const LAN = {
  puissanceOn: 'PON',
  puissanceOff: 'POF',
  queryPuissance: 'QPW',
  voletOuvert: 'OSH:0',
  voletFerme: 'OSH:1',
  queryVolet: 'QSH',
  source: (code: string) => `IIS:${code}`,
  querySource: 'QIN',
  lensHome: 'VXX:LNSI1=+00001',
  lensH: (sens: '+' | '-', vitesse: 'lent' | 'normal' | 'rapide') =>
    `VXX:LNSI2=${codeVitesse(sens, vitesse)}`,
  lensV: (sens: '+' | '-', vitesse: 'lent' | 'normal' | 'rapide') =>
    `VXX:LNSI3=${codeVitesse(sens, vitesse)}`,
  lensFocus: (sens: '+' | '-', vitesse: 'lent' | 'normal' | 'rapide') =>
    `VXX:LNSI4=${codeVitesse(sens, vitesse)}`,
  lensZoom: (sens: '+' | '-', vitesse: 'lent' | 'normal' | 'rapide') =>
    `VXX:LNSI5=${codeVitesse(sens, vitesse)}`,
  queryShiftH: 'QVX:LNSI7',
  queryShiftV: 'QVX:LNSI8',
  geometrie: (code: string) => `VXX:GMMI0=${code}`,
  queryGeometrie: 'QVX:GMMI0',
  presetImage: (code: string) => `VPM:${code}`,
  queryPresetImage: 'QPM',
} as const;

function codeVitesse(sens: '+' | '-', vitesse: 'lent' | 'normal' | 'rapide'): string {
  const table = {
    lent: { '+': '+00000', '-': '+00001' },
    normal: { '+': '+00100', '-': '+00101' },
    rapide: { '+': '+00200', '-': '+00201' },
  } as const;
  return table[vitesse][sens];
}

export function parserGreetingNtcontrol(ligne: string): { mode: 0 | 1; alea: string | null } | null {
  const t = ligne.trim();
  const m0 = /^NTCONTROL\s+0\b/i.exec(t);
  if (m0) return { mode: 0, alea: null };
  const m1 = /^NTCONTROL\s+1\s+([0-9a-fA-F]{8})\b/.exec(t);
  if (m1) return { mode: 1, alea: m1[1]!.toLowerCase() };
  return null;
}
