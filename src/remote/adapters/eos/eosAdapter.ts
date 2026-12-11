import type { IConsoleAdapter } from '../types';
import type { CapaciteConsole, GroupeRemote, MemoireRemote, Projecteur } from '../../types';
import type { CatalogueMaquette } from '../types';
import type { EosInfo } from './eosClient';

const CAPACITES_LOT4: readonly CapaciteConsole[] = [
  'connexion',
  'patchLire',
  'projecteurs',
  'selection',
  'intensite',
  'couleur',
  'panTilt',
  'parametres',
  'groupes',
  'cues',
];

export const eosAdapterLot3: IConsoleAdapter = {
  id: 'etc-eos-osc',
  marque: 'ETC Eos',
  capacites: () => CAPACITES_LOT4,
  aCapacite: c => CAPACITES_LOT4.includes(c),
};

export function catalogueDepuisEos(
  info: EosInfo,
  projecteurs: Projecteur[],
  groupes: GroupeRemote[] = [],
  memoires: MemoireRemote[] = []
): CatalogueMaquette {
  return {
    adapter: eosAdapterLot3,
    nomConsole: info.host,
    modele: 'ETC Eos',
    version: info.versionEos,
    projecteurs,
    groupes,
    memoires,
  };
}
