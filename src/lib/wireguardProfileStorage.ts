import { readSecret, writeSecret } from './secureSecretStorage';
import { isWireGuardProfile, type WireGuardProfile } from './wireguardProfile';

const K_WG = 'stagestock_wg_profile';

export async function getStoredWireGuardProfile(): Promise<WireGuardProfile | null> {
  const raw = await readSecret(K_WG);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isWireGuardProfile(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function setStoredWireGuardProfile(
  profile: WireGuardProfile | null
): Promise<void> {
  if (!profile) {
    await writeSecret(K_WG, null);
    return;
  }
  if (!isWireGuardProfile(profile)) return;
  await writeSecret(K_WG, JSON.stringify(profile));
}
