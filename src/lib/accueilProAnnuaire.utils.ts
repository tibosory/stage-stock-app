import type { ApCapiContactRef } from '../types/accueilPro';

export type AnnuaireFilter =
  | 'tous'
  | 'PERMANENT'
  | 'INTERMITTENT'
  | 'COMPAGNIE'
  | 'prestataire'
  | 'contact_utile'
  | 'autres';

export const ANNUAIRE_FILTERS: AnnuaireFilter[] = [
  'tous',
  'PERMANENT',
  'INTERMITTENT',
  'COMPAGNIE',
  'prestataire',
  'contact_utile',
  'autres',
];

const PERSONNEL_STATUTS = new Set([
  'PERMANENT',
  'INTERMITTENT',
  'COMPAGNIE',
  'VACATAIRE',
  'INTERIM',
  'EXTERNE',
  'STAGIAIRE',
]);

const MAIN_PERSONNEL_FILTERS = new Set(['PERMANENT', 'INTERMITTENT', 'COMPAGNIE']);

export function contactStatut(ref: Pick<ApCapiContactRef, 'statut'>): string {
  return (ref.statut ?? '').trim().toUpperCase();
}

export function contactMatchesAnnuaireFilter(
  ref: Pick<ApCapiContactRef, 'kind' | 'statut'>,
  filter: AnnuaireFilter,
): boolean {
  if (filter === 'tous') return true;
  if (filter === 'prestataire') return ref.kind === 'prestataire';
  if (filter === 'contact_utile') return ref.kind === 'contact_utile';
  if (filter === 'PERMANENT' || filter === 'INTERMITTENT' || filter === 'COMPAGNIE') {
    return ref.kind === 'personnel' && contactStatut(ref) === filter;
  }
  if (filter === 'autres') {
    if (ref.kind !== 'personnel') return false;
    const st = contactStatut(ref);
    return !MAIN_PERSONNEL_FILTERS.has(st);
  }
  return true;
}

function foldSearch(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

export function contactMatchesAnnuaireSearch(
  ref: Pick<ApCapiContactRef, 'nom' | 'role' | 'organisation' | 'telephone' | 'email'>,
  query: string,
): boolean {
  const q = foldSearch(query.trim());
  if (!q) return true;
  return foldSearch(
    [ref.nom, ref.role, ref.organisation, ref.telephone, ref.email].filter(Boolean).join(' '),
  ).includes(q);
}

export function capiPersonnelId(ref: Pick<ApCapiContactRef, 'id'>): string {
  return `capi-tm:${ref.id}`;
}

export function isKnownPersonnelStatut(statut: string | null | undefined): boolean {
  return PERSONNEL_STATUTS.has((statut ?? '').trim().toUpperCase());
}
