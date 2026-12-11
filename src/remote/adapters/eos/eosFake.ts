import { decodeOsc, encodeOsc, type OscValue } from '../../osc/oscCodec';
import { SlipDecoder, slipEncode } from '../../osc/slip';
import type { ByteTransport } from './transport';

function patchArgs(
  index: number,
  label: string,
  fabricant: string,
  type: string,
  addr: number,
  intens: number,
  niveau: number
): OscValue[] {
  return [
    index,
    '00000000-0000-0000-0000-000000000001',
    label,
    fabricant,
    type,
    addr,
    intens,
    niveau,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    1,
    addr,
  ];
}

/** Console fictive OSC/SLIP pour tests — pas une Eos réelle. */
export function repondreFakeEos(address: string, args: OscValue[]): { address: string; args: OscValue[] }[] {
  const a = address.toLowerCase();
  if (a === '/eos/ping') return [{ address: '/eos/out/ping', args }];
  if (a === '/eos/user/auto') return [{ address: '/eos/out/user', args: [7] }];
  if (a === '/eos/get/version') {
    return [{ address: '/eos/out/get/version', args: ['3.3.0.273', '3.3.0.102', 0] }];
  }
  if (a === '/eos/get/patch/count') return [{ address: '/eos/out/get/patch/count', args: [2] }];
  if (a === '/eos/get/patch/index') {
    const i = typeof args[0] === 'number' ? args[0] : 0;
    if (i === 0) {
      return [
        {
          address: '/eos/out/get/patch/1/1/list/0/21',
          args: patchArgs(0, 'FACE PC 1', 'ADB', 'PC 1kW', 1, 1, 0),
        },
      ];
    }
    return [
      {
        address: '/eos/out/get/patch/12/1/list/0/21',
        args: patchArgs(1, 'WASH JARDIN', 'ETC', 'Relevis Wash', 526, 526, 45),
      },
    ];
  }
  return [];
}

export function createFakeEosTransport(opts?: { refuse?: boolean; silence?: boolean }): ByteTransport {
  const dataCbs: Array<(b: Uint8Array) => void> = [];
  const closeCbs: Array<(r?: string) => void> = [];
  const decoder = new SlipDecoder();
  let connected = false;

  return {
    async connect(_host, _port, _timeoutMs) {
      if (opts?.refuse) throw new Error('ECONNREFUSED');
      connected = true;
    },
    async send(bytes) {
      if (!connected) throw new Error('Non connecté');
      if (opts?.silence) return;
      const packets = decoder.pousser(bytes);
      for (const p of packets) {
        const msg = decodeOsc(p);
        const replies = repondreFakeEos(msg.address, msg.args);
        for (const r of replies) {
          const framed = slipEncode(encodeOsc(r.address, r.args));
          for (const cb of dataCbs) cb(framed);
        }
      }
    },
    onData(cb) {
      dataCbs.push(cb);
      return () => {
        const i = dataCbs.indexOf(cb);
        if (i >= 0) dataCbs.splice(i, 1);
      };
    },
    onClose(cb) {
      closeCbs.push(cb);
      return () => {
        const i = closeCbs.indexOf(cb);
        if (i >= 0) closeCbs.splice(i, 1);
      };
    },
    disconnect() {
      connected = false;
      decoder.reset();
    },
  };
}
