import { buildWireGuardClientConfig, type WireGuardProfile } from './wireguardProfile';

export type EnsureWireGuardResult = 'up' | 'skipped' | 'missing' | 'refused' | 'error';

export type WireGuardNative = {
  prepare: () => Promise<string>;
  up: (configText: string) => Promise<void>;
  down: () => Promise<void>;
  isUp: () => boolean;
};

export type EnsureWireGuardDeps = {
  loadProfile: () => Promise<WireGuardProfile | null>;
  ping: () => Promise<boolean>;
  native: WireGuardNative | null;
  invalidateCache: () => void;
  waitMs: number;
};

let inflight: Promise<EnsureWireGuardResult> | null = null;

export async function runEnsureWireGuard(
  deps: EnsureWireGuardDeps
): Promise<EnsureWireGuardResult> {
  const profile = await deps.loadProfile();
  if (!profile) return 'missing';
  const native = deps.native;
  if (!native) return 'missing';
  /** Déjà monté et serveur joignable : ne pas redemander le VPN. */
  if (native.isUp() && (await deps.ping())) return 'skipped';
  try {
    const prepared = await native.prepare();
    if (prepared === 'refused') return 'refused';
    await native.up(buildWireGuardClientConfig(profile));
    deps.invalidateCache();
    if (deps.waitMs > 0) {
      await new Promise(r => setTimeout(r, deps.waitMs));
    }
    deps.invalidateCache();
    return (await deps.ping()) ? 'up' : 'error';
  } catch {
    return 'error';
  }
}

export async function ensureWireGuardQueued(
  deps: EnsureWireGuardDeps
): Promise<EnsureWireGuardResult> {
  if (inflight) return inflight;
  inflight = runEnsureWireGuard(deps).finally(() => {
    inflight = null;
  });
  return inflight;
}

export function resetEnsureWireGuardInflight(): void {
  inflight = null;
}
