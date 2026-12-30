import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { getApiKeyOverride, getCapiBridgeBaseOverride, looksLikeHttpUrl } from './apiEndpointStorage';
import { fetchWithTimeout } from './fetchWithTimeout';
import {
  CacheRegie,
  ControleEnAttente,
  EtatSyncRegie,
  PieceControle,
  TAILLE_MAX_PIECE,
  afficherEcheances,
  corpsControle,
  etatDepuisHttp,
  materielsPilotes,
  lireCache,
  lireReponseEcheances,
  lireHistorique,
  lireSpontanes,
  marquerTransmis,
  mimePiece,
  nouvelIdControle,
  refusDefinitif,
  refusPiece,
} from './regieEcheances.utils';

const CLE = 'regie_echeances_v1';
const DELAI_MS = 15_000;
const DELAI_PIECE_MS = 120_000;

let file: Promise<unknown> = Promise.resolve();
function enSerie<T>(fn: () => Promise<T>): Promise<T> {
  const r = file.then(fn, fn);
  file = r.catch(() => undefined);
  return r;
}

export async function lireCacheRegie(): Promise<CacheRegie> {
  return lireCache(await AsyncStorage.getItem(CLE));
}

async function ecrire(c: CacheRegie): Promise<CacheRegie> {
  await AsyncStorage.setItem(CLE, JSON.stringify(c));
  return c;
}

/** Copie durable d’un fichier, conservée jusqu’à sa réception par Régie-Tech. */
export async function preparerPiece(type: PieceControle['type'], source: string, nom: string): Promise<PieceControle> {
  const racine = FileSystem.documentDirectory;
  if (!racine) throw new Error('Stockage local indisponible.');
  const info = await FileSystem.getInfoAsync(source);
  if (!info.exists) throw new Error('Fichier introuvable.');
  if (info.size > TAILLE_MAX_PIECE) throw new Error('Ce fichier dépasse 25 Mo.');
  const dossier = `${racine}regie-controles/`;
  await FileSystem.makeDirectoryAsync(dossier, { intermediates: true });
  const pieceId = nouvelIdControle();
  const ext = nom.split('.').pop() || 'bin';
  const uri = `${dossier}${pieceId}.${ext}`;
  await FileSystem.copyAsync({ from: source, to: uri });
  return { pieceId, type, uri, nom };
}

export async function effacerPiece(p: PieceControle): Promise<void> {
  await FileSystem.deleteAsync(p.uri, { idempotent: true }).catch(() => undefined);
}

/** Date d’échéance Régie-Tech par matériel piloté ; null si plus rien n’est à faire. */
export async function echeancesPilotees(): Promise<Map<string, string | null>> {
  const out = new Map<string, string | null>();
  if (!(await regieReliee())) return out;
  const liste = afficherEcheances(await lireCacheRegie());
  for (const [id, e] of materielsPilotes(liste)) out.set(id, e.aFaire ? e.datePrevue : null);
  return out;
}

export async function regieReliee(): Promise<boolean> {
  const base = await getCapiBridgeBaseOverride();
  return !!base && looksLikeHttpUrl(base);
}

export function mettreControleEnAttente(c: ControleEnAttente): Promise<CacheRegie> {
  return enSerie(async () => {
    const cache = await lireCacheRegie();
    return ecrire({
      ...cache,
      attente: [
        ...cache.attente.filter((x) =>
          x.controleId !== c.controleId && (!c.echeanceId || x.echeanceId !== c.echeanceId),
        ),
        c,
      ],
    });
  });
}

export function abandonnerControle(controleId: string): Promise<CacheRegie> {
  return enSerie(async () => {
    const cache = await lireCacheRegie();
    const c = cache.attente.find((x) => x.controleId === controleId);
    const suite = await ecrire({ ...cache, attente: cache.attente.filter((x) => x.controleId !== controleId) });
    for (const p of c?.pieces ?? []) await effacerPiece(p);
    return suite;
  });
}

export function abandonnerPiece(pieceId: string): Promise<CacheRegie> {
  return enSerie(async () => {
    const cache = await lireCacheRegie();
    const p = cache.pieces.find((x) => x.pieceId === pieceId);
    const suite = await ecrire({ ...cache, pieces: cache.pieces.filter((x) => x.pieceId !== pieceId) });
    if (p) await effacerPiece(p);
    return suite;
  });
}

export function relancerPiece(pieceId: string): Promise<CacheRegie> {
  return enSerie(async () => {
    const cache = await lireCacheRegie();
    return ecrire({
      ...cache,
      pieces: cache.pieces.map((x) => (x.pieceId === pieceId ? { ...x, refus: null } : x)),
    });
  });
}

async function messageErreur(res: Response): Promise<string> {
  if (res.status === 413) return 'Ce fichier dépasse 25 Mo.';
  const j = (await res.json().catch(() => null)) as { message?: unknown } | null;
  return typeof j?.message === 'string' ? j.message : `Erreur ${res.status}`;
}

/** Envoie les contrôles et pièces en attente puis récupère les échéances de Régie-Tech. */
export function synchroniserEcheancesRegie(): Promise<{ cache: CacheRegie; etat: EtatSyncRegie }> {
  return enSerie(async () => {
    let cache = await lireCacheRegie();
    const base = await getCapiBridgeBaseOverride();
    if (!base || !looksLikeHttpUrl(base)) return { cache, etat: 'non_relie' as const };
    const api = `${base.replace(/\/$/, '')}/api/cattrack/travaux`;
    const auth: Record<string, string> = { Accept: 'application/json' };
    const cle = (await getApiKeyOverride())?.trim();
    if (cle) auth['X-API-Key'] = cle;
    const headers = { ...auth, 'Content-Type': 'application/json' };

    try {
      for (const c of cache.attente) {
        if (c.refus) continue;
        const res = await fetchWithTimeout(
          `${api}/controles`,
          { method: 'POST', headers, body: JSON.stringify(corpsControle(c)) },
          DELAI_MS,
        );
        if (res.ok) {
          cache = await ecrire(marquerTransmis(cache, c));
        } else if (refusDefinitif(res.status)) {
          const refus = await messageErreur(res);
          cache = await ecrire({
            ...cache,
            attente: cache.attente.map((x) => (x.controleId === c.controleId ? { ...x, refus } : x)),
          });
        }
      }

      for (const p of cache.pieces) {
        if (p.refus) continue;
        let refus: string | null = null;
        const info = await FileSystem.getInfoAsync(p.uri);
        if (!info.exists) {
          refus = 'Fichier introuvable sur le téléphone.';
        } else {
          const form = new FormData();
          form.append('file', { uri: p.uri, type: mimePiece(p), name: p.nom } as unknown as Blob);
          const url = `${api}/controles/${encodeURIComponent(p.controleId)}/pieces/${p.pieceId}?type=${p.type}`;
          const res = await fetchWithTimeout(url, { method: 'POST', headers: auth, body: form }, DELAI_PIECE_MS);
          if (res.ok) {
            cache = await ecrire({ ...cache, pieces: cache.pieces.filter((x) => x.pieceId !== p.pieceId) });
            await effacerPiece(p);
            continue;
          }
          if (!refusPiece(res.status)) break;
          refus = await messageErreur(res);
        }
        cache = await ecrire({
          ...cache,
          pieces: cache.pieces.map((x) => (x.pieceId === p.pieceId ? { ...x, refus } : x)),
        });
      }

      const res = await fetchWithTimeout(`${api}/echeances`, { method: 'GET', headers }, DELAI_MS);
      const etat = etatDepuisHttp(res.status);
      if (etat !== 'a_jour') return { cache, etat };
      const json = await res.json();
      const echeances = lireReponseEcheances(json);
      if (!echeances) return { cache, etat: 'indisponible' as const };
      cache = await ecrire({
        ...cache,
        echeances,
        spontanes: lireSpontanes(json),
        historique: lireHistorique(json),
        recuLe: new Date().toISOString(),
      });
      return { cache, etat };
    } catch {
      return { cache, etat: 'hors_ligne' as const };
    }
  });
}
