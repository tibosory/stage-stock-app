export type SnapshotCompteurOsc = {
  envoyes: number;
  recus: number;
  parSeconde: number;
  fenetreMs: number;
};

/** Compteur local (mesures lot 7). Aucun timer : lecture à la demande. */
export function creerCompteurOsc(fenetreMs = 1000) {
  let envoyes = 0;
  let recus = 0;
  let marques: number[] = [];

  function note(now: number) {
    marques.push(now);
    const cut = now - fenetreMs;
    marques = marques.filter(t => t >= cut);
  }

  return {
    reset() {
      envoyes = 0;
      recus = 0;
      marques = [];
    },
    noteEnvoi(now = Date.now()) {
      envoyes += 1;
      note(now);
    },
    noteRetour(now = Date.now()) {
      recus += 1;
      note(now);
    },
    snapshot(now = Date.now()): SnapshotCompteurOsc {
      const cut = now - fenetreMs;
      const n = marques.filter(t => t >= cut).length;
      return { envoyes, recus, parSeconde: n, fenetreMs };
    },
  };
}
