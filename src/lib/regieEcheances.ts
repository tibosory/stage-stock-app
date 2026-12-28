import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiKeyOverride, getCapiBridgeBaseOverride, looksLikeHttpUrl } from './apiEndpointStorage';
import { fetchWithTimeout } from './fetchWithTimeout';
import {
  CacheRegie,
  ControleEnAttente,
  EtatSyncRegie,
  afficherEcheances,
  etatDepuisHttp,
  materielsPilotes,
  lireCache,
  lireReponseEcheances,
  marquerTransmis,
  refusDefinitif,
} from './regieEcheances.utils';

const CLE = 'regie_echeances_v1';
const DELAI_MS = 15_000;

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
    return ecrire({ ...cache, attente: [...cache.attente.filter((x) => x.echeanceId !== c.echeanceId), c] });
  });
}

export function abandonnerControle(controleId: string): Promise<CacheRegie> {
  return enSerie(async () => {
    const cache = await lireCacheRegie();
    return ecrire({ ...cache, attente: cache.attente.filter((x) => x.controleId !== controleId) });
  });
}

async function messageErreur(res: Response): Promise<string> {
  const j = (await res.json().catch(() => null)) as { message?: unknown } | null;
  return typeof j?.message === 'string' ? j.message : `Erreur ${res.status}`;
}

/** Envoie les contrôles en attente puis récupère les échéances de Régie-Tech. */
export function synchroniserEcheancesRegie(): Promise<{ cache: CacheRegie; etat: EtatSyncRegie }> {
  return enSerie(async () => {
    let cache = await lireCacheRegie();
    const base = await getCapiBridgeBaseOverride();
    if (!base || !looksLikeHttpUrl(base)) return { cache, etat: 'non_relie' as const };
    const api = `${base.replace(/\/$/, '')}/api/cattrack/travaux`;
    const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
    const cle = (await getApiKeyOverride())?.trim();
    if (cle) headers['X-API-Key'] = cle;

    try {
      for (const c of cache.attente) {
        if (c.refus) continue;
        const res = await fetchWithTimeout(
          `${api}/controles`,
          { method: 'POST', headers, body: JSON.stringify(c) },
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

      const res = await fetchWithTimeout(`${api}/echeances`, { method: 'GET', headers }, DELAI_MS);
      const etat = etatDepuisHttp(res.status);
      if (etat !== 'a_jour') return { cache, etat };
      const echeances = lireReponseEcheances(await res.json());
      if (!echeances) return { cache, etat: 'indisponible' as const };
      cache = await ecrire({ ...cache, echeances, recuLe: new Date().toISOString() });
      return { cache, etat };
    } catch {
      return { cache, etat: 'hors_ligne' as const };
    }
  });
}
