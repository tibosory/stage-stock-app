import { encodeOsc } from '../../osc/oscCodec';
import { adresseSet, P, formaterNumeroScene } from './adresses';
import type { UdpSession } from '../nativeUdp';

export type YamahaClient = {
  setInt: (paramId: string, x: number, value: number, y?: number) => Promise<void>;
  setString: (paramId: string, x: number, value: string, y?: number) => Promise<void>;
  rappelScene: (liste: 'scene_a' | 'scene_b', numero: number) => Promise<void>;
  event: (nom: 'RecallInc' | 'RecallDec') => Promise<void>;
};

export function creerClientYamaha(
  session: UdpSession,
  host: string,
  port: number,
  onEnvoi: () => void
): YamahaClient {
  async function envoyer(address: string, args: Array<number | string>): Promise<void> {
    onEnvoi();
    await session.envoyer(host, port, encodeOsc(address, args));
  }
  return {
    setInt(paramId, x, value, y) {
      return envoyer(adresseSet(paramId, x, y), [value]);
    },
    setString(paramId, x, value, y) {
      return envoyer(adresseSet(paramId, x, y), [value]);
    },
    rappelScene(liste, numero) {
      return envoyer('/yosc:req/ssrecallt_ex', [liste, formaterNumeroScene(numero)]);
    },
    event(nom) {
      return envoyer('/yosc:req/event', [nom]);
    },
  };
}

export { P };
