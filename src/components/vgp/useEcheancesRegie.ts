import { useCallback, useMemo, useRef, useState } from 'react';
import {
  abandonnerControle,
  abandonnerPiece,
  relancerPiece,
  lireCacheRegie,
  mettreControleEnAttente,
  regieReliee,
  synchroniserEcheancesRegie,
} from '../../lib/regieEcheances';
import {
  CACHE_VIDE,
  CacheRegie,
  ControleEnAttente,
  EtatSyncRegie,
  afficherEcheances,
  echeancesLieesParMateriel,
  materielsPilotes,
} from '../../lib/regieEcheances.utils';

export function useEcheancesRegie() {
  const [cache, setCache] = useState<CacheRegie>(CACHE_VIDE);
  const [etat, setEtat] = useState<EtatSyncRegie>('non_relie');
  const enCours = useRef<Promise<void> | null>(null);

  const synchroniser = useCallback(() => {
    if (enCours.current) return enCours.current;
    const p = (async () => {
      setCache(await lireCacheRegie());
      if (!(await regieReliee())) {
        setEtat('non_relie');
        return;
      }
      setEtat('en_cours');
      const r = await synchroniserEcheancesRegie();
      setCache(r.cache);
      setEtat(r.etat);
    })()
      .catch(() => setEtat('hors_ligne'))
      .finally(() => {
        enCours.current = null;
      });
    enCours.current = p;
    return p;
  }, []);

  const enregistrer = useCallback(
    async (c: ControleEnAttente) => {
      setCache(await mettreControleEnAttente(c));
      void synchroniser();
    },
    [synchroniser],
  );

  const abandonner = useCallback(async (controleId: string) => {
    setCache(await abandonnerControle(controleId));
  }, []);

  const retirerPiece = useCallback(async (pieceId: string) => {
    setCache(await abandonnerPiece(pieceId));
  }, []);

  const renvoyerPiece = useCallback(
    async (pieceId: string) => {
      setCache(await relancerPiece(pieceId));
      void synchroniser();
    },
    [synchroniser],
  );

  const echeances = useMemo(
    () => (etat === 'non_relie' ? [] : afficherEcheances(cache)),
    [cache, etat],
  );
  const liees = useMemo(() => echeancesLieesParMateriel(echeances), [echeances]);
  const pilotes = useMemo(() => materielsPilotes(echeances), [echeances]);

  return { cache, etat, echeances, liees, pilotes, synchroniser, enregistrer, abandonner, retirerPiece, renvoyerPiece };
}

export type EcheancesRegie = ReturnType<typeof useEcheancesRegie>;
