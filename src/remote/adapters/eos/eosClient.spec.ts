import assert from 'node:assert/strict';
import { EosClient } from './eosClient';
import { createFakeEosTransport } from './eosFake';
import { dmxAbsoluVersUniversAdresse, projecteurDepuisPatchOsc } from './parsePatch';
import { messageErreurOsc } from './eosErreurs';

function dmx_split() {
  assert.deepEqual(dmxAbsoluVersUniversAdresse(1), { univers: 1, adresse: 1 });
  assert.deepEqual(dmxAbsoluVersUniversAdresse(512), { univers: 1, adresse: 512 });
  assert.deepEqual(dmxAbsoluVersUniversAdresse(513), { univers: 2, adresse: 1 });
  assert.deepEqual(dmxAbsoluVersUniversAdresse(526), { univers: 2, adresse: 14 });
  assert.deepEqual(dmxAbsoluVersUniversAdresse(0), { univers: 0, adresse: 0 });
  console.log('  ✓ univers / adresse DMX');
}

function parse_patch_message() {
  const p = projecteurDepuisPatchOsc('/eos/out/get/patch/12/1/list/0/21', [
    1,
    'uid',
    'WASH JARDIN',
    'ETC',
    'Relevis Wash',
    526,
    526,
    45,
  ]);
  assert.ok(p);
  assert.equal(p.canal, 12);
  assert.equal(p.label, 'WASH JARDIN');
  assert.equal(p.univers, 2);
  assert.equal(p.adresse, 14);
  assert.deepEqual(p.parametres, ['intensite']);
  assert.equal(p.parametres.includes('pan'), false);
  console.log('  ✓ parse patch sans inventer de params');
}

async function client_ping_version_patch() {
  const t = createFakeEosTransport();
  const client = new EosClient(t);
  const info = await client.ouvrir('192.168.10.10', 3037);
  assert.equal(info.versionEos, '3.3.0.273');
  assert.equal(info.userOsc, 7);
  const patch = await client.lirePatch();
  assert.equal(patch.length, 2);
  assert.equal(patch[0]!.canal, 1);
  assert.equal(patch[1]!.canal, 12);
  assert.equal(patch[1]!.univers, 2);
  assert.equal(patch[1]!.adresse, 14);
  const groupes = await client.lireGroupes();
  assert.equal(groupes.length, 1);
  assert.equal(groupes[0]!.label, 'FACE');
  assert.deepEqual(groupes[0]!.canaux, [1, 12]);
  const cues = await client.lireCues(1);
  assert.equal(cues.length, 1);
  assert.equal(cues[0]!.label, 'GO SHOW');
  const retours: { address: string; args: unknown[] }[] = [];
  client.setOnRetour(m => retours.push(m));
  await client.setIntensite(12, 80);
  assert.ok(t.sent.some(s => s.address === '/eos/chan/12/intens' && s.args[0] === 80));
  assert.equal(retours[0]?.address, '/eos/out/param/intens');
  assert.equal(retours[0]?.args[0], 80);
  await client.extinctionCanal(12);
  assert.ok(t.sent.some(s => s.address === '/eos/chan/12/out'));
  await client.declencherCue(1, 1);
  assert.ok(t.sent.some(s => s.address === '/eos/cue/1/1/fire'));
  await client.touche('go_0');
  assert.ok(t.sent.some(s => s.address === '/eos/key/go_0'));
  await client.roue(1);
  assert.ok(t.sent.some(s => s.address === '/eos/wheel' && s.args[0] === 1));
  await client.appliquerFiltres(['/eos/out/ping', '/eos/out/param']);
  assert.ok(t.sent.some(s => s.address === '/eos/filter/clear'));
  assert.ok(t.sent.some(s => s.address === '/eos/filter/add' && s.args[0] === '/eos/out/ping'));
  await client.souscrireParams(['pan'], 0);
  assert.ok(t.sent.some(s => s.address === '/eos/subscribe/param/pan' && s.args[0] === 0));
  const snap = client.compteur.snapshot();
  assert.ok(snap.envoyes > 0);
  assert.ok(snap.recus > 0);
  const nSent = t.sent.length;
  client.fermer();
  await assert.rejects(() => client.setIntensite(12, 10), /annul/);
  assert.equal(t.sent.length, nSent);
  assert.equal(client.compteur.snapshot().envoyes, 0);
  console.log('  ✓ client fake : ping, version, patch, groupes, cues, intensité, pas de replay');
}

async function client_refuse() {
  const client = new EosClient(createFakeEosTransport({ refuse: true }));
  await assert.rejects(() => client.ouvrir('192.168.10.10'), /ECONNREFUSED/);
  console.log('  ✓ TCP refusé');
}

async function client_timeout() {
  const client = new EosClient(createFakeEosTransport({ silence: true }));
  await assert.rejects(() => client.ouvrir('192.168.10.10'), /timeout ping/);
  console.log('  ✓ timeout ping');
}

function erreurs_metier() {
  assert.match(messageErreurOsc(new Error('ECONNREFUSED')), /Third Party OSC/);
  assert.match(messageErreurOsc(new Error('timeout ping OSC')), /Wi‑Fi/);
  console.log('  ✓ messages d’erreur métier');
}

async function main() {
  console.log('eosClient.spec.ts');
  dmx_split();
  parse_patch_message();
  erreurs_metier();
  await client_ping_version_patch();
  await client_refuse();
  await client_timeout();
}

void main();
