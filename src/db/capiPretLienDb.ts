import { getDB } from './database';
import type { CapiPretLien } from '../lib/capiPretLien';

export async function listCapiPretLiens(): Promise<CapiPretLien[]> {
  const db = await getDB();
  try {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT id, kind, libelle, detail, date_debut, date_fin, capi_ref
       FROM capi_pret_liens
       ORDER BY date_debut ASC, libelle COLLATE NOCASE ASC`,
    );
    return rows
      .filter(r => (r.kind === 'spectacle' || r.kind === 'evenement') && r.capi_ref && r.libelle)
      .map(r => ({
        id: String(r.id),
        kind: r.kind as CapiPretLien['kind'],
        libelle: String(r.libelle),
        detail: r.detail != null && String(r.detail).trim() ? String(r.detail) : null,
        date_debut: r.date_debut != null ? String(r.date_debut) : null,
        date_fin: r.date_fin != null ? String(r.date_fin) : null,
        capi_ref: String(r.capi_ref),
      }));
  } catch {
    return [];
  }
}
