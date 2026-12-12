export type CapiProjetNotification = {
  id: string;
  kind: string;
  tableauId: string;
  tableauNom: string;
  carteId: string | null;
  carteTitre: string | null;
  texte: string;
  auteur: string | null;
  dateEcheance: string | null;
  joursRestants: number | null;
  niveau: string;
};

function mapRow(r: Record<string, unknown>): CapiProjetNotification {
  return {
    id: String(r.id),
    kind: String(r.kind ?? 'commentaire'),
    tableauId: String(r.tableau_id ?? ''),
    tableauNom: String(r.tableau_nom ?? ''),
    carteId: r.carte_id != null && String(r.carte_id).trim() ? String(r.carte_id) : null,
    carteTitre: r.carte_titre != null ? String(r.carte_titre) : null,
    texte: String(r.texte ?? ''),
    auteur: r.auteur != null ? String(r.auteur) : null,
    dateEcheance: r.date_echeance != null ? String(r.date_echeance) : null,
    joursRestants:
      r.jours_restants != null && r.jours_restants !== '' ? Number(r.jours_restants) : null,
    niveau: String(r.niveau ?? ''),
  };
}

function niveauOrder(n: string): number {
  if (n === 'retard') return 0;
  if (n === 'urgent') return 1;
  if (n === 'proche') return 2;
  return 3;
}

export async function listCapiProjetNotifications(): Promise<CapiProjetNotification[]> {
  const { getDB } = await import('./database');
  const db = await getDB();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM capi_projet_notifications',
  );
  return rows
    .map(mapRow)
    .sort((a, b) => {
      const o = niveauOrder(a.niveau) - niveauOrder(b.niveau);
      if (o !== 0) return o;
      return (b.id ?? '').localeCompare(a.id ?? '');
    });
}

export async function replaceCapiProjetNotifications(rows: Record<string, unknown>[]): Promise<void> {
  const { getDB } = await import('./database');
  const db = await getDB();
  await db.runAsync('DELETE FROM capi_projet_notifications');
  const nowIso = new Date().toISOString();
  for (const r of rows) {
    const id = String(r.id ?? '');
    const texte = String(r.texte ?? '').trim();
    const niveau = String(r.niveau ?? '').trim();
    const tableauId = String(r.tableau_id ?? '').trim();
    if (!id || !texte || !niveau || !tableauId) continue;
    await db.runAsync(
      `INSERT OR REPLACE INTO capi_projet_notifications (
        id, kind, tableau_id, tableau_nom, carte_id, carte_titre, texte, auteur,
        date_echeance, jours_restants, niveau, created_at, updated_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id,
        String(r.kind ?? 'commentaire'),
        tableauId,
        r.tableau_nom != null ? String(r.tableau_nom) : null,
        r.carte_id != null ? String(r.carte_id) : null,
        r.carte_titre != null ? String(r.carte_titre) : null,
        texte,
        r.auteur != null ? String(r.auteur) : null,
        r.date_echeance != null ? String(r.date_echeance) : null,
        r.jours_restants != null && r.jours_restants !== '' ? Number(r.jours_restants) : null,
        niveau,
        r.created_at != null ? String(r.created_at) : nowIso,
        r.updated_at != null ? String(r.updated_at) : nowIso,
      ],
    );
  }
}

export function filterProjetNotificationsForPerson(
  rows: CapiProjetNotification[],
  carteIds: Set<string>,
  tableauNoms: Set<string>,
): CapiProjetNotification[] {
  return rows.filter((n) => {
    if (n.carteId && carteIds.has(n.carteId)) return true;
    if (!n.carteId && n.kind === 'projet' && tableauNoms.has(n.tableauNom)) return true;
    return false;
  });
}
