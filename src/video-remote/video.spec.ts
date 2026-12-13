import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ARTNET_CH_MODE2, ARTNET_DMX, MODELE_PT_RZ120, PORT_ARTNET, PORT_LAN_PANASONIC, PORT_PJLINK, modeleEstRz120 } from './adapters/pt-rz120/constantes';
import { LAN, parserGreetingNtcontrol, parserQpw, parserQsh, parserReponseLan, trameLan } from './adapters/pt-rz120/commandesLan';
import { PJ, parserAvmt, parserGreetingPjlink, parserPjlink, parserPowrStatut } from './adapters/pt-rz120/pjlink';
import { dmxLens, encoderArtDmx } from './adapters/pt-rz120/artnet';
import { hashNtcontrolNode } from './lib/ntcontrol';
import { estIpv4 } from './lib/ip';

function lister(dir: string): string[] {
  const out: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...lister(p));
    else out.push(p);
  }
  return out;
}

function ports_notice() {
  assert.equal(PORT_LAN_PANASONIC, 1024);
  assert.equal(PORT_PJLINK, 4352);
  assert.equal(PORT_ARTNET, 6454);
  assert.equal(MODELE_PT_RZ120, 'PT-RZ120');
  console.log('  ✓ ports notice LAN 1024 / PJLink 4352 / Art-Net 6454');
}

function modele_uniquement_rz120() {
  assert.equal(modeleEstRz120('PT-RZ120'), true);
  assert.equal(modeleEstRz120('PT RZ120'), true);
  assert.equal(modeleEstRz120('%1INF2=PT-RZ120'), true);
  assert.equal(modeleEstRz120('PT-RZ1230'), false);
  assert.equal(modeleEstRz120('PTRZ1230'), false);
  assert.equal(modeleEstRz120('RZ1230'), false);
  console.log('  ✓ INF2 PT-RZ120 accepté, PT-RZ1230 refusé');
}

function lan_trames() {
  assert.equal(trameLan('QPW'), '00QPW\r');
  const h = hashNtcontrolNode('admin1', 'secret', 'aabbccdd');
  assert.equal(h.length, 32);
  assert.equal(trameLan('QPW', h), `${h}00QPW\r`);
  const r = parserReponseLan('00001');
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(parserQpw(r.corps), 'marche');
  const veille = parserReponseLan('00000');
  assert.equal(veille.ok, true);
  if (veille.ok) assert.equal(parserQpw(veille.corps), 'veille');
  assert.equal(parserQsh('0'), 'ouvert');
  assert.equal(parserQsh('1'), 'ferme');
  assert.equal(parserGreetingNtcontrol('NTCONTROL 0')?.mode, 0);
  assert.equal(parserGreetingNtcontrol('NTCONTROL 1 aabbccdd')?.alea, 'aabbccdd');
  assert.equal(LAN.puissanceOn, 'PON');
  assert.equal(LAN.voletFerme, 'OSH:1');
  assert.equal(LAN.source('HD1'), 'IIS:HD1');
  assert.equal(LAN.lensHome, 'VXX:LNSI1=+00001');
  assert.match(LAN.lensH('+', 'normal'), /LNSI2=/);
  console.log('  ✓ LAN 00QPW, NTCONTROL, PON/OSH/IIS/LNSI');
}

function pjlink_classe() {
  assert.equal(PJ.queryInf2, '%1INF2 ?\r');
  assert.equal(PJ.powrOn, '%1POWR 1\r');
  const inf = parserPjlink('%1INF2=PT-RZ120');
  assert.equal(inf?.ok, true);
  assert.equal(inf?.data, 'PT-RZ120');
  assert.equal(parserPowrStatut('0'), 'veille');
  assert.equal(parserPowrStatut('1'), 'marche');
  assert.equal(parserPowrStatut('2'), 'preparation');
  assert.equal(parserAvmt('30'), 'ouvert');
  assert.equal(parserAvmt('31'), 'ferme');
  assert.equal(parserGreetingPjlink('PJLINK 0')?.auth, false);
  console.log('  ✓ PJLink Class 1 INF2 / POWR / AVMT');
}

function artnet_mode2() {
  assert.deepEqual(ARTNET_CH_MODE2, {
    lightOutput: 1,
    inputSelect: 2,
    lensPosition: 3,
    lensH: 4,
    lensV: 5,
    lensFocus: 6,
    lensZoom: 7,
    power: 8,
    geometry: 9,
    customMasking: 10,
    enable: 11,
  });
  assert.ok(ARTNET_DMX.lensStop >= 96 && ARTNET_DMX.lensStop <= 159);
  assert.ok(ARTNET_DMX.enable >= 128);
  assert.ok(ARTNET_DMX.powerOn >= 192);
  assert.ok(ARTNET_DMX.powerStandby <= 63);
  const pkt = encoderArtDmx({
    universe: 0,
    start: 1,
    canaux: { lensH: dmxLens('+', 'fin'), power: ARTNET_DMX.powerOn },
  });
  assert.equal(pkt[8], 0x00);
  assert.equal(pkt[9], 0x50);
  assert.equal(pkt[18 + 10], ARTNET_DMX.enable);
  assert.equal(pkt[18 + 3], dmxLens('+', 'fin'));
  assert.equal(pkt[18 + 7], ARTNET_DMX.powerOn);
  console.log('  ✓ Art-Net mode [2] CH11 enable, optique, power');
}

function pas_detat_invente() {
  assert.equal(parserQpw('zzz'), null);
  assert.equal(parserPowrStatut('9'), null);
  assert.equal(parserAvmt('00'), null);
  console.log('  ✓ parsers : pas d’état si réponse inconnue');
}

function isolation() {
  const root = process.cwd();
  const app = readFileSync(join(root, 'App.tsx'), 'utf8');
  assert.match(app, /getComponent=\{\(\) => require\('\.\/src\/video-remote\/VideoWorkspace'\)/);
  assert.doesNotMatch(app, /import .*VideoWorkspace/);
  const interdits = [
    'ConnectionContext',
    'catalogDb',
    "from '../../db/",
    'EosClient',
    '/eos/',
    '/yosc:req/get',
    '/yosc:req/set',
    'bindProcessToNetwork',
  ];
  for (const f of lister(join(root, 'src/video-remote'))) {
    if (f.endsWith('.spec.ts')) continue;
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
  assert.match(kt, /videoOpen/);
  assert.match(kt, /videoSocketRef/);
  assert.doesNotMatch(kt, /\.bindProcessToNetwork\s*\(/);
  const adapters = readdirSync(join(root, 'src/video-remote/adapters'));
  assert.equal(adapters.includes('pt-rz1230'), false);
  console.log('  ✓ isolation lazy, pas Eos, pas Yamaha, pas dossier RZ1230');
}

function ip_ok() {
  assert.equal(estIpv4('192.168.0.10'), true);
  assert.equal(estIpv4('999.1.1.1'), false);
}

function main() {
  console.log('video.spec.ts');
  ports_notice();
  modele_uniquement_rz120();
  lan_trames();
  pjlink_classe();
  artnet_mode2();
  pas_detat_invente();
  ip_ok();
  isolation();
}

void main();
