import assert from 'node:assert/strict';
import { catalogueMaquette } from './adapters/stub/catalog';
import {
  filtrerProjecteurs,
  projecteurVoisin,
  typesDisponibles,
} from './adapters/stub/filterProjecteurs';
import { peutEnvoyerCommandes, viderFileSurPerteLiaison } from './fileCommandes';
import { estIpv4 } from './ip';
import { snapshotDepuisNetInfo } from './lireReseau';

function catalog_paramsNeverInvented() {
  const c = catalogueMaquette();
  const pc = c.projecteurs.find(p => p.canal === 1);
  assert.ok(pc);
  assert.deepEqual(pc.parametres, ['intensite']);
  assert.equal(pc.parametres.includes('pan'), false);
  const lyre = c.projecteurs.find(p => p.canal === 21);
  assert.ok(lyre?.parametres.includes('pan'));
  assert.equal(c.adapter.aCapacite('cues'), false);
  assert.equal(c.adapter.aCapacite('intensite'), true);
  console.log('  ✓ stub : params réels seulement, pas de cues');
}

function filter_search_and_sort() {
  const { projecteurs } = catalogueMaquette();
  const wash = filtrerProjecteurs(projecteurs, { recherche: 'jardin', type: null, tri: 'canal' });
  assert.equal(wash.length, 1);
  assert.equal(wash[0].canal, 12);
  const types = typesDisponibles(projecteurs);
  assert.ok(types.includes('PC 1 kW'));
  const univ = filtrerProjecteurs(projecteurs, { recherche: '', type: null, tri: 'univers' });
  assert.ok(univ[0].univers <= univ[univ.length - 1].univers);
  const next = projecteurVoisin(projecteurs, '1', 1);
  assert.equal(next?.id, '2');
  console.log('  ✓ filtre / tri / voisin');
}

function file_no_replay() {
  const emptied = viderFileSurPerteLiaison([
    { id: '1', kind: 'intensite', cible: '12', createdAt: 1 },
  ]);
  assert.deepEqual(emptied, []);
  assert.equal(peutEnvoyerCommandes('maquette'), false);
  assert.equal(peutEnvoyerCommandes('idle'), false);
  assert.equal(peutEnvoyerCommandes('osc_pret'), true);
  console.log('  ✓ file vidée, maquette n’envoie rien');
}

function ip_and_net() {
  assert.equal(estIpv4('192.168.10.10'), true);
  assert.equal(estIpv4('10.0.0.1'), true);
  assert.equal(estIpv4('256.1.1.1'), false);
  assert.equal(estIpv4(''), false);
  const wifi = snapshotDepuisNetInfo(
    {
      type: 'wifi',
      isConnected: true,
      isInternetReachable: false,
      details: { ssid: 'Lumiere' },
    } as never,
    '192.168.10.42'
  );
  assert.equal(wifi.wifiLocal, 'ok');
  assert.equal(wifi.internet, 'veille');
  assert.equal(wifi.ssid, 'Lumiere');
  const cell = snapshotDepuisNetInfo(
    {
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: {},
    } as never,
    null
  );
  assert.equal(cell.internet, 'ok');
  assert.equal(cell.wifiLocal, 'veille');
  assert.equal(cell.typeTransport, 'cellulaire');
  console.log('  ✓ IPv4 et voyants internet ≠ wifi');
}

console.log('remote.spec.ts');
catalog_paramsNeverInvented();
filter_search_and_sort();
file_no_replay();
ip_and_net();
