import type { GroupeRemote, MemoireRemote } from '../../types';

function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

export function numeroDepuisAdresseGroupe(address: string): number | null {
  const parts = address.split('/').filter(Boolean);
  const i = parts.findIndex(p => p.toLowerCase() === 'group');
  if (i < 0) return null;
  return num(parts[i + 1]);
}

export function fusionnerGroupeOsc(
  address: string,
  args: unknown[],
  actuel?: GroupeRemote
): GroupeRemote | null {
  const numero = numeroDepuisAdresseGroupe(address);
  if (numero == null || numero <= 0) return null;
  const base: GroupeRemote = actuel ?? {
    id: `g${numero}`,
    numero,
    label: `Groupe ${numero}`,
    canaux: actuel?.canaux ?? [],
  };
  const low = address.toLowerCase();
  if (low.includes('/channels/')) {
    const canaux = args.map(num).filter((n): n is number => n != null && n > 0 && n < 10000);
    return { ...base, canaux: canaux.length ? canaux : base.canaux };
  }
  const label = str(args[2]).trim();
  const extra = args.slice(3).map(num).filter((n): n is number => n != null && n > 0 && n < 10000);
  return {
    ...base,
    label: label || base.label,
    canaux: extra.length ? extra : base.canaux,
  };
}

export function memoireDepuisCueOsc(address: string, args: unknown[]): MemoireRemote | null {
  const parts = address.split('/').filter(Boolean);
  const i = parts.findIndex(p => p.toLowerCase() === 'cue');
  if (i < 0) return null;
  const liste = num(parts[i + 1]) ?? 1;
  const numero = num(parts[i + 2]) ?? num(args[0]);
  if (numero == null) return null;
  const label = str(args[2]).trim() || str(args[1]).trim() || `Mémoire ${numero}`;
  return { id: `c${liste}-${numero}`, liste, numero, label };
}
