import assert from 'node:assert/strict';
import { decodeOsc, encodeOsc } from './oscCodec';
import { SLIP_END, SLIP_ESC, SlipDecoder, slipEncode } from './slip';

function roundtrip(address: string, args: Parameters<typeof encodeOsc>[1] = []) {
  const decoded = decodeOsc(encodeOsc(address, args));
  assert.equal(decoded.address, address);
  assert.deepEqual(decoded.args, args);
}

function codec_roundtrip() {
  roundtrip('/eos/ping');
  roundtrip('/eos/ping', ['abcde', 4]);
  roundtrip('/eos/get/version');
  roundtrip('/eos/get/patch/index', [0]);
  roundtrip('/eos/chan/1/intens', [75.5]);
  console.log('  ✓ OSC aller-retour');
}

function slip_escape_and_split() {
  const inner = Uint8Array.from([1, SLIP_END, 2, SLIP_ESC, 3]);
  const framed = slipEncode(inner);
  const dec = new SlipDecoder();
  const a = dec.pousser(framed.slice(0, 3));
  const b = dec.pousser(framed.slice(3));
  const packets = [...a, ...b];
  assert.equal(packets.length, 1);
  assert.deepEqual([...packets[0]!], [1, SLIP_END, 2, SLIP_ESC, 3]);
  console.log('  ✓ SLIP échappement et flux coupé');
}

console.log('osc.spec.ts');
codec_roundtrip();
slip_escape_and_split();
