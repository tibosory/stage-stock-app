/**
 * File de commandes lumière.
 * Perte de liaison : tout est jeté, rien n’est rejoué.
 */

export type CommandeRemote = {
  id: string;
  kind: 'intensite' | 'parametre' | 'couleur' | 'cue' | 'sub' | 'extinction';
  cible: string;
  createdAt: number;
};

export function creerFileVide(): CommandeRemote[] {
  return [];
}

/** Perte de liaison : on jette tout, on ne rejoue rien. */
export function viderFileSurPerteLiaison(_file: CommandeRemote[]): CommandeRemote[] {
  return [];
}

export function peutEnvoyerCommandes(
  mode: 'idle' | 'maquette' | 'eos' | 'osc_pret',
  phase?: string
): boolean {
  if (mode === 'osc_pret') return true;
  return mode === 'eos' && phase === 'pret';
}
