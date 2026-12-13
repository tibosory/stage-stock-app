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
import { percentDepuisPage } from './lib/faderPad';
import {
  echantillonsCourbe,
  etatPeqDefaut,
  hpfDb,
  lpfDb,
  magnitudeDb,
  magnitudeEtat,
  peqDefaut,
  xVersFreq,
} from './lib/peqCourbe';
import { peutEnvoyerCommandes, viderFileSurPerteLiaison } from './lib/fileCommandes';
import { creerDebounce } from './lib/debounce';
import { estIpv4 } from './lib/ip';
import { couchesMix, dispositionBus, dispositionMix, vuNiveauLocal } from './lib/dispositionMix';

function adresses_spec_v110() {
  assert.equal(PORT_OSC_DM7, 49900);
  assert.equal(adresseSet(P.inchFader, 61), '/yosc:req/set/MIXER:Current/InCh/Fader/Level/61');
  assert.equal(adresseSet(P.inchOn, 1), '/yosc:req/set/MIXER:Current/InCh/Fader/On/1');
  assert.equal(adresseSet(P.inchToMixLevel, 16, 32), '/yosc:req/set/MIXER:Current/InCh/ToMix/Level/16/32');
  assert.equal(adresseSet(P.inchToMixOn, 8, 10), '/yosc:req/set/MIXER:Current/InCh/ToMix/On/8/10');
  assert.equal(adresseSet(P.dcaOn, 12), '/yosc:req/set/MIXER:Current/DCA/Fader/On/12');
  assert.equal(adresseSet(P.inchNom, 25), '/yosc:req/set/MIXER:Current/InCh/Label/Name/25');
  assert.equal(adresseSet(P.inchCue, 4), '/yosc:req/set/MIXER:Current/Cue/InCh/On/4');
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

function fader_pad_page() {
  const box = { x: 100, y: 200, w: 50, h: 100 };
  assert.equal(percentDepuisPage(100, 200, box, true), 100);
  assert.equal(percentDepuisPage(100, 300, box, true), 0);
  assert.equal(percentDepuisPage(125, 250, box, true), 50);
  assert.equal(percentDepuisPage(100, 200, box, false), 0);
  assert.equal(percentDepuisPage(150, 200, box, false), 100);
  console.log('  ✓ fader pageY / pageX');
}

function peq_graphique() {
  const b = peqDefaut();
  b[1] = { freqHz: 1000, gainDb: 6, q: 1.4 };
  const peak = magnitudeDb(1000, b);
  const loin = magnitudeDb(80, b);
  assert.ok(peak > loin);
  assert.ok(peak > 4);
  b[1] = { freqHz: 1000, gainDb: -6, q: 1.4 };
  const creux = magnitudeDb(1000, b);
  assert.ok(creux < -4, 'un cut doit passer sous 0 dB');
  assert.ok(creux < magnitudeDb(80, b));
  assert.equal(echantillonsCourbe(b, 24).length, 24);
  assert.ok(xVersFreq(0, 200) < 30);
  assert.ok(xVersFreq(200, 200) > 15000);

  const etat = etatPeqDefaut();
  etat.hpf = { on: true, freqHz: 100, ordre: 4 };
  assert.ok(hpfDb(25, 100, 4) < -20);
  assert.ok(magnitudeEtat(1000, etat) > magnitudeEtat(25, etat));
  etat.hpf.on = false;
  etat.lpf = { on: true, freqHz: 8000, ordre: 4 };
  assert.ok(lpfDb(18000, 8000, 4) < -12);
  assert.ok(magnitudeEtat(1000, etat) > magnitudeEtat(18000, etat));
  etat.lpf.on = false;
  etat.shelfLo = true;
  etat.bandes[0] = { freqHz: 120, gainDb: 6, q: 0.7 };
  assert.ok(magnitudeEtat(30, etat) > magnitudeEtat(4000, etat));
  etat.shelfLo = false;
  etat.shelfHi = true;
  etat.bandes[3] = { freqHz: 8000, gainDb: -6, q: 0.7 };
  assert.ok(magnitudeEtat(16000, etat) < magnitudeEtat(400, etat));
  console.log('  ✓ courbe PEQ graphique');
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

function disposition_ecran() {
  const telPaysage = dispositionMix(780, 360);
  assert.equal(telPaysage.paysage, true);
  assert.equal(telPaysage.keysEnRangee, true);
  assert.equal(telPaysage.keysUneRangee, true);
  assert.ok(telPaysage.faderMinH >= 176);
  assert.equal(telPaysage.inspectorPortrait, false);
  assert.ok(telPaysage.inspectorW <= 180);
  assert.ok(telPaysage.stripW * telPaysage.tranches <= 780);
  assert.ok(telPaysage.compact);

  const tablette = dispositionMix(1180, 720);
  assert.equal(tablette.paysage, true);
  assert.ok(tablette.stripW > telPaysage.stripW);

  const portrait = dispositionMix(390, 780);
  assert.equal(portrait.paysage, false);
  assert.equal(portrait.keysUneRangee, true);
  assert.ok(portrait.faderMinH >= 240);
  assert.equal(portrait.inspectorPortrait, true);
  assert.ok(portrait.tranches <= 4);
  const portraitCourt = dispositionMix(360, 640);
  assert.ok(portraitCourt.faderMinH >= 240);
  assert.equal(portraitCourt.inspectorPortrait, false);

  const busPaysage = dispositionBus(700, 140, 48);
  assert.equal(busPaysage.colonnes * busPaysage.lignes >= 48, true);
  assert.ok(busPaysage.cote * busPaysage.lignes + 6 * (busPaysage.lignes - 1) <= 140 + 2);

  const busPortrait = dispositionBus(360, 220, 48);
  assert.ok(busPortrait.colonnes * busPortrait.lignes >= 48);
  console.log('  ✓ disposition Mix / bus selon l’écran');
}

function couches_et_vu() {
  const c = couchesMix(72, 8);
  assert.equal(c.length, 9);
  assert.equal(c[0]!.libelle, '1–8');
  assert.equal(couchesMix(72, 8, 'CH')[0]!.libelle, 'CH 1–8');
  assert.equal(couchesMix(48, 8, 'MIX')[1]!.libelle, 'MIX 9–16');
  assert.equal(c[8]!.debut, 65);
  assert.equal(c[8]!.fin, 72);
  assert.equal(couchesMix(24, 8).length, 3);
  assert.deepEqual(couchesMix(0, 8), []);
  assert.equal(vuNiveauLocal(FADER_INF, true), 0);
  assert.equal(vuNiveauLocal(0, false), 0);
  assert.ok(vuNiveauLocal(0, true) > 40);
  console.log('  ✓ couches MixPad et VU local');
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
  assert.match(kt, /SCREEN_ORIENTATION_SENSOR/);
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
  fader_pad_page();
  peq_graphique();
  file_sans_replay();
  ip_ok();
  disposition_ecran();
  couches_et_vu();
  isolation();
  await debounce_cancel();
}

void main();
