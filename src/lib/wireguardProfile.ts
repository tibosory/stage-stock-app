/** Profil client WireGuard embarqué dans le QR (wgk / wga / wgp / wge / wgi). */

export type WireGuardProfile = {
  privateKey: string;
  address: string;
  serverPublicKey: string;
  endpoint: string;
  allowedIps: string;
};

const WG_KEY_B64 = /^[A-Za-z0-9+/]{42,44}={0,2}$/;
const CIDR = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
const ENDPOINT = /^[A-Za-z0-9._:-]+:\d{1,5}$/;

function keyBytes(b64: string): number {
  try {
    return Buffer.from(b64, 'base64').length;
  } catch {
    return 0;
  }
}

export function isWireGuardKey(b64: string): boolean {
  const s = b64.trim();
  if (!WG_KEY_B64.test(s)) return false;
  return keyBytes(s) === 32;
}

export function isWireGuardProfile(raw: unknown): raw is WireGuardProfile {
  if (!raw || typeof raw !== 'object') return false;
  const o = raw as Record<string, unknown>;
  return (
    typeof o.privateKey === 'string' &&
    isWireGuardKey(o.privateKey) &&
    typeof o.address === 'string' &&
    CIDR.test(o.address.trim()) &&
    typeof o.serverPublicKey === 'string' &&
    isWireGuardKey(o.serverPublicKey) &&
    typeof o.endpoint === 'string' &&
    ENDPOINT.test(o.endpoint.trim()) &&
    typeof o.allowedIps === 'string' &&
    o.allowedIps.trim().length > 0
  );
}

export function parseWireGuardFromSearchParams(
  params: URLSearchParams
): WireGuardProfile | null {
  const profile: WireGuardProfile = {
    privateKey: params.get('wgk')?.trim() ?? '',
    address: params.get('wga')?.trim() ?? '',
    serverPublicKey: params.get('wgp')?.trim() ?? '',
    endpoint: params.get('wge')?.trim() ?? '',
    allowedIps: params.get('wgi')?.trim() ?? '',
  };
  if (!profile.privateKey && !profile.address && !profile.serverPublicKey) {
    return null;
  }
  return isWireGuardProfile(profile) ? profile : null;
}

export function buildWireGuardClientConfig(profile: WireGuardProfile): string {
  return [
    '[Interface]',
    `PrivateKey = ${profile.privateKey.trim()}`,
    `Address = ${profile.address.trim()}`,
    '',
    '[Peer]',
    `PublicKey = ${profile.serverPublicKey.trim()}`,
    `Endpoint = ${profile.endpoint.trim()}`,
    `AllowedIPs = ${profile.allowedIps.trim()}`,
    'PersistentKeepalive = 25',
    '',
  ].join('\n');
}
