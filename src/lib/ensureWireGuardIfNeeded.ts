import { Platform } from 'react-native';
import { checkServerReachableQuick } from '../config/stageStockApi';
import { invalidateQuickReachabilityCache } from './networkQuickReachability';
import { getStoredWireGuardProfile } from './wireguardProfileStorage';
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
