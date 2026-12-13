import { Platform } from 'react-native';
import { checkServerReachableQuick, getResolvedApiBase } from '../config/stageStockApi';
import { invalidateQuickReachabilityCache } from './networkQuickReachability';
import { getStoredWireGuardProfile } from './wireguardProfileStorage';
import { synchroniserProfilTunnelDepuisServeur } from './syncWireGuardProfileFromServer';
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
async function tryFetchAndStoreWireGuardProfile(): Promise<boolean> {
  if (await getStoredWireGuardProfile()) return true;
  const base = (await getResolvedApiBase()) ?? '';
  if (!base) return false;
  return Boolean(await synchroniserProfilTunnelDepuisServeur(base));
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
        'Le tunnel 4G n’est pas dans cette version. Réinstallez CATRACK Pro (Stock ou Bureau).',
    };
  }
  if (consent === 'refused') {
    return {
      result: 'refused',
      messageFr:
        'Android a refusé le tunnel CATRACK. Autorisez-le, et coupez les autres VPN du téléphone (une seule à la fois).',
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
        'Pas de tunnel 4G sur ce téléphone. En Wi‑Fi, utilisez « Scanner le QR d’appairage » (page Stock), pas « Connexion automatique ».',
    };
  }
  if (result === 'refused') {
    return {
      result,
      messageFr:
        'Android a refusé le tunnel CATRACK. Autorisez-le et coupez les autres VPN (une seule à la fois).',
    };
  }
  if (result === 'error') {
    return {
      result,
      messageFr:
        'Le tunnel 4G n’atteint pas le serveur. Rescannez le QR en Wi‑Fi, puis réessayez hors salle.',
    };
  }
  return { result, messageFr: null };
}
