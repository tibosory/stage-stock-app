import assert from 'node:assert/strict';
import {
  CACHE_VIDE,
  ControleEnAttente,
  EcheanceRegie,
  afficherEcheances,
  controlesOrphelins,
  derniereRealisation,
  echeancesLieesParMateriel,
  etatDepuisHttp,
  etatEcheance,
  libellePeriodicite,
  libelleSync,
  lireCache,
  lireReponseEcheances,
  marquerTransmis,
  materielsPilotes,
  nouvelIdControle,
  prochaineApres,
  refusDefinitif,
} from '../lib/regieEcheances.utils';

const ech = (id: string, datePrevue: string, extra: Partial<EcheanceRegie> = {}): EcheanceRegie => ({
  echeanceId: id,
  programmeId: 'p1',
  materielId: 'm1',
  designation: 'Contrôle harnais',
  nature: 'EPI',
  periodicite: 'ANNUELLE',
  intervalleValeur: null,
  datePrevue,
  dateLimite: null,
  statut: 'PROGRAMMEE',
  priorite: 'MOYENNE',
  consignes: null,
  organisme: null,
  salle: null,
  modifieeLe: '2026-12-01T10:00:00.000Z',
  realisation: null,
  ...extra,
});

const controle: ControleEnAttente = {
  controleId: 'c1',
  echeanceId: 'e1',
  materielId: 'm1',
  dateReelle: '2026-12-28',
  resultat: 'CONFORME',
  observations: null,
  controleur: null,
};

const cache = {
  ...CACHE_VIDE,
  echeances: [
    ech('e2', '2027-12-20'),
    ech('e1', '2026-12-20'),
    ech('e3', '2026-12-30', { materielId: 'm2', nature: 'MAINTENANCE_TECHNIQUE' }),
    ech('e4', '2027-01-05', { materielId: 'm3', statut: 'ANNULEE' }),
  ],
};

function test_liaison() {
  const liste = afficherEcheances(cache, '2026-12-28');
  assert.equal(liste[0].echeanceId, 'e1');
  assert.equal(liste[0].statut, 'EN_RETARD');
  assert.equal(liste[3].aFaire, true);
  assert.equal(liste.find((e) => e.echeanceId === 'e4')?.aFaire, false);
  const liees = echeancesLieesParMateriel(liste);
  assert.deepEqual([...liees.keys()], ['m1']);
  assert.equal(liees.get('m1')?.echeanceId, 'e1');
  assert.equal(prochaineApres(liste, liste[0]), '2027-12-20');
}

function test_file_attente() {
  const enAttente = { ...cache, attente: [controle] };
  const liste = afficherEcheances(enAttente, '2026-12-28');
  assert.equal(etatEcheance(liste[0], 'a_jour').libelle, 'Contrôle en attente d’envoi');
  assert.equal(echeancesLieesParMateriel(liste).get('m1')?.echeanceId, 'e2');
  assert.equal(derniereRealisation(liste, 'm1'), '2026-12-28');

  const refuse = afficherEcheances({ ...cache, attente: [{ ...controle, refus: 'Déjà fait' }] }, '2026-12-28');
  assert.equal(etatEcheance(refuse[0], 'a_jour').ton, 'erreur');
  assert.equal(derniereRealisation(refuse, 'm1'), null);

  const transmis = marquerTransmis(enAttente, controle);
  assert.equal(transmis.attente.length, 0);
  const apres = afficherEcheances(transmis, '2026-12-28');
  assert.equal(etatEcheance(apres[0], 'hors_ligne').libelle, 'Contrôle transmis à Régie-Tech');
  assert.equal(etatEcheance(apres[1], 'hors_ligne').ton, 'attente');
  assert.equal(etatEcheance(apres[1], 'a_jour').ton, 'ok');

  assert.equal(controlesOrphelins({ ...CACHE_VIDE, attente: [controle] }).length, 1);
  const seul = afficherEcheances({ ...transmis, echeances: transmis.echeances.filter((e) => e.echeanceId === 'e1') });
  assert.equal(echeancesLieesParMateriel(seul).size, 0);
  assert.equal(materielsPilotes(seul).get('m1')?.echeanceId, 'e1');
}

function test_sync() {
  assert.equal(etatDepuisHttp(200), 'a_jour');
  assert.equal(etatDepuisHttp(401), 'refuse');
  assert.equal(etatDepuisHttp(404), 'indisponible');
  assert.equal(etatDepuisHttp(502), 'hors_ligne');
  assert.equal(refusDefinitif(409), true);
  assert.equal(refusDefinitif(503), false);
  assert.equal(libelleSync('hors_ligne', null, 2), 'Régie-Tech injoignable · 2 contrôles à envoyer');
  assert.deepEqual(lireCache('pas du json'), CACHE_VIDE);
  assert.equal(lireCache(JSON.stringify({ ...cache, attente: [controle] })).attente.length, 1);
  assert.equal(lireReponseEcheances({}), null);
  assert.equal(lireReponseEcheances({ echeances: [ech('x', '2027-01-01'), {}] })?.length, 1);
  assert.match(nouvelIdControle(), /^[\w.:-]{1,100}$/);
  assert.equal(libellePeriodicite('TOUS_X_MOIS', 18), 'Tous les 18 mois');
}

test_liaison();
console.log('  ✓ liaison des échéances Régie-Tech');
test_file_attente();
console.log('  ✓ file d’attente des contrôles');
test_sync();
console.log('  ✓ état de synchronisation');
console.log('OK');
