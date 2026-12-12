import assert from 'node:assert/strict';
import {
  contactMatchesAnnuaireFilter,
  contactMatchesAnnuaireSearch,
  capiPersonnelId,
} from '../lib/accueilProAnnuaire.utils';

function test_filters() {
  const perm = { kind: 'personnel' as const, statut: 'PERMANENT' };
  const inter = { kind: 'personnel' as const, statut: 'INTERMITTENT' };
  const cie = { kind: 'personnel' as const, statut: 'COMPAGNIE' };
  const vac = { kind: 'personnel' as const, statut: 'VACATAIRE' };
  const prest = { kind: 'prestataire' as const, statut: null };
  const utile = { kind: 'contact_utile' as const, statut: null };

  assert.equal(contactMatchesAnnuaireFilter(perm, 'tous'), true);
  assert.equal(contactMatchesAnnuaireFilter(perm, 'PERMANENT'), true);
  assert.equal(contactMatchesAnnuaireFilter(inter, 'PERMANENT'), false);
  assert.equal(contactMatchesAnnuaireFilter(inter, 'INTERMITTENT'), true);
  assert.equal(contactMatchesAnnuaireFilter(cie, 'COMPAGNIE'), true);
  assert.equal(contactMatchesAnnuaireFilter(vac, 'autres'), true);
  assert.equal(contactMatchesAnnuaireFilter(perm, 'autres'), false);
  assert.equal(contactMatchesAnnuaireFilter(prest, 'prestataire'), true);
  assert.equal(contactMatchesAnnuaireFilter(prest, 'PERMANENT'), false);
  assert.equal(contactMatchesAnnuaireFilter(utile, 'contact_utile'), true);
  console.log('  ✓ filtres statut / kind');
}

function test_search() {
  const row = {
    nom: 'Jean Dupont',
    role: 'Régisseur lumière',
    organisation: 'Le Vellein',
    telephone: '0601020304',
    email: 'jean@salle.fr',
  };
  assert.equal(contactMatchesAnnuaireSearch(row, ''), true);
  assert.equal(contactMatchesAnnuaireSearch(row, 'dupont'), true);
  assert.equal(contactMatchesAnnuaireSearch(row, 'lumière'), true);
  assert.equal(contactMatchesAnnuaireSearch(row, 'lumiere'), true);
  assert.equal(contactMatchesAnnuaireSearch(row, '0601'), true);
  assert.equal(contactMatchesAnnuaireSearch(row, 'inconnu'), false);
  console.log('  ✓ recherche');
}

function test_id() {
  assert.equal(capiPersonnelId({ id: 'capi-ap-pers:abc' }), 'capi-tm:capi-ap-pers:abc');
  console.log('  ✓ id fiche locale');
}

console.log('accueilpro-annuaire.spec.ts');
test_filters();
test_search();
test_id();
console.log('OK');
