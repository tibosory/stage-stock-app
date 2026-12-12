import type { ApCapiContactRef, ApCapiSpectacleRef, ApPersonnelKind } from '../types/accueilPro';

const LIEU_SALLE_PREFIX = 'capi-lieu-salle:';
const LIEU_EXT_PREFIX = 'capi-lieu-ext:';

/** La ligne saison n’est pas un événement Accueil Pro. */
export function shouldMaterializeSpectacleRef(ref: Pick<ApCapiSpectacleRef, 'categorieCode'>): boolean {
  return (ref.categorieCode || '').toUpperCase() !== 'SAISON';
}

/** Personnel CAPI = équipe du lieu ; prestataires et contacts utiles = externes. */
export function personnelKindFromCapiContact(
  kind: ApCapiContactRef['kind'] | string | null | undefined,
): ApPersonnelKind {
  return kind === 'personnel' ? 'lieu' : 'externe';
}

export function spectacleDateKey(ref: Pick<ApCapiSpectacleRef, 'dateDebut' | 'dateFin'>): string {
  const debut = (ref.dateDebut || '').slice(0, 10);
  if (debut) return debut;
  const fin = (ref.dateFin || '').slice(0, 10);
  return fin || '1970-01-01';
}

/** Ids de lieu à essayer (préfixe salle / extérieur) quand le catalogue a un décalage. */
export function capiLieuRefIdCandidates(ref: Pick<ApCapiSpectacleRef, 'capiLieuRefId' | 'salleId'>): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (id: string) => {
    const t = id.trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    out.push(t);
  };
  push(ref.capiLieuRefId || '');
  const salleId = (ref.salleId || '').trim();
  if (salleId) {
    push(`${LIEU_SALLE_PREFIX}${salleId}`);
    push(`${LIEU_EXT_PREFIX}${salleId}`);
    if (salleId.startsWith(LIEU_SALLE_PREFIX) || salleId.startsWith(LIEU_EXT_PREFIX)) {
      push(salleId);
    }
  }
  return out;
}
