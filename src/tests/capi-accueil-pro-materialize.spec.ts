import assert from 'node:assert/strict';
import {
  capiLieuRefIdCandidates,
  personnelKindFromCapiContact,
  shouldMaterializeSpectacleRef,
  spectacleDateKey,
} from '../lib/capiAccueilProMaterialize.utils';

function test_skip_saison() {
  assert.equal(shouldMaterializeSpectacleRef({ categorieCode: 'SAISON' }), false);
  assert.equal(shouldMaterializeSpectacleRef({ categorieCode: 'saison' }), false);
  assert.equal(shouldMaterializeSpectacleRef({ categorieCode: 'EVENEMENT' }), true);
  assert.equal(shouldMaterializeSpectacleRef({ categorieCode: 'creation' }), true);
}

function test_personnel_kind() {
  assert.equal(personnelKindFromCapiContact('personnel'), 'lieu');
  assert.equal(personnelKindFromCapiContact('prestataire'), 'externe');
  assert.equal(personnelKindFromCapiContact('contact_utile'), 'externe');
  assert.equal(personnelKindFromCapiContact(null), 'externe');
}

function test_date_key() {
  assert.equal(spectacleDateKey({ dateDebut: '2026-11-18T12:00:00', dateFin: '' }), '2026-11-18');
  assert.equal(spectacleDateKey({ dateDebut: '', dateFin: '2026-11-20' }), '2026-11-20');
  assert.equal(spectacleDateKey({ dateDebut: '', dateFin: '' }), '1970-01-01');
}

function test_lieu_candidates() {
  const withPrefix = capiLieuRefIdCandidates({
    capiLieuRefId: 'capi-lieu-salle:abc',
    salleId: 'abc',
  });
  assert.deepEqual(withPrefix, ['capi-lieu-salle:abc', 'capi-lieu-ext:abc']);
  const empty = capiLieuRefIdCandidates({ capiLieuRefId: '', salleId: '' });
  assert.deepEqual(empty, []);
  const ext = capiLieuRefIdCandidates({
    capiLieuRefId: 'capi-lieu-ext:xyz',
    salleId: 'xyz',
  });
  assert.ok(ext.includes('capi-lieu-ext:xyz'));
  assert.ok(ext.includes('capi-lieu-salle:xyz'));
}

console.log('capi-accueil-pro-materialize.spec.ts');
test_skip_saison();
console.log('  ✓ saison exclue, spectacles et événements gardés');
test_personnel_kind();
console.log('  ✓ personnel CAPI → équipe du lieu');
test_date_key();
console.log('  ✓ date de début avec repli');
test_lieu_candidates();
console.log('  ✓ candidats lieu salle / extérieur');
console.log('OK');
