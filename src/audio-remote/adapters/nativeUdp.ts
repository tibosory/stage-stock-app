import { parseNatifReseau, type NatifReseau } from '../lib/reseau';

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
  bind: () => Promise<void>;
  close: () => void;
  sendBase64: (host: string, port: number, data: string) => Promise<void>;
  holdDualNetworks?: () => void;
  releaseDualNetworks?: () => void;
  describeNetworks?: () => unknown;
  setOrientation?: (mode: string) => void;
  addListener: (
    event: string,
    cb: (payload: { data?: string; message?: string; host?: string; port?: number }) => void
  ) => { remove: () => void };
};

function chargerModule(): NativeMod | null {
  try {
    const expo = require('expo') as { requireNativeModule?: (n: string) => NativeMod };
    if (typeof expo.requireNativeModule === 'function') {
      return expo.requireNativeModule('CattrackAudioNet');
    }
  } catch {
    /* tests Node, Expo Go */
  }
  try {
    const core = require('expo-modules-core') as { requireNativeModule?: (n: string) => NativeMod };
    if (typeof core.requireNativeModule === 'function') {
      return core.requireNativeModule('CattrackAudioNet');
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function nativeUdpDisponible(): boolean {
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

export function poserOrientationMix(mode: 'landscape' | 'portrait' | 'sensor'): void {
  try {
    chargerModule()?.setOrientation?.(mode);
  } catch {
    /* compilation sans module */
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

export type UdpSession = {
  envoyer: (host: string, port: number, bytes: Uint8Array) => Promise<void>;
  fermer: () => void;
};

export function ouvrirUdp(opts: {
  onPacket: (bytes: Uint8Array) => void;
  onClosed: () => void;
}): Promise<UdpSession> {
  const mod = chargerModule();
  if (!mod) {
    return Promise.reject(
      new Error(
        'Le connecteur UDP n’est pas dans cette compilation. Rebuild de l’APK CatTrack requis (pas Expo Go).'
      )
    );
  }
  const subs = [
    mod.addListener('onPacket', payload => {
      if (payload?.data) opts.onPacket(base64ToBytes(payload.data));
    }),
    mod.addListener('onClosed', () => opts.onClosed()),
    mod.addListener('onError', payload => {
      opts.onClosed();
      void payload;
    }),
  ];
  return mod.bind().then(() => ({
    envoyer(host, port, bytes) {
      return mod.sendBase64(host, port, bytesToBase64(bytes));
    },
    fermer() {
      try {
        mod.close();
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
  }));
}
