/** Filtre personnel des réunions / tâches Gestion de projet reçues du catalogue. */

import {
  pickMatchingPerson,
  samePerson,
  type MonPlanningIdentity,
  type MonPlanningMatch,
  type MonPlanningPerson,
} from './accueilProMonPlanning.utils';
import type { ApCapiPersonneConcernee, ApCapiReunionRef, ApCapiTacheRef } from '../types/accueilPro';

export const JOURS_ECHEANCE_PROCHE = 7;
export const JOURS_ECHEANCE_URGENTE = 3;

export type NiveauEcheance = 'retard' | 'urgent' | 'proche';

export function parsePersonnesJson(raw: string | null | undefined): ApCapiPersonneConcernee[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object' && !Array.isArray(p))
      .map((p) => ({
        personnelId: p.personnelId != null ? String(p.personnelId) : null,
        prestataireId: p.prestataireId != null ? String(p.prestataireId) : null,
        nom: String(p.nom ?? '').trim(),
        email: p.email != null ? String(p.email) : null,
        role: p.role != null ? String(p.role) : null,
      }))
      .filter((p) => p.nom);
  } catch {
    return [];
  }
}

export function personIsConcerned(match: MonPlanningPerson, people: ApCapiPersonneConcernee[]): boolean {
  return people.some((p) => samePerson(match, p));
}

export function collectProjetCandidates(
  reunions: ApCapiReunionRef[],
  taches: ApCapiTacheRef[],
): MonPlanningPerson[] {
  const byKey = new Map<string, MonPlanningPerson>();
  const merge = (p: ApCapiPersonneConcernee) => {
    const email = (p.email ?? '').trim().toLowerCase();
    const id = p.personnelId?.trim() || '';
    const nom = p.nom.trim();
    const key = id ? `id:${id}` : email ? `email:${email}` : nom ? `nom:${nom.toLowerCase()}` : '';
    if (!key) return;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { nom, email: email || null, personnelId: id || null });
      return;
    }
    if (!prev.email && email) prev.email = email;
    if (!prev.personnelId && id) prev.personnelId = id;
  };
  for (const r of reunions) r.participants.forEach(merge);
  for (const t of taches) t.concerne.forEach(merge);
  return [...byKey.values()];
}

export function pickProjetMatch(
  identity: MonPlanningIdentity,
  reunions: ApCapiReunionRef[],
  taches: ApCapiTacheRef[],
): MonPlanningMatch | null {
  return pickMatchingPerson(identity, collectProjetCandidates(reunions, taches));
}

export function reunionsForPerson(match: MonPlanningPerson, reunions: ApCapiReunionRef[]): ApCapiReunionRef[] {
  return reunions
    .filter((r) => personIsConcerned(match, r.participants))
    .sort((a, b) => a.dateHeure.localeCompare(b.dateHeure));
}

export function tachesForPerson(match: MonPlanningPerson, taches: ApCapiTacheRef[]): ApCapiTacheRef[] {
  return taches.filter((t) => personIsConcerned(match, t.concerne));
}

export function reunionsOnDate(reunions: ApCapiReunionRef[], dateKey: string): ApCapiReunionRef[] {
  const day = dateKey.slice(0, 10);
  return reunions.filter((r) => r.dateKey === day);
}

export function joursEntre(dateKey: string, maintenant: Date): number {
  const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return 0;
  const jour = (dt: Date) => Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - jour(maintenant)) / 86_400_000);
}

export function niveauEcheance(dateKey: string | null | undefined, maintenant = new Date()): NiveauEcheance | null {
  if (!dateKey) return null;
  const jours = joursEntre(dateKey, maintenant);
  if (jours < 0) return 'retard';
  if (jours <= JOURS_ECHEANCE_URGENTE) return 'urgent';
  if (jours <= JOURS_ECHEANCE_PROCHE) return 'proche';
  return null;
}

export function tachesEcheanceProche(taches: ApCapiTacheRef[], maintenant = new Date()): ApCapiTacheRef[] {
  return taches.filter((t) => niveauEcheance(t.dateEcheance, maintenant) != null);
}

export function reunionStatutLabel(statut: string): string {
  if (statut === 'A_PREPARER') return 'À préparer';
  if (statut === 'EN_COURS') return 'En cours';
  if (statut === 'TERMINEE') return 'Terminée';
  return statut;
}

export function tachePrioriteLabel(priorite: string): string {
  if (priorite === 'BASSE') return 'Basse';
  if (priorite === 'NORMALE') return 'Normale';
  if (priorite === 'HAUTE') return 'Haute';
  if (priorite === 'URGENTE') return 'Urgente';
  return priorite;
}

export function rolePersonneLabel(role: string | null | undefined): string {
  if (role === 'animateur') return 'Animateur';
  if (role === 'secretaire') return 'Secrétaire';
  if (role === 'responsable') return 'Responsable';
  if (role === 'membre') return 'Membre';
  if (role === 'participant') return 'Participant';
  return role?.trim() || '';
}
