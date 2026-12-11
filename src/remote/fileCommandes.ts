/**
 * File de commandes lumière.
 * Lot 2 : aucune commande n’est envoyée. La file existe pour verrouiller
 * les règles de sécurité (pas de replay à la reconnexion).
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

export function peutEnvoyerCommandes(mode: 'idle' | 'maquette' | 'osc_pret'): boolean {
  return mode === 'osc_pret';
}
