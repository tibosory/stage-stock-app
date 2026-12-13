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

/**
 * Le scanneur Android décode souvent `%2B` puis `URLSearchParams` traite `+` comme espace.
 * Les clés WireGuard (base64) contiennent presque toujours `+` ou `/`.
 */
export function normalizeWireGuardKey(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  let s = t.replace(/ /g, '+');
  if (/[-_]/.test(s)) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
  }
  const rem = s.length % 4;
  if (rem) s += '='.repeat(4 - rem);
  return s;
}

/** Longueur décodée sans `Buffer` (absent ou incomplet sous Hermes). */
function keyBytes(b64: string): number {
  const s = b64.replace(/\s/g, '');
  const pad = (s.match(/=+$/) ?? [''])[0].length;
  return Math.floor(((s.length - pad) * 3) / 4);
}

export function isWireGuardKey(b64: string): boolean {
  const s = normalizeWireGuardKey(b64);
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

export function wireGuardFromPairingJson(raw: unknown): WireGuardProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const profile: WireGuardProfile = {
    privateKey: normalizeWireGuardKey(String(o.wgk ?? o.privateKey ?? '')),
    address: String(o.wga ?? o.address ?? '').trim(),
    serverPublicKey: normalizeWireGuardKey(String(o.wgp ?? o.serverPublicKey ?? '')),
    endpoint: String(o.wge ?? o.endpoint ?? '').trim(),
    allowedIps: String(o.wgi ?? o.allowedIps ?? '').trim(),
  };
  return isWireGuardProfile(profile) ? profile : null;
}

export async function fetchWireGuardFromPairingBase(
  baseUrl: string
): Promise<WireGuardProfile | null> {
  const root = baseUrl.replace(/\/+$/, '');
  for (let i = 0; i < 3; i += 1) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    try {
      const r = await fetch(`${root}/pair/wg.json`, { signal: ctrl.signal });
      if (r.ok) {
        const parsed = wireGuardFromPairingJson(await r.json());
        if (parsed) return parsed;
      }
    } catch {
      /* nouvel essai */
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

export function parseWireGuardFromSearchParams(
  params: URLSearchParams
): WireGuardProfile | null {
  const profile: WireGuardProfile = {
    privateKey: normalizeWireGuardKey(params.get('wgk') ?? ''),
    address: (params.get('wga') ?? '').trim().replace(/ /g, '+'),
    serverPublicKey: normalizeWireGuardKey(params.get('wgp') ?? ''),
    endpoint: (params.get('wge') ?? '').trim(),
    allowedIps: (params.get('wgi') ?? '').trim().replace(/ /g, '+'),
  };
  if (!profile.privateKey && !profile.address && !profile.serverPublicKey) {
    return null;
  }
  return isWireGuardProfile(profile) ? profile : null;
}

/** Lit wgk/wga/… sur la query brute : `+` reste un plus, pas un espace. */
export function parseWireGuardFromRawQuery(raw: string): WireGuardProfile | null {
  const q = raw.indexOf('?');
  if (q < 0) return null;
  const params = new URLSearchParams();
  for (const part of raw.slice(q + 1).split('&')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    let name = part.slice(0, eq);
    let val = part.slice(eq + 1);
    try {
      name = decodeURIComponent(name);
      val = decodeURIComponent(val.replace(/\+/g, '%2B'));
    } catch {
      /* conserver brut */
    }
    params.set(name, val);
  }
  return parseWireGuardFromSearchParams(params);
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
