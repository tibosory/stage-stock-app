import assert from 'node:assert/strict';
import {
  collectPlanningCandidates,
  collectSlotsForPerson,
  fullNameMatches,
  hasMonPlanningIdentity,
  pickMatchingPerson,
  slotsForDate,
  type MonPlanningDossierSlice,
  type MonPlanningIdentity,
} from '../lib/accueilProMonPlanning.utils';

const identity = (partial: Partial<MonPlanningIdentity> = {}): MonPlanningIdentity => ({
  prenom: '',
  nom: '',
  email: '',
  displayName: '',
  ...partial,
});

const dossier = (over: Partial<MonPlanningDossierSlice> = {}): MonPlanningDossierSlice => ({
  capiSpectacleRefId: 'capi-sp:1',
  spectacleTitre: 'Le Cid',
  salleNom: 'Grande salle',
  equipe: [],
  planningPersonnel: [],
  ...over,
});

function test_identity_required() {
  assert.equal(hasMonPlanningIdentity(identity()), false);
  assert.equal(hasMonPlanningIdentity(identity({ nom: 'Du' })), false);
  assert.equal(hasMonPlanningIdentity(identity({ prenom: 'Jean', nom: 'Dupont' })), true);
  assert.equal(hasMonPlanningIdentity(identity({ email: 'jean@salle.fr' })), true);
  assert.equal(hasMonPlanningIdentity(identity({ displayName: 'Jean Dupont' })), true);
  console.log('  ✓ identité minimale');
}

function test_match_email_then_name() {
  const people = [
    { nom: 'Marie Martin', email: 'marie@salle.fr', personnelId: 'p1' },
    { nom: 'Jean Dupont', email: 'jean@salle.fr', personnelId: 'p2' },
  ];
  const byEmail = pickMatchingPerson(identity({ email: 'JEAN@salle.fr' }), people);
  assert.equal(byEmail?.person.personnelId, 'p2');
  assert.equal(byEmail?.source, 'email');

  const byName = pickMatchingPerson(identity({ prenom: 'Jean', nom: 'Dupont' }), people);
  assert.equal(byName?.person.personnelId, 'p2');
  assert.equal(byName?.source, 'full-name');

  assert.equal(fullNameMatches(identity({ prenom: 'Jean', nom: 'Dupont' }), 'Jean Dupont'), true);
  assert.equal(fullNameMatches(identity({ prenom: 'Jean', nom: 'Dupont' }), 'Marie Martin'), false);
  console.log('  ✓ e-mail puis nom complet');
}

function test_unique_last_name() {
  const people = [
    { nom: 'Marie Martin', personnelId: 'p1' },
    { nom: 'Jean Dupont', personnelId: 'p2' },
  ];
  const m = pickMatchingPerson(identity({ nom: 'Dupont' }), people);
  assert.equal(m?.person.personnelId, 'p2');
  assert.equal(m?.source, 'unique-last-name');

  const ambiguous = pickMatchingPerson(identity({ nom: 'Martin' }), [
    { nom: 'Marie Martin', personnelId: 'p1' },
    { nom: 'Paul Martin', personnelId: 'p3' },
  ]);
  assert.equal(ambiguous, null);
  console.log('  ✓ nom unique seulement');
}

function test_collect_slots() {
  const slices = [
    dossier({
      planningPersonnel: [
        {
          nom: 'Jean Dupont',
          personnelId: 'p2',
          creneaux: [
            { dateKey: '2026-12-12', debut: '09:00', fin: '12:00', titre: 'Montage', poste: 'Lumière' },
            { dateKey: '2026-12-13', debut: '14:00', fin: '18:00', titre: 'Représentation', poste: 'Lumière' },
          ],
        },
        {
          nom: 'Marie Martin',
          personnelId: 'p1',
          creneaux: [{ dateKey: '2026-12-12', debut: '10:00', fin: '11:00', titre: 'Accueil' }],
        },
      ],
    }),
  ];
  const candidates = collectPlanningCandidates(slices);
  const match = pickMatchingPerson(identity({ prenom: 'Jean', nom: 'Dupont' }), candidates);
  assert.ok(match);
  const all = collectSlotsForPerson(match.person, slices);
  assert.equal(all.length, 2);
  const day = slotsForDate(all, '2026-12-12');
  assert.equal(day.length, 1);
  assert.equal(day[0].titre, 'Montage');
  assert.equal(day[0].spectacleTitre, 'Le Cid');
  console.log('  ✓ créneaux filtrés par personne et jour');
}

function test_email_from_equipe() {
  const slices = [
    dossier({
      equipe: [{ nom: 'Jean Dupont', email: 'jean@salle.fr', id: 'p2' }],
      planningPersonnel: [
        {
          nom: 'Jean Dupont',
          personnelId: 'p2',
          email: 'jean@salle.fr',
          creneaux: [{ dateKey: '2026-12-12', debut: '09:00', fin: null, titre: 'Prémontage' }],
        },
      ],
    }),
  ];
  const match = pickMatchingPerson(
    identity({ email: 'jean@salle.fr' }),
    collectPlanningCandidates(slices),
  );
  assert.equal(match?.source, 'email');
  assert.equal(collectSlotsForPerson(match!.person, slices).length, 1);
  console.log('  ✓ e-mail via équipe');
}

test_identity_required();
test_match_email_then_name();
test_unique_last_name();
test_collect_slots();
test_email_from_equipe();
console.log('accueilpro-mon-planning.spec.ts OK');
