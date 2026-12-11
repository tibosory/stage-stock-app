/** Perte de liaison : tout est jeté, rien n’est rejoué (scènes, mute, faders). */

export function viderFileSurPerteLiaison<T>(_file: T[]): T[] {
  return [];
}

export function peutEnvoyerCommandes(mode: 'idle' | 'maquette' | 'dm7', phase?: string): boolean {
  return mode === 'dm7' && (phase === 'pret' || phase === 'ouvert');
}
