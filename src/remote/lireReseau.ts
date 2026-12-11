import type { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';
import type { SnapshotReseau, VoyantReseau } from './types';

function transportDe(type: NetInfoStateType | undefined): SnapshotReseau['typeTransport'] {
  if (type === 'wifi') return 'wifi';
  if (type === 'cellular') return 'cellulaire';
  if (type === 'ethernet') return 'ethernet';
  if (type === 'none') return 'aucun';
  return 'inconnu';
}

function voyantInternet(state: NetInfoState | null): VoyantReseau {
  if (!state) return 'inconnu';
  if (state.isInternetReachable === true) return 'ok';
  if (state.isInternetReachable === false) return 'veille';
  if (state.isConnected === false) return 'perdu';
  return 'inconnu';
}

function voyantWifi(state: NetInfoState | null): VoyantReseau {
  if (!state) return 'inconnu';
  if (state.type === 'wifi' && state.isConnected !== false) return 'ok';
  return 'veille';
}

function ssidDe(state: NetInfoState | null): string | null {
  if (!state || state.type !== 'wifi') return null;
  const details = state.details as { ssid?: string | null } | null;
  const ssid = details?.ssid?.trim();
  return ssid || null;
}

/** Lecture d’état uniquement — aucun ping console, aucun scan. */
export function snapshotDepuisNetInfo(
  state: NetInfoState | null,
  ipTerminal: string | null
): SnapshotReseau {
  return {
    internet: voyantInternet(state),
    wifiLocal: voyantWifi(state),
    typeTransport: transportDe(state?.type),
    ssid: ssidDe(state),
    ipTerminal,
  };
}
