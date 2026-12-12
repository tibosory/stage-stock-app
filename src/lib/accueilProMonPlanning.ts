import { listAppUsersAll } from '../db/userDb';
import {
  listApCapiContactRefs,
  listApCapiDossierRefs,
  listApCapiSpectacleRefs,
} from '../db/capiAccueilProRefDb';
import { loadUserProfile } from './userProfileStorage';
import {
  collectPlanningCandidates,
  collectSlotsForPerson,
  hasMonPlanningIdentity,
  pickMatchingPerson,
  slotsForDate,
  type MonPlanningDossierSlice,
  type MonPlanningIdentity,
  type MonPlanningMatch,
  type MonPlanningSlot,
} from './accueilProMonPlanning.utils';
import type { AppUser } from '../types';

export type MonPlanningDay = {
  identity: MonPlanningIdentity;
  match: MonPlanningMatch | null;
  reason: 'no-identity' | 'no-match' | 'ok';
  slots: MonPlanningSlot[];
};

export async function loadMonPlanningIdentity(user: AppUser | null): Promise<MonPlanningIdentity> {
  const profile = await loadUserProfile();
  let email = profile.email?.trim() || user?.email?.trim() || '';
  if (!email && user?.id) {
    const rows = await listAppUsersAll();
    email = rows.find(r => r.id === user.id)?.email?.trim() || '';
  }
  return {
    prenom: profile.prenom?.trim() || '',
    nom: profile.nom?.trim() || '',
    email,
    displayName: user?.nom?.trim() || '',
  };
}

function buildDossierSlices(): Promise<MonPlanningDossierSlice[]> {
  return Promise.all([listApCapiDossierRefs(), listApCapiSpectacleRefs(), listApCapiContactRefs()]).then(
    ([dossiers, spectacles, contacts]) => {
      const titreByRef = new Map(spectacles.map(s => [s.id, s.titre]));
      const salleByRef = new Map(spectacles.map(s => [s.id, s.salleNom]));
      const emailByNom = new Map<string, string>();
      for (const c of contacts) {
        const em = c.email?.trim();
        if (em) emailByNom.set(c.nom.trim().toLowerCase(), em);
      }
      return dossiers.map((d): MonPlanningDossierSlice => {
        const equipe = (d.equipe ?? []).map(e => ({
          nom: e.nom,
          email: e.email ?? emailByNom.get(e.nom.trim().toLowerCase()) ?? null,
          id: e.id,
        }));
        const emailByEquipeNom = new Map(
          equipe
            .filter(e => e.email)
            .map(e => [e.nom.trim().toLowerCase(), e.email as string]),
        );
        return {
          capiSpectacleRefId: d.capiSpectacleRefId,
          spectacleTitre: titreByRef.get(d.capiSpectacleRefId) || d.compagnie || 'Spectacle',
          salleNom: salleByRef.get(d.capiSpectacleRefId) || null,
          equipe,
          planningPersonnel: (d.planningPersonnel ?? []).map(p => ({
            nom: p.nom,
            personnelId: p.personnelId,
            email: emailByEquipeNom.get(p.nom.trim().toLowerCase()) ?? emailByNom.get(p.nom.trim().toLowerCase()) ?? null,
            creneaux: p.creneaux ?? [],
          })),
        };
      });
    },
  );
}

export async function loadMonPlanningForDate(
  dateKey: string,
  user: AppUser | null,
): Promise<MonPlanningDay> {
  const identity = await loadMonPlanningIdentity(user);
  const slices = await buildDossierSlices();
  if (!hasMonPlanningIdentity(identity)) {
    return { identity, match: null, reason: 'no-identity', slots: [] };
  }
  const candidates = collectPlanningCandidates(slices);
  const match = pickMatchingPerson(identity, candidates);
  if (!match) {
    return { identity, match: null, reason: 'no-match', slots: [] };
  }
  const all = collectSlotsForPerson(match.person, slices);
  return { identity, match, reason: 'ok', slots: slotsForDate(all, dateKey) };
}
