import { listApCapiReunionRefs, listApCapiTacheRefs } from '../db/capiAccueilProRefDb';
import { loadMonPlanningIdentity } from './accueilProMonPlanning';
import {
  hasMonPlanningIdentity,
  type MonPlanningIdentity,
  type MonPlanningMatch,
} from './accueilProMonPlanning.utils';
import {
  pickProjetMatch,
  reunionsForPerson,
  reunionsOnDate,
  tachesEcheanceProche,
  tachesForPerson,
} from './accueilProProjet.utils';
import type { ApCapiReunionRef, ApCapiTacheRef } from '../types/accueilPro';
import type { AppUser } from '../types';

export type ProjetPersonnel = {
  identity: MonPlanningIdentity;
  match: MonPlanningMatch | null;
  reason: 'no-identity' | 'no-match' | 'ok';
  reunions: ApCapiReunionRef[];
  taches: ApCapiTacheRef[];
  tachesEcheance: ApCapiTacheRef[];
};

export async function loadProjetPersonnel(user: AppUser | null): Promise<ProjetPersonnel> {
  const [identity, reunionsAll, tachesAll] = await Promise.all([
    loadMonPlanningIdentity(user),
    listApCapiReunionRefs(),
    listApCapiTacheRefs(),
  ]);
  if (!hasMonPlanningIdentity(identity)) {
    return { identity, match: null, reason: 'no-identity', reunions: [], taches: [], tachesEcheance: [] };
  }
  const match = pickProjetMatch(identity, reunionsAll, tachesAll);
  if (!match) {
    return { identity, match: null, reason: 'no-match', reunions: [], taches: [], tachesEcheance: [] };
  }
  const reunions = reunionsForPerson(match.person, reunionsAll);
  const taches = tachesForPerson(match.person, tachesAll);
  return {
    identity,
    match,
    reason: 'ok',
    reunions,
    taches,
    tachesEcheance: tachesEcheanceProche(taches),
  };
}

export function reunionsDuJour(projet: ProjetPersonnel, dateKey: string): ApCapiReunionRef[] {
  return reunionsOnDate(projet.reunions, dateKey);
}
