import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { encodeOsc, decodeOsc } from './osc/oscCodec';
import {
  adresseSet,
  CAPACITES_DM7,
  formaterNumeroScene,
  P,
  PORT_OSC_DM7,
} from './adapters/yamaha-dm7/adresses';
import {
  FADER_INF,
  dbVersEntier,
  faderVersPercent,
  formaterDb,
  percentVersFader,
  peqFreqVersEntier,
} from './adapters/yamaha-dm7/fader';
import { peutEnvoyerCommandes, viderFileSurPerteLiaison } from './lib/fileCommandes';
import { creerDebounce } from './lib/debounce';
import { estIpv4 } from './lib/ip';

function adresses_spec_v110() {
  assert.equal(PORT_OSC_DM7, 49900);
  assert.equal(adresseSet(P.inchFader, 61), '/yosc:req/set/MIXER:Current/InCh/Fader/Level/61');
  assert.equal(adresseSet(P.inchOn, 1), '/yosc:req/set/MIXER:Current/InCh/Fader/On/1');
  assert.equal(adresseSet(P.inchToMixLevel, 16, 32), '/yosc:req/set/MIXER:Current/InCh/ToMix/Level/16/32');
  assert.equal(adresseSet(P.inchToMixOn, 8, 10), '/yosc:req/set/MIXER:Current/InCh/ToMix/On/8/10');
  assert.equal(adresseSet(P.dcaOn, 12), '/yosc:req/set/MIXER:Current/DCA/Fader/On/12');
  assert.equal(adresseSet(P.inchNom, 25), '/yosc:req/set/MIXER:Current/InCh/Label/Name/25');
  assert.equal(formaterNumeroScene(4), '4.00');
  assert.equal(CAPACITES_DM7.metres, false);
  assert.equal(CAPACITES_DM7.lectureEtat, false);
  console.log('  ✓ adresses OSC = exemples spec V1.1.0');
}

function codec_set_entier() {
  const bytes = encodeOsc(adresseSet(P.inchFader, 61), [0]);
  const d = decodeOsc(bytes);
  assert.equal(d.address, '/yosc:req/set/MIXER:Current/InCh/Fader/Level/61');
  assert.deepEqual(d.args, [0]);
  const scene = encodeOsc('/yosc:req/ssrecallt_ex', ['scene_a', '4.00']);
  const s = decodeOsc(scene);
  assert.equal(s.address, '/yosc:req/ssrecallt_ex');
  assert.deepEqual(s.args, ['scene_a', '4.00']);
  console.log('  ✓ codec set / ssrecallt_ex');
}

function fader_echelle() {
  assert.equal(percentVersFader(0), FADER_INF);
  assert.equal(dbVersEntier(0), 0);
  assert.equal(dbVersEntier(10), 1000);
  assert.equal(formaterDb(FADER_INF), '−∞');
  assert.equal(formaterDb(0), '0.0 dB');
  assert.ok(faderVersPercent(0) > 0);
  assert.equal(peqFreqVersEntier(1000), 10000);
  console.log('  ✓ échelle fader / PEQ freq');
}

function file_sans_replay() {
  assert.deepEqual(viderFileSurPerteLiaison([{ id: 1 }]), []);
  assert.equal(peutEnvoyerCommandes('maquette'), false);
  assert.equal(peutEnvoyerCommandes('idle'), false);
  assert.equal(peutEnvoyerCommandes('dm7', 'ouvert'), true);
  assert.equal(peutEnvoyerCommandes('dm7', 'pret'), true);
  assert.equal(peutEnvoyerCommandes('dm7', 'perdu'), false);
  console.log('  ✓ pas de replay, maquette n’envoie rien');
}

async function debounce_cancel() {
  const calls: number[] = [];
  const d = creerDebounce<number>(20, v => calls.push(v));
  d.push(1);
  d.push(2);
  await new Promise(r => setTimeout(r, 50));
  assert.deepEqual(calls, [2]);
  d.push(3);
  d.cancel();
  await new Promise(r => setTimeout(r, 50));
  assert.deepEqual(calls, [2]);
  console.log('  ✓ debounce cancel');
}

function ip_ok() {
  assert.equal(estIpv4('192.168.10.20'), true);
  assert.equal(estIpv4('999.1.1.1'), false);
  console.log('  ✓ IPv4');
}

function lister(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) lister(p, acc);
    else if (/\.(ts|tsx|kt)$/.test(name) && !name.endsWith('.spec.ts')) acc.push(p);
  }
  return acc;
}

function isolation() {
  const root = process.cwd();
  const app = readFileSync(join(root, 'App.tsx'), 'utf8');
  assert.match(app, /getComponent=\{\(\) => require\('\.\/src\/audio-remote\/AudioWorkspace'\)/);
  assert.doesNotMatch(app, /import .*AudioWorkspace/);
  const interdits = [
    'ConnectionContext',
    'catalogDb',
    "from '../../db/",
    "from '../../../db/",
    'EosClient',
    'nativeTcpTransport',
    'src/screens/accueilpro',
    '/yosc:req/get',
    'bindProcessToNetwork',
  ];
  for (const f of lister(join(root, 'src/audio-remote'))) {
    const txt = readFileSync(f, 'utf8');
    for (const mot of interdits) {
      assert.equal(txt.includes(mot), false, `${f} contient ${mot}`);
    }
  }
  const kt = readFileSync(
    join(
      root,
      'modules/cattrack-audio-net/android/src/main/java/expo/modules/cattrackaudionet/CattrackAudioNetModule.kt'
    ),
    'utf8'
  );
  assert.match(kt, /DatagramSocket/);
  assert.match(kt, /bindSocket/);
  assert.doesNotMatch(kt, /\.bindProcessToNetwork\s*\(/);
  assert.doesNotMatch(kt, /java\.net\.Socket[^(]/);
  const lightKt = readFileSync(
    join(
      root,
      'modules/cattrack-remote-net/android/src/main/java/expo/modules/cattrackremotenet/CattrackRemoteNetModule.kt'
    ),
    'utf8'
  );
  assert.doesNotMatch(lightKt, /DatagramSocket/);
  console.log('  ✓ isolation lazy, pas Eos, pas get, UDP séparé, pas bindProcess');
}

async function main() {
  console.log('audio.spec.ts');
  adresses_spec_v110();
  codec_set_entier();
  fader_echelle();
  file_sans_replay();
  ip_ok();
  isolation();
  await debounce_cancel();
}

void main();
