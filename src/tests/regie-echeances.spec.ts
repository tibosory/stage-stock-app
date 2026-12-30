import assert from 'node:assert/strict';
import {
  CACHE_VIDE,
  ControleEnAttente,
  EcheanceRegie,
  afficherEcheances,
  controlesOrphelins,
  corpsControle,
  mimePiece,
  nomPhoto,
  piecesOrphelines,
  refusPiece,
  resumeControle,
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
  propositionValide,
  controlesSpontanesEnAttente,
  lireSpontanes,
  lireHistorique,
  historiqueDuMateriel,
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

function test_complements() {
  const photo = { pieceId: 'ph1', type: 'photo' as const, uri: 'file:///a.jpg', nom: 'photo-1.jpg' };
  const rapport = { pieceId: 'r1', type: 'rapport' as const, uri: 'file:///r.pdf', nom: 'rapport.pdf' };
  const c: ControleEnAttente = {
    ...controle,
    anomalies: [{ description: 'Couture', gravite: 'FORTE' }],
    pieces: [photo, rapport],
  };
  const corps = corpsControle(c);
  assert.equal('pieces' in corps, false);
  assert.equal(corps.anomalies?.length, 1);
  assert.equal(resumeControle(c), '1 anomalie · 1 photo · Rapport PDF');

  const transmis = marquerTransmis({ ...cache, attente: [c] }, c);
  assert.equal(transmis.pieces.length, 2);
  assert.equal(transmis.pieces[0].controleId, 'c1');
  assert.equal(etatEcheance(afficherEcheances(transmis, '2026-12-28')[0], 'a_jour').libelle, 'Contrôle transmis · 2 pièces à envoyer');
  const refuse = { ...transmis, pieces: [{ ...transmis.pieces[0], refus: 'Format' }] };
  assert.equal(etatEcheance(afficherEcheances(refuse, '2026-12-28')[0], 'a_jour').ton, 'erreur');
  assert.equal(piecesOrphelines({ ...transmis, echeances: [] }).length, 2);
  assert.deepEqual(lireCache(JSON.stringify({ echeances: [], attente: [] })).pieces, []);
  assert.equal(refusPiece(413), true);
  assert.equal(refusPiece(500), false);
  assert.equal(nomPhoto('file:///x', 2, 'image/png'), 'photo-2.png');
  assert.equal(nomPhoto('file:///x.jpeg', 1), 'photo-1.jpg');
  assert.equal(mimePiece(rapport), 'application/pdf');
  assert.equal(libelleSync('hors_ligne', null, 0, 1), 'Régie-Tech injoignable · 1 pièce à envoyer');
}

test_complements();
console.log('  ✓ anomalies et pièces du contrôle');
function test_proposition() {
  assert.equal(propositionValide('', '2026-12-28'), true);
  assert.equal(propositionValide('2027-01-10', '2026-12-28'), true);
  assert.equal(propositionValide('2026-12-28', '2026-12-28'), false);
  const spontane: ControleEnAttente = {
    ...controle,
    echeanceId: '',
    nature: 'EPI',
    prochaineEcheanceProposee: '2027-06-01',
  };
  const corps = corpsControle(spontane);
  assert.equal('echeanceId' in corps, false);
  assert.equal(corps.nature, 'EPI');
  assert.equal(corps.prochaineEcheanceProposee, '2027-06-01');
  const lie = corpsControle({ ...controle, prochaineEcheanceProposee: '2027-06-01' });
  assert.equal(lie.echeanceId, 'e1');
  assert.equal('nature' in lie, false);
  const transmis = marquerTransmis({ ...CACHE_VIDE, attente: [spontane] }, spontane);
  assert.equal(transmis.spontanes[0].proposition, '2027-06-01');
  assert.equal(controlesSpontanesEnAttente({ ...CACHE_VIDE, attente: [spontane] }).length, 1);
  assert.equal(lireSpontanes({ spontanes: transmis.spontanes }).length, 1);
  assert.deepEqual(lireCache(JSON.stringify({ echeances: [] })).spontanes, []);
}

function test_historique() {
  const lignes = lireHistorique({
    historique: [
      {
        controleId: 'h1',
        materielId: 'm1',
        programmeId: 'p1',
        programme: 'Harnais',
        nature: 'EPI',
        dateReelle: '2025-06-01',
        datePrevue: '2025-06-15',
        resultat: 'CONFORME',
        observations: null,
        controleur: null,
        spontane: false,
      },
      {
        controleId: 'h2',
        materielId: 'm1',
        programmeId: null,
        programme: null,
        nature: 'EPI',
        dateReelle: '2026-02-01',
        datePrevue: null,
        resultat: 'OBSERVATIONS',
        observations: 'Couture',
        controleur: 'Alex',
        spontane: true,
      },
      {
        controleId: 'h3',
        materielId: 'm2',
        programmeId: 'p2',
        programme: 'Nacelle',
        nature: 'VGP_HORS_EPI',
        dateReelle: '2026-03-01',
        datePrevue: '2026-03-01',
        resultat: 'CONFORME',
        observations: null,
        controleur: null,
        spontane: false,
      },
    ],
  });
  assert.equal(lignes.length, 3);
  assert.deepEqual(
    historiqueDuMateriel(lignes, 'm1').map((c) => c.controleId),
    ['h2', 'h1'],
  );
  assert.deepEqual(
    historiqueDuMateriel(lignes, 'm1', 'p1').map((c) => c.controleId),
    ['h2', 'h1'],
  );
  assert.deepEqual(lireCache(JSON.stringify({ echeances: [] })).historique, []);
  const transmis = marquerTransmis(
    { ...CACHE_VIDE, historique: lignes, attente: [controle] },
    controle,
  );
  assert.equal(transmis.historique[0].controleId, controle.controleId);
}

test_historique();
console.log('  ✓ historique des contrôles');
test_proposition();
console.log('  ✓ proposition et contrôle spontané');
test_liaison();
console.log('  ✓ liaison des échéances Régie-Tech');
test_file_attente();
console.log('  ✓ file d’attente des contrôles');
test_sync();
console.log('  ✓ état de synchronisation');
console.log('OK');
