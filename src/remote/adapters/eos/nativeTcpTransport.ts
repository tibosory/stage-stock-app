import { parseNatifReseau, type NatifReseau } from '../../liaisonDual';
import { TransportIndisponibleError, type ByteTransport } from './transport';

function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s);
}

function base64ToBytes(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

type NativeMod = {
  connect: (host: string, port: number, timeoutMs: number) => Promise<void>;
  disconnect: () => void;
  sendBase64: (data: string) => Promise<void>;
  holdDualNetworks?: () => void;
  releaseDualNetworks?: () => void;
  describeNetworks?: () => unknown;
  addListener: (event: string, cb: (payload: { data?: string; message?: string }) => void) => { remove: () => void };
};

function chargerModule(): NativeMod | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const expo = require('expo') as { requireNativeModule?: (n: string) => NativeMod };
    if (typeof expo.requireNativeModule === 'function') {
      return expo.requireNativeModule('CattrackRemoteNet');
    }
  } catch {
    /* module absent (tests Node, Expo Go) */
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const core = require('expo-modules-core') as { requireNativeModule?: (n: string) => NativeMod };
    if (typeof core.requireNativeModule === 'function') {
      return core.requireNativeModule('CattrackRemoteNet');
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function nativeTcpDisponible(): boolean {
  return chargerModule() != null;
}

export function tenirDoubleReseau(): void {
  try {
    chargerModule()?.holdDualNetworks?.();
  } catch {
    /* tests / Expo Go */
  }
}

export function relacherDoubleReseau(): void {
  try {
    chargerModule()?.releaseDualNetworks?.();
  } catch {
    /* ignore */
  }
}

export function decrireReseauNatif(): NatifReseau | null {
  try {
    const raw = chargerModule()?.describeNetworks?.();
    if (raw == null) return null;
    return parseNatifReseau(raw);
  } catch {
    return null;
  }
}

export function ecouterWifiPerdu(cb: () => void): () => void {
  const mod = chargerModule();
  if (!mod) return () => undefined;
  const sub = mod.addListener('onWifiLost', () => cb());
  return () => {
    try {
      sub.remove();
    } catch {
      /* ignore */
    }
  };
}

export function createNativeTcpTransport(): ByteTransport {
  const mod = chargerModule();
  if (!mod) {
    throw new TransportIndisponibleError(
      'Le connecteur TCP n’est pas dans cette compilation. Il faut l’application CatTrack installée (pas Expo Go).'
    );
  }
  const dataCbs: Array<(b: Uint8Array) => void> = [];
  const closeCbs: Array<(r?: string) => void> = [];
  const subs = [
    mod.addListener('onData', payload => {
      if (payload?.data) {
        const bytes = base64ToBytes(payload.data);
        for (const cb of dataCbs) cb(bytes);
      }
    }),
    mod.addListener('onClosed', () => {
      for (const cb of closeCbs) cb('Liaison fermée');
    }),
    mod.addListener('onError', payload => {
      for (const cb of closeCbs) cb(payload?.message || 'Erreur TCP');
    }),
  ];

  return {
    connect: (host, port, timeoutMs) => mod.connect(host, port, timeoutMs),
    send: bytes => mod.sendBase64(bytesToBase64(bytes)),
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
      try {
        mod.disconnect();
      } catch {
        /* déjà fermé */
      }
      for (const s of subs) {
        try {
          s.remove();
        } catch {
          /* ignore */
        }
      }
    },
  };
}
