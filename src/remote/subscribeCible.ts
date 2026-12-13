import { nomOscParametre } from './adapters/eos/commandesEos';
import type { ParametreProjecteur } from './types';

/**
 * Filtres OSC conservant le ping. Un filtre « param seul » bloquerait /eos/out/ping.
 * Non vérifié sur Apex.
 */
export const FILTRES_OSC_FOCUS: readonly string[] = [
  '/eos/out/ping',
  '/eos/out/param',
  '/eos/out/get',
  '/eos/out/user',
  '/eos/out/cmd',
];

export function nomsOscASubscribe(parametres: readonly ParametreProjecteur[]): string[] {
  const out: string[] = [];
  for (const p of parametres) {
    const n = nomOscParametre(p);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

export function diffSubscribe(
  actuel: readonly string[],
  voulu: readonly string[]
): { activer: string[]; couper: string[] } {
  return {
    activer: voulu.filter(x => !actuel.includes(x)),
    couper: actuel.filter(x => !voulu.includes(x)),
  };
}

export function pingDansFiltres(filtres: readonly string[]): boolean {
  return filtres.some(a => a.toLowerCase().includes('/eos/out/ping'));
}

export function peutChangerSelection(verrou: boolean): boolean {
  return !verrou;
}
