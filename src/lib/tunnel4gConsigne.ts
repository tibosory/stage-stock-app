import type { EnsureWireGuardResult } from './ensureWireGuardCore';

/** Clé i18n si le tunnel 4G n’a pas ouvert le serveur. */
export function cleEchecTunnel(result: EnsureWireGuardResult): string | null {
  if (result === 'missing') return 'network.tunnel.missing';
  if (result === 'refused') return 'network.tunnel.refused';
  if (result === 'error') return 'network.tunnel.error';
  return null;
}
