import * as Network from 'expo-network';
import { checkServerReachableQuick } from '../config/stageStockApi';
import { discoverStageStockOnLan, privateSubnetPrefixForIpv4 } from './lanDiscovery';
import {
  ensureTunnelHorsLigne,
  type EnsureWireGuardResult,
} from './ensureWireGuardIfNeeded';

export type { EnsureWireGuardResult };
export { cleEchecTunnel } from './tunnel4gConsigne';

/**
 * Ouvre le tunnel CATRACK si besoin, puis balaie le Wi‑Fi seulement si le serveur
 * ne répond toujours pas (la 4G n’a pas de LAN à découvrir).
 */
export async function rechercherServeurWifiOuTunnel(): Promise<{
  wg: EnsureWireGuardResult;
  pingOk: boolean;
  hit: { baseUrl: string; healthUrl: string; note: string } | null;
}> {
  const { result: wg } = await ensureTunnelHorsLigne();
  if (await checkServerReachableQuick()) {
    return { wg, pingOk: true, hit: null };
  }
  let preferredSubnetPrefixes: string[] = [];
  try {
    const ip = await Network.getIpAddressAsync();
    if (ip && ip !== '0.0.0.0') {
      const p = privateSubnetPrefixForIpv4(ip);
      if (p) preferredSubnetPrefixes = [p];
    }
  } catch {
    /* ignore */
  }
  const hit = await discoverStageStockOnLan({ preferredSubnetPrefixes });
  return { wg, pingOk: false, hit };
}
