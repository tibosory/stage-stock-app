import type { CapaciteConsole, GroupeRemote, MemoireRemote, Projecteur } from '../types';

/**
 * Contrat d’un adaptateur console. Chaque marque implémente ses capacités.
 * Lot 2 : stub maquette uniquement, aucun réseau.
 */
export type IConsoleAdapter = {
  id: string;
  marque: string;
  capacites(): readonly CapaciteConsole[];
  aCapacite(c: CapaciteConsole): boolean;
};

export type CatalogueMaquette = {
  adapter: IConsoleAdapter;
  nomConsole: string;
  modele: string;
  version: string | null;
  projecteurs: Projecteur[];
  groupes: GroupeRemote[];
  memoires: MemoireRemote[];
};
