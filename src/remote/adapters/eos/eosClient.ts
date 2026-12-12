import { decodeOsc, encodeOsc, adressesOscEgales, type OscValue } from '../../osc/oscCodec';
import { SlipDecoder, slipEncode } from '../../osc/slip';
import { extraireComptePatch, projecteurDepuisPatchOsc } from './parsePatch';
import { fusionnerGroupeOsc, memoireDepuisCueOsc } from './parseGroupes';
import {
  adresseCouleurHs,
  adresseCueFire,
  adresseExtinction,
  adresseFiltreAdd,
  adresseFiltreClear,
  adresseGroupe,
  adresseIntensite,
  adresseParametre,
  adresseRoue,
  adresseSelection,
  adresseSubscribe,
  adresseTouche,
  clampNiveau,
  type ToucheEos,
} from './commandesEos';
import type { ByteTransport } from './transport';
import { creerCompteurOsc } from '../../compteurOsc';
import type { GroupeRemote, MemoireRemote, Projecteur } from '../../types';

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
  private onRetour: ((p: { address: string; args: OscValue[] }) => void) | null = null;
  private groupesBuf = new Map<number, GroupeRemote>();
  private cuesBuf: MemoireRemote[] = [];
  readonly compteur = creerCompteurOsc(1000);

  constructor(private transport: ByteTransport) {}

  setOnRetour(cb: ((p: { address: string; args: OscValue[] }) => void) | null): void {
    this.onRetour = cb;
  }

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

  async lireGroupes(): Promise<GroupeRemote[]> {
    this.throwIfAborted();
    this.groupesBuf.clear();
    let total = 0;
    try {
      const countMsg = await this.demande(
        '/eos/get/group/count',
        [],
        addr => addr.toLowerCase().includes('/eos/out/get/group/count'),
        GET_MS,
        'timeout groupes'
      );
      total = typeof countMsg.args[0] === 'number' ? countMsg.args[0] : 0;
    } catch {
      return [];
    }
    for (let i = 0; i < total; i++) {
      this.throwIfAborted();
      try {
        await this.demande(
          '/eos/get/group/index',
          [i],
          addr => addr.toLowerCase().includes('/eos/out/get/group/') && !addr.toLowerCase().includes('/count'),
          GET_MS,
          `timeout groupe ${i}`
        );
      } catch {
        /* groupe manquant : on continue */
      }
    }
    return [...this.groupesBuf.values()];
  }

  async lireCues(liste = 1): Promise<MemoireRemote[]> {
    this.throwIfAborted();
    this.cuesBuf = [];
    let total = 0;
    try {
      const countMsg = await this.demande(
        `/eos/get/cue/${liste}/noparts/count`,
        [],
        addr => addr.toLowerCase().includes('/count'),
        2500,
        'timeout cues'
      );
      total = typeof countMsg.args[0] === 'number' ? Math.min(countMsg.args[0], 40) : 0;
    } catch {
      return [];
    }
    for (let i = 0; i < total; i++) {
      this.throwIfAborted();
      try {
        await this.demande(
          `/eos/get/cue/${liste}/index`,
          [i],
          addr => addr.toLowerCase().includes('/eos/out/get/cue/'),
          GET_MS,
          `timeout cue ${i}`
        );
      } catch {
        /* ignore */
      }
    }
    return this.cuesBuf.slice();
  }

  async selectionnerCanal(canal: number): Promise<void> {
    await this.envoyer(adresseSelection(), [canal]);
  }

  async selectionnerGroupe(numero: number): Promise<void> {
    await this.envoyer(adresseGroupe(numero), []);
  }

  async setIntensite(canal: number, niveau: number): Promise<void> {
    await this.envoyer(adresseIntensite(canal), [clampNiveau(niveau)]);
  }

  async setParametre(canal: number, nomOsc: string, niveau: number): Promise<void> {
    await this.envoyer(adresseParametre(canal, nomOsc), [clampNiveau(niveau)]);
  }

  async setCouleurHs(hue: number, saturation: number): Promise<void> {
    await this.envoyer(adresseCouleurHs(), [hue, saturation]);
  }

  async extinctionCanal(canal: number): Promise<void> {
    await this.envoyer(adresseExtinction(canal), []);
  }

  async souscrireParams(noms: string[], actif = 1): Promise<void> {
    for (const n of noms) {
      await this.envoyer(adresseSubscribe(n), [actif]);
    }
  }

  /** Whitelist OSC. Doit toujours inclure /eos/out/ping. */
  async appliquerFiltres(adresses: readonly string[]): Promise<void> {
    await this.envoyer(adresseFiltreClear(), []);
    for (const a of adresses) {
      await this.envoyer(adresseFiltreAdd(), [a]);
    }
  }

  async declencherCue(liste: number, numero: number): Promise<void> {
    await this.envoyer(adresseCueFire(liste, numero), []);
  }

  async touche(nom: ToucheEos): Promise<void> {
    await this.envoyer(adresseTouche(nom), []);
  }

  async roue(delta: number): Promise<void> {
    await this.envoyer(adresseRoue(), [delta]);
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
    this.compteur.reset();
  }

  private async envoyer(address: string, args: OscValue[]): Promise<void> {
    this.throwIfAborted();
    const packet = encodeOsc(address, args);
    this.compteur.noteEnvoi();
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
      this.compteur.noteRetour();
      this.absorberGet(decoded);
      const i = this.attentes.findIndex(a => a.match(decoded.address, decoded.args));
      if (i >= 0) {
        const a = this.attentes.splice(i, 1)[0]!;
        clearTimeout(a.timer);
        a.resolve(decoded);
      } else {
        this.onRetour?.(decoded);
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

  private absorberGet(decoded: { address: string; args: OscValue[] }): void {
    const low = decoded.address.toLowerCase();
    if (low.includes('/eos/out/get/group/') && !low.includes('/count')) {
      const g = fusionnerGroupeOsc(decoded.address, decoded.args);
      if (!g) return;
      const merged = fusionnerGroupeOsc(decoded.address, decoded.args, this.groupesBuf.get(g.numero)) ?? g;
      this.groupesBuf.set(merged.numero, merged);
      return;
    }
    if (low.includes('/eos/out/get/cue/') && !low.includes('/count') && !low.includes('/cuelist')) {
      const m = memoireDepuisCueOsc(decoded.address, decoded.args);
      if (m && !this.cuesBuf.some(x => x.id === m.id)) this.cuesBuf.push(m);
    }
  }

  private throwIfAborted(): void {
    if (this.aborted) throw new Error('Connexion annulée.');
  }
}
