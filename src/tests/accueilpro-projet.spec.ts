import assert from 'node:assert/strict';
import {
  collectProjetCandidates,
  niveauEcheance,
  parsePersonnesJson,
  personIsConcerned,
  pickProjetMatch,
  reunionsForPerson,
  reunionsOnDate,
  tachesForPerson,
} from '../lib/accueilProProjet.utils';
import { filterProjetNotificationsForPerson } from '../db/capiProjetNotificationDb';
import type { ApCapiReunionRef, ApCapiTacheRef } from '../types/accueilPro';

const jean = { prenom: 'Jean', nom: 'Dupont', email: 'jean@salle.fr', displayName: 'Jean Dupont' };

const reunion: ApCapiReunionRef = {
  id: 'capi-ap-reunion:r1',
  capiRef: 'r1',
  titre: 'Point technique',
  dateHeure: '2026-12-15T13:00:00.000Z',
  dateKey: '2026-12-15',
  heure: '14:00',
  dureeMinutes: 90,
  lieu: 'Foyer',
  statut: 'A_PREPARER',
  tableauNom: 'Saison',
  spectacleTitre: 'Création',
  participants: [
    { personnelId: 'p1', prestataireId: null, nom: 'Jean Dupont', email: 'jean@salle.fr', role: 'animateur' },
    { personnelId: 'p2', prestataireId: null, nom: 'Marie Martin', email: null, role: 'participant' },
  ],
};

const tache: ApCapiTacheRef = {
  id: 'capi-ap-tache:c1',
  capiRef: 'c1',
  titre: 'Préparer le plateau',
  tableauNom: 'Saison',
  listeNom: 'À faire',
  priorite: 'HAUTE',
  dateEcheance: '2026-12-20',
  dateDebut: null,
  concerne: [
    { personnelId: 'p1', prestataireId: null, nom: 'Jean Dupont', email: 'jean@salle.fr', role: 'responsable' },
  ],
};

function test_parse_and_filter() {
  const people = parsePersonnesJson(
    JSON.stringify([{ personnelId: 'p1', nom: 'Jean Dupont', email: 'jean@salle.fr', role: 'animateur' }]),
  );
  assert.equal(people.length, 1);
  assert.equal(personIsConcerned({ nom: 'Jean Dupont', email: 'jean@salle.fr', personnelId: 'p1' }, people), true);
  assert.equal(personIsConcerned({ nom: 'Autre', email: 'x@y.fr', personnelId: 'p9' }, people), false);
  console.log('  ✓ parse JSON + concerné');
}

function test_match_email() {
  const match = pickProjetMatch(jean, [reunion], [tache]);
  assert.ok(match);
  assert.equal(match!.source, 'email');
  assert.equal(reunionsForPerson(match!.person, [reunion]).length, 1);
  assert.equal(tachesForPerson(match!.person, [tache]).length, 1);
  assert.equal(reunionsOnDate(reunionsForPerson(match!.person, [reunion]), '2026-12-15').length, 1);
  console.log('  ✓ match e-mail + listes perso');
}

function test_candidates() {
  const c = collectProjetCandidates([reunion], [tache]);
  assert.equal(c.some((p) => p.personnelId === 'p1'), true);
  assert.equal(c.some((p) => p.nom === 'Marie Martin'), true);
  console.log('  ✓ candidats');
}

function test_echeance() {
  const now = new Date('2026-12-18T12:00:00');
  assert.equal(niveauEcheance('2026-12-10', now), 'retard');
  assert.equal(niveauEcheance('2026-12-20', now), 'urgent');
  assert.equal(niveauEcheance('2026-12-24', now), 'proche');
  assert.equal(niveauEcheance('2026-12-30', now), null);
  console.log('  ✓ niveaux d’échéance');
}

function test_filter_notifs() {
  const rows = filterProjetNotificationsForPerson(
    [
      {
        id: 'n1',
        kind: 'commentaire',
        tableauId: 't1',
        tableauNom: 'Saison',
        carteId: 'c1',
        carteTitre: 'Préparer',
        texte: 'OK',
        auteur: 'A',
        dateEcheance: null,
        joursRestants: null,
        niveau: 'commentaire',
      },
      {
        id: 'n2',
        kind: 'commentaire',
        tableauId: 't1',
        tableauNom: 'Saison',
        carteId: 'autre',
        carteTitre: 'Pas moi',
        texte: 'Non',
        auteur: 'B',
        dateEcheance: null,
        joursRestants: null,
        niveau: 'commentaire',
      },
      {
        id: 'n3',
        kind: 'projet',
        tableauId: 't1',
        tableauNom: 'Saison',
        carteId: null,
        carteTitre: null,
        texte: 'Fin de projet',
        auteur: null,
        dateEcheance: '2026-12-31',
        joursRestants: 2,
        niveau: 'urgent',
      },
    ],
    new Set(['c1']),
    new Set(['Saison']),
  );
  assert.equal(rows.map((r) => r.id).sort().join(','), 'n1,n3');
  console.log('  ✓ filtre notifications projet');
}

console.log('accueilpro-projet.spec.ts');
test_parse_and_filter();
test_match_email();
test_candidates();
test_echeance();
test_filter_notifs();
console.log('OK');
