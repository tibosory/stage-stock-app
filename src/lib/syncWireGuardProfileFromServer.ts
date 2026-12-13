import { pairingPingHealthBase } from './apiBaseResolution';
import {
  fetchWireGuardFromPairingBase,
  isWireGuardProfile,
  type WireGuardProfile,
} from './wireguardProfile';
import { getStoredWireGuardProfile, setStoredWireGuardProfile } from './wireguardProfileStorage';

/**
 * Lit `/pair/wg.json` sur le serveur déjà jumelé (Wi‑Fi).
 * Écrase le profil local pour coller au « Nouveau téléphone » du PC.
 */
export async function synchroniserProfilTunnelDepuisServeur(
  baseUrl: string
): Promise<WireGuardProfile | null> {
  const root = (baseUrl || '').replace(/\/+$/, '');
  if (!root) return null;

  let effective = root;
  const ping = await pairingPingHealthBase(root, { attempts: 3, timeoutMs: 8_000 });
  if (ping.ok && ping.testedBase) {
    effective = ping.testedBase;
  }

  for (let i = 0; i < 3; i += 1) {
    const fetched = await fetchWireGuardFromPairingBase(effective);
    if (fetched && isWireGuardProfile(fetched)) {
      await setStoredWireGuardProfile(fetched);
      return fetched;
    }
    await new Promise(r => setTimeout(r, 400));
  }

  const local = await getStoredWireGuardProfile();
  return local && isWireGuardProfile(local) ? local : null;
}