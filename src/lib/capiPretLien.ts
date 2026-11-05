/** Même préfixes que Régie-Tech (`capiSpectacleId:` / `capiEvenementId:` dans le commentaire du prêt). */

export const CAPI_SPECTACLE_COMMENT_PREFIX = 'capiSpectacleId:';
export const CAPI_EVENEMENT_COMMENT_PREFIX = 'capiEvenementId:';

export type CapiPretLien = {
  id: string;
  kind: 'spectacle' | 'evenement';
  libelle: string;
  detail: string | null;
  date_debut: string | null;
  date_fin: string | null;
  capi_ref: string;
};

export function lienKeyDepuisCommentaire(commentaire: string | null | undefined): string {
  if (!commentaire?.trim()) return '';
  for (const line of commentaire.split('\n')) {
    const t = line.trim();
    if (t.startsWith(CAPI_SPECTACLE_COMMENT_PREFIX)) {
      const id = t.slice(CAPI_SPECTACLE_COMMENT_PREFIX.length).trim();
      if (id) return `spectacle:${id}`;
    }
    if (t.startsWith(CAPI_EVENEMENT_COMMENT_PREFIX)) {
      const id = t.slice(CAPI_EVENEMENT_COMMENT_PREFIX.length).trim();
      if (id) return `evenement:${id}`;
    }
  }
  return '';
}

export function noteSansLien(commentaire: string | null | undefined): string {
  if (!commentaire) return '';
  return commentaire
    .split('\n')
    .filter(line => {
      const t = line.trim();
      return !t.startsWith(CAPI_SPECTACLE_COMMENT_PREFIX) && !t.startsWith(CAPI_EVENEMENT_COMMENT_PREFIX);
    })
    .join('\n')
    .trim();
}

export function composeCommentaireLien(lienKey: string, note: string): string | undefined {
  const extra = note.trim();
  const sep = lienKey.indexOf(':');
  const kind = sep >= 0 ? lienKey.slice(0, sep) : '';
  const id = sep >= 0 ? lienKey.slice(sep + 1).trim() : '';
  let base = '';
  if (kind === 'spectacle' && id) base = `${CAPI_SPECTACLE_COMMENT_PREFIX}${id}`;
  else if (kind === 'evenement' && id) base = `${CAPI_EVENEMENT_COMMENT_PREFIX}${id}`;
  if (!base) return extra || undefined;
  return extra ? `${base}\n${extra}` : base;
}

export function capiRefDepuisCommentaire(commentaire: string | null | undefined): string | null {
  const key = lienKeyDepuisCommentaire(commentaire);
  const sep = key.indexOf(':');
  if (sep < 0) return null;
  const id = key.slice(sep + 1).trim();
  return id || null;
}
