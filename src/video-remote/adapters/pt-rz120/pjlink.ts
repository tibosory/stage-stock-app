/** PJLink Class 1 / 2 — notice PT-RZ120 p.192. */

export function tramePjlink(classe: 1 | 2, commande: string, param = '?'): string {
  return `%${classe}${commande} ${param}\r`;
}

export function parserPjlink(brut: string): { ok: boolean; commande: string; data: string } | null {
  const t = brut.trim();
  const m = /^%(\d)([A-Z0-9]+)\s*=(.+)$/.exec(t);
  if (!m) return null;
  const data = m[3]!.trim();
  return { ok: !data.startsWith('ERR'), commande: m[2]!, data };
}

export function parserGreetingPjlink(ligne: string): { auth: boolean; alea: string | null } | null {
  const t = ligne.trim();
  if (/^PJLINK\s+0\b/i.test(t)) return { auth: false, alea: null };
  const m = /^PJLINK\s+1\s+([0-9a-fA-F]+)/i.exec(t);
  if (m) return { auth: true, alea: m[1]!.toLowerCase() };
  return null;
}

/** POWR statut : 0 veille, 1 marche, 2 préparation extinction. */
export function parserPowrStatut(data: string): 'veille' | 'marche' | 'preparation' | null {
  if (data === '0') return 'veille';
  if (data === '1') return 'marche';
  if (data === '2') return 'preparation';
  return null;
}

export function parserAvmt(data: string): 'ouvert' | 'ferme' | null {
  if (data === '30') return 'ouvert';
  if (data === '31') return 'ferme';
  return null;
}

export const PJ = {
  queryPowr: tramePjlink(1, 'POWR', '?'),
  powrOn: tramePjlink(1, 'POWR', '1'),
  powrOff: tramePjlink(1, 'POWR', '0'),
  queryAvmt: tramePjlink(1, 'AVMT', '?'),
  avmtOuvert: tramePjlink(1, 'AVMT', '30'),
  avmtFerme: tramePjlink(1, 'AVMT', '31'),
  queryInpt: tramePjlink(1, 'INPT', '?'),
  queryName: tramePjlink(1, 'NAME', '?'),
  queryInf2: tramePjlink(1, 'INF2', '?'),
  queryClss: tramePjlink(1, 'CLSS', '?'),
} as const;
