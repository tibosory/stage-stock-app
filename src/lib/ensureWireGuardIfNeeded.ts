import { Platform } from 'react-native';
import { checkServerReachableQuick, getResolvedApiBase } from '../config/stageStockApi';
import { invalidateQuickReachabilityCache } from './networkQuickReachability';
import { fetchWireGuardFromPairingBase } from './wireguardProfile';
import { getStoredWireGuardProfile, setStoredWireGuardProfile } from './wireguardProfileStorage';
import {
  ensureWireGuardQueued,
  type EnsureWireGuardDeps,
  type EnsureWireGuardResult,
  type WireGuardNative,
} from './ensureWireGuardCore';

export type { EnsureWireGuardDeps, EnsureWireGuardResult, WireGuardNative };

export type VpnConsentResult = 'ready' | 'refused' | 'unavailable';

let lastNativeLoadError = '';

export function loadWireGuardNative(): WireGuardNative | null {
  if (Platform.OS !== 'android') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../modules/cattrack-wireguard') as { default?: WireGuardNative } &
      WireGuardNative;
    const n = mod.default ?? mod;
    if (!n || typeof n.prepare !== 'function') {
      lastNativeLoadError = 'prepare absent';
      return null;
    }
    lastNativeLoadError = '';
    return n;
  } catch (e) {
    lastNativeLoadError = e instanceof Error ? e.message : String(e);
    return null;
  }
}

export function nativeWireGuardLoadError(): string {
  return lastNativeLoadError;
}

/** Demande Android VpnService.prepare, même sans profil tunnel. */
export async function prepareVpnConsent(): Promise<VpnConsentResult> {
  const native = loadWireGuardNative();
  if (!native) return 'unavailable';
  try {
    const r = await native.prepare();
    return r === 'refused' ? 'refused' : 'ready';
  } catch (e) {
    lastNativeLoadError = e instanceof Error ? e.message : String(e);
    return 'unavailable';
  }
}

function resolveDeps(overrides?: Partial<EnsureWireGuardDeps>): EnsureWireGuardDeps {
  return {
    loadProfile: overrides?.loadProfile ?? getStoredWireGuardProfile,
    ping: overrides?.ping ?? checkServerReachableQuick,
    native: overrides?.native !== undefined ? overrides.native : loadWireGuardNative(),
    invalidateCache: overrides?.invalidateCache ?? invalidateQuickReachabilityCache,
    waitMs: overrides?.waitMs ?? 2500,
  };
}

/** Ouvre le tunnel CATRACK dès qu’un profil existe (même en Wi‑Fi, pour l’autorisation VPN). */
export async function ensureWireGuardIfNeeded(
  overrides?: Partial<EnsureWireGuardDeps>
): Promise<EnsureWireGuardResult> {
  return ensureWireGuardQueued(resolveDeps(overrides));
}

/**
 * Hors LAN : demande le VPN Android puis monte le tunnel.
 * Renvoie un message métier si la synchro doit s’arrêter.
 */
/** Si aucun profil local : tente GET /pair/wg.json via l’URL déjà jumelée (Wi‑Fi). */
async function tryFetchAndStoreWireGuardProfile(): Promise<boolean> {
  if (await getStoredWireGuardProfile()) return true;
  const base = (await getResolvedApiBase())?.replace(/\/+$/, '') ?? '';
  if (!base) return false;
  const fetched = await fetchWireGuardFromPairingBase(base);
  if (!fetched) return false;
  await setStoredWireGuardProfile(fetched);
  return true;
}

export async function ensureTunnelHorsLigne(): Promise<{
  result: EnsureWireGuardResult;
  messageFr: string | null;
}> {
  await tryFetchAndStoreWireGuardProfile();
  const consent = await prepareVpnConsent();
  if (consent === 'unavailable') {
    return {
      result: 'missing',
      messageFr:
        'Le module VPN n’est pas dans cette app. Réinstallez CATRACK Pro 1.0.61 (Stock ou Bureau).',
    };
  }
  if (consent === 'refused') {
    return {
      result: 'refused',
      messageFr:
        'Android a refusé le VPN CATRACK. Autorisez-le, coupez Tailscale / WireGuard, et désactivez « VPN toujours activé ».',
    };
  }
  if (!(await getStoredWireGuardProfile())) {
    await tryFetchAndStoreWireGuardProfile();
  }
  const result = await ensureWireGuardIfNeeded();
  if (result === 'missing') {
    return {
      result,
      messageFr:
        'Pas de tunnel 4G sur ce téléphone. En Wi‑Fi : boutons Scanner le QR (page Stock), pas « Connexion automatique ». Coupez l’app WireGuard, puis scannez.',
    };
  }
  if (result === 'refused') {
    return {
      result,
      messageFr:
        'Android a refusé le VPN CATRACK. Autorisez-le et coupez Tailscale (une seule VPN).',
    };
  }
  if (result === 'error') {
    return {
      result,
      messageFr:
        'Le tunnel 4G ne joint pas le serveur. Vérifiez Freebox UDP 32181 → PC, puis rescanez le QR en Wi‑Fi.',
    };
  }
  return { result, messageFr: null };
}
