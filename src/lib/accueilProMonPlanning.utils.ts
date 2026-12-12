/** Correspondance utilisateur CATRACK ↔ fiche planning Régie-Tech. */

export type MonPlanningIdentity = {
  prenom: string;
  nom: string;
  email: string;
  displayName: string;
};

export type MonPlanningPerson = {
  nom: string;
  email?: string | null;
  personnelId?: string | null;
};

export type MonPlanningMatchSource = 'email' | 'full-name' | 'unique-last-name';

export type MonPlanningMatch = {
  person: MonPlanningPerson;
  source: MonPlanningMatchSource;
};

export type MonPlanningCreneau = {
  dateKey: string;
  debut?: string | null;
  fin?: string | null;
  titre: string;
  poste?: string | null;
  typeHeure?: string | null;
};

export type MonPlanningDossierSlice = {
  capiSpectacleRefId: string;
  spectacleTitre: string;
  salleNom?: string | null;
  planningPersonnel: Array<{
    nom: string;
    personnelId?: string | null;
    email?: string | null;
    creneaux: MonPlanningCreneau[];
  }>;
  equipe: Array<{ nom: string; email?: string | null; id?: string | null }>;
};

export type MonPlanningSlot = {
  dateKey: string;
  debut: string | null;
  fin: string | null;
  titre: string;
  poste: string | null;
  typeHeure: string | null;
  spectacleTitre: string;
  salleNom: string | null;
  spectacleRefId: string;
};

export function foldPersonKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeEmail(raw: string | null | undefined): string {
  return (raw ?? '').trim().toLowerCase();
}

export function identityFullName(identity: MonPlanningIdentity): string {
  return [identity.prenom, identity.nom].map(p => p.trim()).filter(Boolean).join(' ');
}

export function hasMonPlanningIdentity(identity: MonPlanningIdentity): boolean {
  if (normalizeEmail(identity.email)) return true;
  if (foldPersonKey(identityFullName(identity)).split(' ').filter(Boolean).length >= 2) return true;
  if (foldPersonKey(identity.displayName).split(' ').filter(Boolean).length >= 2) return true;
  return foldPersonKey(identity.nom).length >= 3;
}

function lastWord(folded: string): string {
  const parts = folded.split(' ').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

export function fullNameMatches(identity: MonPlanningIdentity, personNom: string): boolean {
  const person = foldPersonKey(personNom);
  if (!person) return false;
  const full = foldPersonKey(identityFullName(identity));
  if (full && full === person) return true;
  const display = foldPersonKey(identity.displayName);
  if (display && display === person) return true;
  return false;
}

export function collectPlanningCandidates(dossiers: MonPlanningDossierSlice[]): MonPlanningPerson[] {
  const byKey = new Map<string, MonPlanningPerson>();
  const merge = (person: MonPlanningPerson) => {
    const email = normalizeEmail(person.email);
    const nomKey = foldPersonKey(person.nom);
    const idKey = person.personnelId?.trim() || '';
    const key = idKey ? `id:${idKey}` : email ? `email:${email}` : nomKey ? `nom:${nomKey}` : '';
    if (!key) return;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, {
        nom: person.nom.trim(),
        email: email || null,
        personnelId: person.personnelId?.trim() || null,
      });
      return;
    }
    if (!prev.email && email) prev.email = email;
    if (!prev.personnelId && person.personnelId?.trim()) prev.personnelId = person.personnelId.trim();
    if (person.nom.trim().length > prev.nom.length) prev.nom = person.nom.trim();
  };

  for (const d of dossiers) {
    for (const p of d.planningPersonnel) {
      merge({ nom: p.nom, email: p.email, personnelId: p.personnelId });
    }
    for (const e of d.equipe) {
      merge({ nom: e.nom, email: e.email, personnelId: e.id });
    }
  }
  return [...byKey.values()];
}

export function pickMatchingPerson(
  identity: MonPlanningIdentity,
  candidates: MonPlanningPerson[],
): MonPlanningMatch | null {
  if (!hasMonPlanningIdentity(identity) || candidates.length === 0) return null;
  const email = normalizeEmail(identity.email);
  if (email) {
    const byEmail = candidates.filter(c => normalizeEmail(c.email) === email);
    if (byEmail.length === 1) return { person: byEmail[0], source: 'email' };
    if (byEmail.length > 1) {
      const named = byEmail.find(c => fullNameMatches(identity, c.nom));
      return { person: named ?? byEmail[0], source: 'email' };
    }
  }
  const byFull = candidates.filter(c => fullNameMatches(identity, c.nom));
  if (byFull.length >= 1) return { person: byFull[0], source: 'full-name' };

  const last = foldPersonKey(identity.nom) || lastWord(foldPersonKey(identity.displayName));
  if (last.length >= 3) {
    const byLast = candidates.filter(c => lastWord(foldPersonKey(c.nom)) === last);
    if (byLast.length === 1) return { person: byLast[0], source: 'unique-last-name' };
  }
  return null;
}

export function samePerson(match: MonPlanningPerson, row: { nom: string; personnelId?: string | null; email?: string | null }): boolean {
  const id = match.personnelId?.trim();
  const rowId = row.personnelId?.trim();
  if (id && rowId && id === rowId) return true;
  const email = normalizeEmail(match.email);
  if (email && normalizeEmail(row.email) === email) return true;
  return foldPersonKey(match.nom) === foldPersonKey(row.nom);
}

export function collectSlotsForPerson(
  match: MonPlanningPerson,
  dossiers: MonPlanningDossierSlice[],
): MonPlanningSlot[] {
  const out: MonPlanningSlot[] = [];
  const seen = new Set<string>();
  for (const d of dossiers) {
    for (const p of d.planningPersonnel) {
      if (!samePerson(match, p)) continue;
      for (const c of p.creneaux) {
        const dateKey = (c.dateKey || '').slice(0, 10);
        if (!dateKey) continue;
        const debut = c.debut?.trim() || null;
        const fin = c.fin?.trim() || null;
        const titre = c.titre?.trim() || 'Créneau';
        const key = `${d.capiSpectacleRefId}|${dateKey}|${debut ?? ''}|${fin ?? ''}|${titre}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          dateKey,
          debut,
          fin,
          titre,
          poste: c.poste?.trim() || null,
          typeHeure: c.typeHeure?.trim() || null,
          spectacleTitre: d.spectacleTitre,
          salleNom: d.salleNom ?? null,
          spectacleRefId: d.capiSpectacleRefId,
        });
      }
    }
  }
  out.sort(
    (a, b) =>
      a.dateKey.localeCompare(b.dateKey) ||
      (a.debut ?? '').localeCompare(b.debut ?? '') ||
      a.titre.localeCompare(b.titre, 'fr'),
  );
  return out;
}

export function slotsForDate(slots: MonPlanningSlot[], dateKey: string): MonPlanningSlot[] {
  const day = dateKey.slice(0, 10);
  return slots.filter(s => s.dateKey === day);
}
