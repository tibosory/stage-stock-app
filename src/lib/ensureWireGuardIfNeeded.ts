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

function loadNative(): WireGuardNative | null {
  if (Platform.OS !== 'android') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../../modules/cattrack-wireguard') as { default?: WireGuardNative } &
      WireGuardNative;
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

function resolveDeps(overrides?: Partial<EnsureWireGuardDeps>): EnsureWireGuardDeps {
  return {
    loadProfile: overrides?.loadProfile ?? getStoredWireGuardProfile,
    ping: overrides?.ping ?? checkServerReachableQuick,
    native: overrides?.native !== undefined ? overrides.native : loadNative(),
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
