import { decodeOsc, encodeOsc, adressesOscEgales, type OscValue } from '../../osc/oscCodec';
import { SlipDecoder, slipEncode } from '../../osc/slip';
import { extraireComptePatch, projecteurDepuisPatchOsc } from './parsePatch';
import type { ByteTransport } from './transport';
import type { Projecteur } from '../../types';

export type EosInfo = {
  host: string;
  port: number;
  versionEos: string | null;
  versionFixtures: string | null;
  userOsc: number | null;
};

type Attente = {
  match: (address: string, args: OscValue[]) => boolean;
  resolve: (v: { address: string; args: OscValue[] }) => void;
  reject: (e: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

const PING_MS = 4000;
const GET_MS = 5000;
const CONNECT_MS = 6000;

export class EosClient {
  private decoder = new SlipDecoder();
  private attentes: Attente[] = [];
  private unsubData: (() => void) | null = null;
  private unsubClose: (() => void) | null = null;
  private aborted = false;
  private info: EosInfo | null = null;

  constructor(private transport: ByteTransport) {}

  async ouvrir(host: string, port = 3037): Promise<EosInfo> {
    this.aborted = false;
    this.decoder.reset();
    this.unsubData = this.transport.onData(chunk => this.onBytes(chunk));
    this.unsubClose = this.transport.onClose(raison => {
      this.rejeterTout(new Error(raison || 'Liaison fermée'));
    });
    try {
      await this.transport.connect(host, port, CONNECT_MS);
      this.throwIfAborted();
      const token = `ct${Date.now()}`;
      await this.demande(
        '/eos/ping',
        [token],
        (addr, args) => adressesOscEgales(addr, '/eos/out/ping') && args.some(a => a === token),
        PING_MS,
        'timeout ping OSC'
      );
      let userOsc: number | null = null;
      try {
        const u = await this.demande(
          '/eos/user/auto',
          [],
          addr => adressesOscEgales(addr, '/eos/out/user'),
          2500,
          'timeout user'
        );
        const n = u.args[0];
        if (typeof n === 'number') userOsc = n;
      } catch {
        userOsc = null;
      }
      const ver = await this.demande(
        '/eos/get/version',
        [],
        addr => adressesOscEgales(addr, '/eos/out/get/version'),
        GET_MS,
        'timeout version OSC'
      );
      const versionEos = typeof ver.args[0] === 'string' ? ver.args[0] : null;
      const versionFixtures = typeof ver.args[1] === 'string' ? ver.args[1] : null;
      this.info = { host, port, versionEos, versionFixtures, userOsc };
      return this.info;
    } catch (e) {
      this.fermer();
      throw e;
    }
  }

  async lirePatch(onProgress?: (faits: number, total: number) => void): Promise<Projecteur[]> {
    this.throwIfAborted();
    const countMsg = await this.demande(
      '/eos/get/patch/count',
      [],
      addr => adressesOscEgales(addr, '/eos/out/get/patch/count'),
      GET_MS,
      'timeout lecture patch'
    );
    const total = extraireComptePatch(countMsg.args);
    const out: Projecteur[] = [];
    for (let i = 0; i < total; i++) {
      this.throwIfAborted();
      const msg = await this.demande(
        '/eos/get/patch/index',
        [i],
        addr => addr.toLowerCase().includes('/eos/out/get/patch/') && addr.toLowerCase().includes('/list/'),
        GET_MS,
        `timeout patch index ${i}`
      );
      const p = projecteurDepuisPatchOsc(msg.address, msg.args);
      if (p) out.push(p);
      onProgress?.(i + 1, total);
    }
    return out;
  }

  async ping(): Promise<void> {
    const token = `hb${Date.now()}`;
    await this.demande(
      '/eos/ping',
      [token],
      (addr, args) => adressesOscEgales(addr, '/eos/out/ping') && args.some(a => a === token),
      PING_MS,
      'timeout ping OSC'
    );
  }

  fermer(): void {
    this.aborted = true;
    this.rejeterTout(new Error('Connexion annulée.'));
    this.unsubData?.();
    this.unsubClose?.();
    this.unsubData = null;
    this.unsubClose = null;
    this.transport.disconnect();
    this.decoder.reset();
  }

  private async envoyer(address: string, args: OscValue[]): Promise<void> {
    this.throwIfAborted();
    const packet = encodeOsc(address, args);
    await this.transport.send(slipEncode(packet));
  }

  private async demande(
    address: string,
    args: OscValue[],
    match: (address: string, args: OscValue[]) => boolean,
    ms: number,
    timeoutMsg: string
  ): Promise<{ address: string; args: OscValue[] }> {
    const pending = this.attendre(match, ms, timeoutMsg);
    try {
      await this.envoyer(address, args);
      return await pending;
    } catch (e) {
      this.attentes = this.attentes.filter(a => {
        if (a.match === match) {
          clearTimeout(a.timer);
          return false;
        }
        return true;
      });
      throw e;
    }
  }

  private onBytes(chunk: Uint8Array): void {
    const packets = this.decoder.pousser(chunk);
    for (const raw of packets) {
      let decoded: { address: string; args: OscValue[] };
      try {
        decoded = decodeOsc(raw);
      } catch {
        continue;
      }
      const i = this.attentes.findIndex(a => a.match(decoded.address, decoded.args));
      if (i >= 0) {
        const a = this.attentes.splice(i, 1)[0]!;
        clearTimeout(a.timer);
        a.resolve(decoded);
      }
    }
  }

  private attendre(
    match: (address: string, args: OscValue[]) => boolean,
    ms: number,
    timeoutMsg: string
  ): Promise<{ address: string; args: OscValue[] }> {
    return new Promise((resolve, reject) => {
      const att: Attente = {
        match,
        resolve,
        reject,
        timer: setTimeout(() => {
          this.attentes = this.attentes.filter(x => x !== att);
          reject(new Error(timeoutMsg));
        }, ms),
      };
      this.attentes.push(att);
    });
  }

  private rejeterTout(e: Error): void {
    const list = this.attentes.splice(0);
    for (const a of list) {
      clearTimeout(a.timer);
      a.reject(e);
    }
  }

  private throwIfAborted(): void {
    if (this.aborted) throw new Error('Connexion annulée.');
  }
}
