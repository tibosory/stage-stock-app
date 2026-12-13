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
import { creerCompteurOsc } from './compteurOsc';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fusionnerGroupeOsc, memoireDepuisCueOsc } from './adapters/eos/parseGroupes';
import {
  adresseIntensite,
  adresseRoue,
  adresseTouche,
  estToucheEos,
  patchDepuisOutParam,
  texteCommandeOsc,
} from './adapters/eos/commandesEos';
import { percentDepuisPage } from './lib/faderPad';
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
  assert.equal(adresseTouche('go_0'), '/eos/key/go_0');
  assert.equal(adresseTouche('stop'), '/eos/key/stop');
  assert.equal(adresseRoue(), '/eos/wheel');
  assert.equal(estToucheEos('full'), true);
  assert.equal(estToucheEos('invente'), false);
  assert.equal(estToucheEos('thru'), true);
  assert.equal(estToucheEos('record'), true);
  assert.equal(estToucheEos('softkey_1'), true);
  assert.equal(adresseTouche('thru'), '/eos/key/thru');
  assert.equal(adresseTouche('record'), '/eos/key/record');
  assert.equal(texteCommandeOsc('/eos/out/cmd', ['Chan 12 At Full']), 'Chan 12 At Full');
  assert.equal(texteCommandeOsc('/eos/out/param/intens', ['x']), null);
  assert.deepEqual(patchDepuisOutParam('/eos/out/param/intens', [80, 0, 100]), { intensite: 80 });
  assert.equal(patchDepuisOutParam('/eos/out/param/red', [1]), null);
  console.log('  ✓ parse groupes / cues / out-param');
}

function subscribe_cible_et_verrou() {
  assert.equal(pingDansFiltres(FILTRES_OSC_FOCUS), true);
  assert.ok(FILTRES_OSC_FOCUS.includes('/eos/out/ping'));
  assert.ok(FILTRES_OSC_FOCUS.includes('/eos/out/cmd'));
  assert.deepEqual(nomsOscASubscribe(['intensite', 'couleur', 'pan']), ['intens', 'pan']);
  assert.deepEqual(diffSubscribe(['intens', 'pan'], ['intens']), {
    activer: [],
    couper: ['pan'],
  });
  assert.equal(peutChangerSelection(true), false);
  assert.equal(peutChangerSelection(false), true);
  console.log('  ✓ subscribe ciblé (ping conservé) et verrou');
}

function fader_pad_page() {
  const box = { x: 10, y: 20, w: 100, h: 200 };
  assert.equal(percentDepuisPage(10, 20, box, true), 100);
  assert.equal(percentDepuisPage(10, 220, box, true), 0);
  assert.equal(percentDepuisPage(60, 20, box, false), 50);
  console.log('  ✓ fader pageY / pageX');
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

function compteur_fenetre() {
  const c = creerCompteurOsc(100);
  c.noteEnvoi(1000);
  c.noteRetour(1000);
  c.noteEnvoi(1030);
  assert.equal(c.snapshot(1030).envoyes, 2);
  assert.equal(c.snapshot(1030).recus, 1);
  assert.equal(c.snapshot(1030).parSeconde, 3);
  assert.equal(c.snapshot(1140).parSeconde, 0);
  c.reset();
  assert.equal(c.snapshot(2000).envoyes, 0);
  console.log('  ✓ compteur OSC fenêtre / reset');
}

function listerTs(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) listerTs(p, acc);
    else if (/\.(ts|tsx|kt)$/.test(name) && !name.endsWith('.spec.ts')) acc.push(p);
  }
  return acc;
}

function isolation_accueil_pro_et_stock() {
  const root = process.cwd();
  const app = readFileSync(join(root, 'App.tsx'), 'utf8');
  assert.match(app, /getComponent=\{\(\) => require\('\.\/src\/remote\/RemoteWorkspace'\)/);
  assert.doesNotMatch(app, /import .*RemoteWorkspace/);
  const interdits = [
    'ConnectionContext',
    'catalogDb',
    "from '../../db/",
    "from '../../../db/",
    'bindProcessToNetwork',
    'src/screens/accueilpro',
  ];
  for (const f of listerTs(join(root, 'src/remote'))) {
    const txt = readFileSync(f, 'utf8');
    for (const mot of interdits) {
      assert.equal(txt.includes(mot), false, `${f} contient ${mot}`);
    }
  }
  const kt = readFileSync(
    join(
      root,
      'modules/cattrack-remote-net/android/src/main/java/expo/modules/cattrackremotenet/CattrackRemoteNetModule.kt'
    ),
    'utf8'
  );
  assert.match(kt, /bindSocket/);
  assert.match(kt, /SCREEN_ORIENTATION_SENSOR/);
  assert.doesNotMatch(kt, /\.bindProcessToNetwork\s*\(/);
  console.log('  ✓ isolation lazy load, pas Accueil Pro / stock / bindProcess');
}

async function main() {
  console.log('remote.spec.ts');
  catalog_paramsNeverInvented();
  filter_search_and_sort();
  file_no_replay();
  parse_groupes_et_params();
  fader_pad_page();
  subscribe_cible_et_verrou();
  ip_and_net();
  dual_perte_sans_replay();
  compteur_fenetre();
  isolation_accueil_pro_et_stock();
  await debounce_last_wins_and_cancel();
}

void main();
