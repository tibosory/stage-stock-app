import type { Projecteur } from '../../types';

export type TriProjecteurs = 'canal' | 'label' | 'univers';

export type FiltreProjecteurs = {
  recherche: string;
  type: string | null;
  tri: TriProjecteurs;
};

function normaliser(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function typesDisponibles(liste: Projecteur[]): string[] {
  const set = new Set<string>();
  for (const p of liste) set.add(p.type);
  return [...set].sort((a, b) => a.localeCompare(b, 'fr'));
}

export function filtrerProjecteurs(liste: Projecteur[], filtre: FiltreProjecteurs): Projecteur[] {
  const q = normaliser(filtre.recherche);
  let out = liste;
  if (q) {
    out = out.filter(p => {
      const hay = normaliser(
        `${p.canal} ${p.label} ${p.type} ${p.fabricant} ${p.univers}/${p.adresse}`
      );
      return hay.includes(q);
    });
  }
  if (filtre.type) {
    out = out.filter(p => p.type === filtre.type);
  }
  const copie = [...out];
  copie.sort((a, b) => {
    if (filtre.tri === 'label') return a.label.localeCompare(b.label, 'fr');
    if (filtre.tri === 'univers') {
      if (a.univers !== b.univers) return a.univers - b.univers;
      return a.adresse - b.adresse;
    }
    return a.canal - b.canal;
  });
  return copie;
}

export function projecteurVoisin(
  liste: Projecteur[],
  id: string,
  delta: -1 | 1
): Projecteur | null {
  const i = liste.findIndex(p => p.id === id);
  if (i < 0) return null;
  return liste[i + delta] ?? null;
}
