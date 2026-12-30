export type ResultatControle = 'CONFORME' | 'NON_CONFORME' | 'OBSERVATIONS' | 'NON_REALISABLE';

export const RESULTAT_LABELS: Record<ResultatControle, string> = {
  CONFORME: 'Conforme',
  NON_CONFORME: 'Non conforme',
  OBSERVATIONS: 'Avec observations',
  NON_REALISABLE: 'Non réalisable',
};

export const NATURE_LABELS: Record<string, string> = {
  EPI: 'EPI',
  VGP_HORS_EPI: 'VGP',
  MAINTENANCE_TECHNIQUE: 'Maintenance',
  AUTRE: 'Autre contrôle',
};

export const STATUT_LABELS: Record<string, string> = {
  PROGRAMMEE: 'Programmée',
  REPORTEE: 'Reportée',
  EN_RETARD: 'En retard',
  ANNULEE: 'Annulée',
};

export type EcheanceRegie = {
  echeanceId: string;
  programmeId: string;
  materielId: string;
  designation: string;
  nature: string;
  periodicite: string;
  intervalleValeur: number | null;
  datePrevue: string;
  dateLimite: string | null;
  statut: string;
  priorite: string;
  consignes: string | null;
  organisme: string | null;
  salle: string | null;
  modifieeLe: string;
  realisation: { dateReelle: string; resultat: string; controleId: string | null } | null;
  proposition?: { controleId: string; date: string } | null;
};

export type ControleSpontaneRegie = {
  controleId: string;
  materielId: string;
  nature: string;
  dateReelle: string;
  resultat: string;
  observations: string | null;
  controleur: string | null;
  proposition: string | null;
};

export type ControleEnAttente = {
  controleId: string;
  echeanceId: string;
  materielId: string;
  dateReelle: string;
  resultat: ResultatControle;
  observations: string | null;
  controleur: string | null;
  /** Absente pour un contrôle spontané. */
  nature?: string | null;
  prochaineEcheanceProposee?: string | null;
  anomalies?: AnomalieControle[];
  pieces?: PieceControle[];
  refus?: string | null;
};

export type GraviteAnomalie = 'FAIBLE' | 'MOYENNE' | 'FORTE' | 'CRITIQUE';

export const GRAVITE_LABELS: Record<GraviteAnomalie, string> = {
  FAIBLE: 'Faible',
  MOYENNE: 'Moyenne',
  FORTE: 'Forte',
  CRITIQUE: 'Critique',
};

export type AnomalieControle = { description: string; gravite: GraviteAnomalie };

export const MAX_ANOMALIES = 20;
export const MAX_PHOTOS = 10;
export const TAILLE_MAX_PIECE = 25 * 1024 * 1024;

export type PieceControle = {
  pieceId: string;
  type: 'photo' | 'rapport';
  uri: string;
  nom: string;
};

export type PieceEnAttente = PieceControle & {
  controleId: string;
  echeanceId: string;
  materielId: string;
  refus?: string | null;
};

export type EtatSyncRegie = 'non_relie' | 'en_cours' | 'a_jour' | 'hors_ligne' | 'refuse' | 'indisponible';

export type ControleHistoriqueRegie = {
  controleId: string;
  materielId: string;
  programmeId: string | null;
  programme: string | null;
  nature: string;
  dateReelle: string;
  datePrevue: string | null;
  resultat: string;
  observations: string | null;
  controleur: string | null;
  spontane: boolean;
};

export type CacheRegie = {
  echeances: EcheanceRegie[];
  spontanes: ControleSpontaneRegie[];
  historique: ControleHistoriqueRegie[];
  recuLe: string | null;
  attente: ControleEnAttente[];
  pieces: PieceEnAttente[];
};

export const CACHE_VIDE: CacheRegie = {
  echeances: [],
  spontanes: [],
  historique: [],
  recuLe: null,
  attente: [],
  pieces: [],
};

export function jourLocal(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function estEpiVgp(nature: string): boolean {
  return nature === 'EPI' || nature === 'VGP_HORS_EPI';
}

export function lireReponseEcheances(json: unknown): EcheanceRegie[] | null {
  const liste = (json as { echeances?: unknown } | null)?.echeances;
  if (!Array.isArray(liste)) return null;
  return liste.filter(
    (e): e is EcheanceRegie =>
      !!e &&
      typeof e.echeanceId === 'string' &&
      typeof e.materielId === 'string' &&
      typeof e.datePrevue === 'string' &&
      typeof e.designation === 'string',
  );
}

export function lireSpontanes(json: unknown): ControleSpontaneRegie[] {
  const liste = (json as { spontanes?: unknown } | null)?.spontanes;
  if (!Array.isArray(liste)) return [];
  return liste.filter(
    (c): c is ControleSpontaneRegie =>
      !!c && typeof c.controleId === 'string' && typeof c.materielId === 'string' && typeof c.dateReelle === 'string',
  );
}

export function lireHistorique(json: unknown): ControleHistoriqueRegie[] {
  const liste = (json as { historique?: unknown } | null)?.historique;
  if (!Array.isArray(liste)) return [];
  return liste.filter(
    (c): c is ControleHistoriqueRegie =>
      !!c && typeof c.controleId === 'string' && typeof c.materielId === 'string' && typeof c.dateReelle === 'string',
  );
}

/** Contrôles d’un matériel, du plus récent au plus ancien. Un programme restreint la liste. */
export function historiqueDuMateriel(
  historique: ControleHistoriqueRegie[],
  materielId: string,
  programmeId?: string | null,
): ControleHistoriqueRegie[] {
  return historique
    .filter((c) => c.materielId === materielId && (!programmeId || c.programmeId === programmeId || c.spontane))
    .sort((a, b) => b.dateReelle.localeCompare(a.dateReelle) || b.controleId.localeCompare(a.controleId));
}

export function lireCache(raw: string | null): CacheRegie {
  if (!raw) return CACHE_VIDE;
  try {
    const c = JSON.parse(raw) as Partial<CacheRegie>;
    return {
      echeances: lireReponseEcheances(c) ?? [],
      spontanes: lireSpontanes(c),
      historique: lireHistorique(c),
      recuLe: typeof c.recuLe === 'string' ? c.recuLe : null,
      attente: Array.isArray(c.attente) ? c.attente : [],
      pieces: Array.isArray(c.pieces) ? c.pieces : [],
    };
  } catch {
    return CACHE_VIDE;
  }
}

export function etatDepuisHttp(status: number): EtatSyncRegie {
  if (status >= 200 && status < 300) return 'a_jour';
  if (status === 401 || status === 403) return 'refuse';
  if (status === 404) return 'indisponible';
  return 'hors_ligne';
}

/** Un refus définitif du serveur ne sera pas renvoyé automatiquement. */
export function refusDefinitif(status: number): boolean {
  return status === 400 || status === 404 || status === 409;
}

/** Corps envoyé à Régie-Tech ; les fichiers suivent un par un. */
export function corpsControle(c: ControleEnAttente) {
  const { pieces: _pieces, refus: _refus, echeanceId, nature, prochaineEcheanceProposee, ...corps } = c;
  return {
    ...corps,
    ...(echeanceId ? { echeanceId } : { nature }),
    ...(prochaineEcheanceProposee ? { prochaineEcheanceProposee } : {}),
  };
}

export function propositionValide(date: string, dateControle: string): boolean {
  return !date || (/^\d{4}-\d{2}-\d{2}$/.test(date) && date > dateControle);
}

export function marquerTransmis(cache: CacheRegie, c: ControleEnAttente): CacheRegie {
  const pieces = (c.pieces ?? []).map((p) => ({
    ...p,
    controleId: c.controleId,
    echeanceId: c.echeanceId,
    materielId: c.materielId,
  }));
  return {
    ...cache,
    attente: cache.attente.filter((x) => x.controleId !== c.controleId),
    pieces: [...cache.pieces, ...pieces],
    echeances: cache.echeances.map((e) =>
      e.echeanceId && e.echeanceId === c.echeanceId
        ? {
            ...e,
            realisation: { dateReelle: c.dateReelle, resultat: c.resultat, controleId: c.controleId },
            proposition: c.prochaineEcheanceProposee
              ? { controleId: '', date: c.prochaineEcheanceProposee }
              : e.proposition ?? null,
          }
        : e,
    ),
    historique: [
      {
        controleId: c.controleId,
        materielId: c.materielId,
        programmeId: cache.echeances.find((e) => e.echeanceId === c.echeanceId)?.programmeId ?? null,
        programme: cache.echeances.find((e) => e.echeanceId === c.echeanceId)?.designation ?? null,
        nature: c.nature ?? cache.echeances.find((e) => e.echeanceId === c.echeanceId)?.nature ?? 'AUTRE',
        dateReelle: c.dateReelle,
        datePrevue: cache.echeances.find((e) => e.echeanceId === c.echeanceId)?.datePrevue ?? null,
        resultat: c.resultat,
        observations: c.observations,
        controleur: c.controleur,
        spontane: !c.echeanceId,
      },
      ...cache.historique.filter((h) => h.controleId !== c.controleId),
    ],
    spontanes: c.echeanceId
      ? cache.spontanes
      : [
          {
            controleId: c.controleId,
            materielId: c.materielId,
            nature: c.nature ?? 'AUTRE',
            dateReelle: c.dateReelle,
            resultat: c.resultat,
            observations: c.observations,
            controleur: c.controleur,
            proposition: c.prochaineEcheanceProposee ?? null,
          },
          ...cache.spontanes.filter((s) => s.controleId !== c.controleId),
        ],
  };
}

export function controlesSpontanesEnAttente(cache: CacheRegie): ControleEnAttente[] {
  return cache.attente.filter((c) => !c.echeanceId);
}

export type EcheanceAffichee = EcheanceRegie & {
  local: ControleEnAttente | null;
  piecesEnAttente: PieceEnAttente[];
  aFaire: boolean;
  enRetard: boolean;
};

export function afficherEcheances(cache: CacheRegie, aujourdhui = jourLocal()): EcheanceAffichee[] {
  const locaux = new Map(cache.attente.map((c) => [c.echeanceId, c]));
  return cache.echeances
    .map((e) => {
      const local = locaux.get(e.echeanceId) ?? null;
      const aFaire = !e.realisation && !local && e.statut !== 'ANNULEE';
      const enRetard = aFaire && e.datePrevue < aujourdhui;
      const piecesEnAttente = cache.pieces.filter((p) => p.echeanceId === e.echeanceId);
      return { ...e, local, piecesEnAttente, aFaire, enRetard, statut: enRetard ? 'EN_RETARD' : e.statut };
    })
    .sort((a, b) => a.datePrevue.localeCompare(b.datePrevue));
}

/** Prochaine échéance EPI ou VGP programmée par Régie-Tech pour chaque matériel. */
export function echeancesLieesParMateriel(liste: EcheanceAffichee[]): Map<string, EcheanceAffichee> {
  const out = new Map<string, EcheanceAffichee>();
  for (const e of liste) {
    if (!e.aFaire || !estEpiVgp(e.nature) || out.has(e.materielId)) continue;
    out.set(e.materielId, e);
  }
  return out;
}

/** Un matériel reste piloté par Régie-Tech tant qu’un programme EPI ou VGP actif le concerne. */
export function materielsPilotes(liste: EcheanceAffichee[]): Map<string, EcheanceAffichee> {
  const out = echeancesLieesParMateriel(liste);
  for (const e of liste) {
    if (estEpiVgp(e.nature) && e.statut !== 'ANNULEE' && !out.has(e.materielId)) out.set(e.materielId, e);
  }
  return out;
}

export function derniereRealisation(liste: EcheanceAffichee[], materielId: string): string | null {
  let d: string | null = null;
  for (const e of liste) {
    if (e.materielId !== materielId || !estEpiVgp(e.nature)) continue;
    const r = e.realisation?.dateReelle ?? (e.local && !e.local.refus ? e.local.dateReelle : null);
    if (r && (!d || r > d)) d = r;
  }
  return d;
}

export function controlesOrphelins(cache: CacheRegie): ControleEnAttente[] {
  const ids = new Set(cache.echeances.map((e) => e.echeanceId));
  return cache.attente.filter((c) => !!c.echeanceId && !ids.has(c.echeanceId));
}

export function nouvelIdControle(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function prochaineApres(liste: EcheanceAffichee[], e: EcheanceRegie): string | null {
  return (
    liste.find((x) => x.aFaire && x.materielId === e.materielId && x.echeanceId !== e.echeanceId && estEpiVgp(x.nature))
      ?.datePrevue ?? null
  );
}

export function etatEcheance(e: EcheanceAffichee, sync: EtatSyncRegie): { libelle: string; ton: 'ok' | 'attente' | 'erreur' } {
  if (e.local?.refus) return { libelle: `Refusé par Régie-Tech : ${e.local.refus}`, ton: 'erreur' };
  if (e.local) return { libelle: 'Contrôle en attente d’envoi', ton: 'attente' };
  const refusees = e.piecesEnAttente.filter((p) => p.refus).length;
  if (refusees) {
    return { libelle: `${refusees} pièce${refusees > 1 ? 's' : ''} refusée${refusees > 1 ? 's' : ''} par Régie-Tech`, ton: 'erreur' };
  }
  const n = e.piecesEnAttente.length;
  if (n) return { libelle: `Contrôle transmis · ${n} pièce${n > 1 ? 's' : ''} à envoyer`, ton: 'attente' };
  if (e.realisation) return { libelle: 'Contrôle transmis à Régie-Tech', ton: 'ok' };
  if (sync === 'a_jour') return { libelle: 'Synchronisée avec Régie-Tech', ton: 'ok' };
  return { libelle: 'Copie locale, non actualisée', ton: 'attente' };
}

export function refusPiece(status: number): boolean {
  return refusDefinitif(status) || status === 413;
}

export function mimePiece(p: PieceControle): string {
  if (p.type === 'rapport') return 'application/pdf';
  const ext = p.nom.toLowerCase().split('.').pop();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  return 'image/jpeg';
}

export function nomPhoto(uri: string, n: number, mime?: string | null): string {
  const parMime: Record<string, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heic' };
  const ext = (mime && parMime[mime]) || /\.(png|webp|heic)$/i.exec(uri)?.[1].toLowerCase() || 'jpg';
  return `photo-${n}.${ext}`;
}

export function piecesOrphelines(cache: CacheRegie): PieceEnAttente[] {
  const ids = new Set(cache.echeances.map((e) => e.echeanceId));
  return cache.pieces.filter((p) => !ids.has(p.echeanceId));
}

export function resumeControle(c: Pick<ControleEnAttente, 'anomalies' | 'pieces'>): string {
  const a = c.anomalies?.length ?? 0;
  const ph = c.pieces?.filter((p) => p.type === 'photo').length ?? 0;
  return [
    a ? `${a} anomalie${a > 1 ? 's' : ''}` : '',
    ph ? `${ph} photo${ph > 1 ? 's' : ''}` : '',
    c.pieces?.some((p) => p.type === 'rapport') ? 'Rapport PDF' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function libelleSync(sync: EtatSyncRegie, recuLe: string | null, enAttente: number, pieces = 0): string {
  const quand = recuLe
    ? new Date(recuLe).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : null;
  const base: Record<EtatSyncRegie, string> = {
    non_relie: 'Régie-Tech n’est pas relié.',
    en_cours: 'Synchronisation avec Régie-Tech…',
    a_jour: quand ? `À jour · ${quand}` : 'À jour',
    hors_ligne: quand ? `Régie-Tech injoignable · dernières échéances du ${quand}` : 'Régie-Tech injoignable',
    refuse: 'Accès refusé par Régie-Tech. Vérifiez le jumelage dans Réseau.',
    indisponible: 'Cette version de Régie-Tech ne transmet pas encore les échéances.',
  };
  const suite = [
    enAttente ? `${enAttente} contrôle${enAttente > 1 ? 's' : ''} à envoyer` : '',
    pieces ? `${pieces} pièce${pieces > 1 ? 's' : ''} à envoyer` : '',
  ].filter(Boolean);
  return [base[sync], ...suite].join(' · ');
}

export function libellePeriodicite(periodicite: string, n: number | null): string {
  const fixes: Record<string, string> = {
    QUOTIDIENNE: 'Chaque jour',
    HEBDOMADAIRE: 'Chaque semaine',
    MENSUELLE: 'Chaque mois',
    TRIMESTRIELLE: 'Chaque trimestre',
    SEMESTRIELLE: 'Chaque semestre',
    ANNUELLE: 'Chaque année',
    DATE_FIXE: 'Date fixe',
    PERSONNALISEE: 'Périodicité personnalisée',
  };
  if (periodicite === 'TOUS_X_MOIS' && n) return `Tous les ${n} mois`;
  if (periodicite === 'TOUS_X_ANNEES' && n) return `Tous les ${n} ans`;
  return fixes[periodicite] ?? '';
}
