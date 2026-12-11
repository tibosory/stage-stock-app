import assert from 'node:assert/strict';
import { catalogueMaquette } from './adapters/stub/catalog';
import {
  filtrerProjecteurs,
  projecteurVoisin,
  typesDisponibles,
} from './adapters/stub/filterProjecteurs';
import { peutEnvoyerCommandes, viderFileSurPerteLiaison } from './fileCommandes';
import { creerDebounce } from './debounce';
import { estIpv4 } from './ip';
import { snapshotDepuisNetInfo } from './lireReseau';
import { etatDualPret, reduireDual } from './liaisonDual';
import { fusionnerGroupeOsc, memoireDepuisCueOsc } from './adapters/eos/parseGroupes';
import { adresseIntensite, patchDepuisOutParam } from './adapters/eos/commandesEos';
import {
  diffSubscribe,
  FILTRES_OSC_FOCUS,
  nomsOscASubscribe,
  peutChangerSelection,
  pingDansFiltres,
} from './subscribeCible';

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
  assert.equal(peutEnvoyerCommandes('eos', 'pret'), true);
  assert.equal(peutEnvoyerCommandes('eos', 'patch'), false);
  assert.equal(peutEnvoyerCommandes('maquette', 'pret'), false);
  console.log('  ✓ file vidée, maquette n’envoie rien');
}

async function debounce_last_wins_and_cancel() {
  const calls: number[] = [];
  const d = creerDebounce<number>(20, v => calls.push(v));
  d.push(1);
  d.push(2);
  d.push(3);
  await new Promise(r => setTimeout(r, 50));
  assert.deepEqual(calls, [3]);
  d.push(4);
  d.cancel();
  await new Promise(r => setTimeout(r, 50));
  assert.deepEqual(calls, [3]);
  console.log('  ✓ debounce dernière valeur, cancel sans envoi');
}

function parse_groupes_et_params() {
  const g = fusionnerGroupeOsc('/eos/out/get/group/2/list/0/5', [0, 'uid', 'FACE', 1, 12]);
  assert.equal(g?.numero, 2);
  assert.equal(g?.label, 'FACE');
  assert.deepEqual(g?.canaux, [1, 12]);
  const g2 = fusionnerGroupeOsc('/eos/out/get/group/2/channels/list/0/2', [1, 12], g ?? undefined);
  assert.deepEqual(g2?.canaux, [1, 12]);
  const m = memoireDepuisCueOsc('/eos/out/get/cue/1/1/list/0/3', [0, 'uid', 'GO SHOW']);
  assert.equal(m?.liste, 1);
  assert.equal(m?.numero, 1);
  assert.equal(m?.label, 'GO SHOW');
  assert.equal(adresseIntensite(12), '/eos/chan/12/intens');
  assert.deepEqual(patchDepuisOutParam('/eos/out/param/intens', [80, 0, 100]), { intensite: 80 });
  assert.equal(patchDepuisOutParam('/eos/out/param/red', [1]), null);
  console.log('  ✓ parse groupes / cues / out-param');
}

function subscribe_cible_et_verrou() {
  assert.equal(pingDansFiltres(FILTRES_OSC_FOCUS), true);
  assert.ok(FILTRES_OSC_FOCUS.includes('/eos/out/ping'));
  assert.deepEqual(nomsOscASubscribe(['intensite', 'couleur', 'pan']), ['intens', 'pan']);
  assert.deepEqual(diffSubscribe(['intens', 'pan'], ['intens']), {
    activer: [],
    couper: ['pan'],
  });
  assert.equal(peutChangerSelection(true), false);
  assert.equal(peutChangerSelection(false), true);
  console.log('  ✓ subscribe ciblé (ping conservé) et verrou');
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
  assert.equal(cell.vpn, false);
  assert.equal(wifi.wifiSocketLie, false);
  const dual = snapshotDepuisNetInfo(
    {
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: {},
    } as never,
    '10.1.2.3',
    { wifiHeld: true, cellularHeld: true, vpn: false, boundSocketToWifi: true }
  );
  assert.equal(dual.internet, 'ok');
  assert.equal(dual.wifiLocal, 'ok');
  assert.equal(dual.wifiSocketLie, true);
  assert.equal(dual.cellulaireTenu, true);
  const vpn = snapshotDepuisNetInfo(null, null, {
    wifiHeld: false,
    cellularHeld: false,
    vpn: true,
    boundSocketToWifi: false,
  });
  assert.equal(vpn.vpn, true);
  console.log('  ✓ IPv4 et voyants internet ≠ wifi');
}

function dual_perte_sans_replay() {
  const pret = etatDualPret();
  const wifi = reduireDual(pret, 'wifi_perdu');
  assert.equal(wifi.commandesActives, false);
  assert.equal(wifi.rejouerFile, false);
  assert.equal(wifi.accueilProNotifie, false);
  const cell = reduireDual(pret, 'cell_perdu');
  assert.equal(cell.commandesActives, true);
  assert.equal(cell.remoteContinue, true);
  assert.equal(cell.accueilProNotifie, false);
  const fermer = reduireDual(pret, 'fermer');
  assert.equal(fermer.rejouerFile, false);
  console.log('  ✓ dual : Wi‑Fi perdu coupe Remote, 5G perdue non, pas de replay');
}

async function main() {
  console.log('remote.spec.ts');
  catalog_paramsNeverInvented();
  filter_search_and_sort();
  file_no_replay();
  parse_groupes_et_params();
  subscribe_cible_et_verrou();
  ip_and_net();
  dual_perte_sans_replay();
  await debounce_last_wins_and_cancel();
}

void main();
