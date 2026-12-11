import type { Projecteur } from '../../types';

/** Adresse DMX absolue 1-based → univers / adresse (512 canaux / univers). */
export function dmxAbsoluVersUniversAdresse(abs: number): { univers: number; adresse: number } {
  if (!Number.isFinite(abs) || abs <= 0) return { univers: 0, adresse: 0 };
  const a = Math.floor(abs);
  return {
    univers: Math.floor((a - 1) / 512) + 1,
    adresse: ((a - 1) % 512) + 1,
  };
}

function str(v: unknown): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  return '';
}

function num(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

/**
 * Réponse documentée :
 * /eos/out/get/patch/<canal>/<part>/list/<start>/<count>
 * args : index, UID, label, fabricant, type, addr début, addr intensité, niveau, gel, text1–10, parts, addr fin.
 */
export function projecteurDepuisPatchOsc(address: string, args: unknown[]): Projecteur | null {
  const parts = address.split('/').filter(Boolean);
  const patchAt = parts.findIndex(p => p.toLowerCase() === 'patch');
  if (patchAt < 0) return null;
  const canal = Number(parts[patchAt + 1]);
  if (!Number.isFinite(canal) || canal <= 0) return null;
  const label = str(args[2]).trim() || `Circuit ${canal}`;
  const fabricant = str(args[3]).trim();
  const type = str(args[4]).trim();
  const addrAbs = num(args[5]);
  const intensAddr = num(args[6]);
  const niveau = num(args[7]);
  const { univers, adresse } = dmxAbsoluVersUniversAdresse(addrAbs);
  return {
    id: String(canal),
    canal,
    label,
    fabricant: fabricant || '—',
    type: type || '—',
    univers,
    adresse,
    mode: '—',
    parametres: intensAddr > 0 || addrAbs > 0 ? ['intensite'] : [],
    intensite: niveau,
  };
}

export function extraireComptePatch(args: unknown[]): number {
  const n = num(args[0]);
  return n > 0 ? Math.floor(n) : 0;
}
