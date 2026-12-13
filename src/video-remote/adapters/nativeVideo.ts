function bytesToBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]!);
  return btoa(s);
}

type NativeMod = {
  videoOpen?: (host: string, port: number, timeoutMs: number) => Promise<string>;
  videoWrite?: (data: string) => Promise<string>;
  videoClose?: () => void;
  bind?: () => Promise<void>;
  close?: () => void;
  sendBase64?: (host: string, port: number, data: string) => Promise<void>;
  holdDualNetworks?: () => void;
};

function charger(nom: string): NativeMod | null {
  try {
    const expo = require('expo') as { requireNativeModule?: (n: string) => NativeMod };
    if (typeof expo.requireNativeModule === 'function') return expo.requireNativeModule(nom);
  } catch {
    /* tests */
  }
  return null;
}

export function nativeVideoDisponible(): boolean {
  return typeof charger('CattrackRemoteNet')?.videoOpen === 'function';
}

export async function sessionTcp(
  host: string,
  port: number,
  payloadDepuisGreeting: (greeting: string) => Promise<string> | string,
  timeoutMs = 4000
): Promise<{ greeting: string; reply: string }> {
  const m = charger('CattrackRemoteNet');
  if (!m?.videoOpen || !m.videoWrite || !m.videoClose) throw new Error('TCP natif absent');
  m.holdDualNetworks?.();
  try {
    const greeting = await m.videoOpen(host, port, timeoutMs);
    const payload = await payloadDepuisGreeting(greeting);
    let reply = '';
    if (payload) {
      const bytes = new Uint8Array(payload.length);
      for (let i = 0; i < payload.length; i++) bytes[i] = payload.charCodeAt(i) & 0xff;
      reply = await m.videoWrite(bytesToBase64(bytes));
    }
    return { greeting, reply };
  } finally {
    m.videoClose();
  }
}

export async function envoyerUdp(host: string, port: number, bytes: Uint8Array): Promise<void> {
  const m = charger('CattrackAudioNet');
  if (!m?.bind || !m.sendBase64) throw new Error('UDP natif absent');
  m.holdDualNetworks?.();
  await m.bind();
  await m.sendBase64(host, port, bytesToBase64(bytes));
}

export function relacherVideo(): void {
  charger('CattrackRemoteNet')?.videoClose?.();
  charger('CattrackAudioNet')?.close?.();
}
