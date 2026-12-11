import type { IConsoleAdapter } from '../types';
import type { CapaciteConsole, Projecteur } from '../../types';
import type { CatalogueMaquette } from '../types';
import type { EosInfo } from './eosClient';

const CAPACITES_LOT3: readonly CapaciteConsole[] = ['connexion', 'patchLire', 'projecteurs'];

export const eosAdapterLot3: IConsoleAdapter = {
  id: 'etc-eos-osc',
  marque: 'ETC Eos',
  capacites: () => CAPACITES_LOT3,
  aCapacite: c => CAPACITES_LOT3.includes(c),
};

export function catalogueDepuisEos(info: EosInfo, projecteurs: Projecteur[]): CatalogueMaquette {
  return {
    adapter: eosAdapterLot3,
    nomConsole: info.host,
    modele: 'ETC Eos',
    version: info.versionEos,
    projecteurs,
    groupes: [],
    memoires: [],
  };
}
