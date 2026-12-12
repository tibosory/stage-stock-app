/** États de connexion affichés (alignés sur ConnectionContext). */
export type ConnectionStatusAffiche = 'checking' | 'ok' | 'offline' | 'needs_pairing';

/**
 * Pendant un contrôle réseau, on ne repasse pas par « checking » si un état
 * est déjà affiché : le bandeau apparaissait / disparaissait et tout l’écran sautait.
 */
export function statusAtRefreshStart(current: ConnectionStatusAffiche): ConnectionStatusAffiche {
  return current === 'checking' ? 'checking' : current;
}
