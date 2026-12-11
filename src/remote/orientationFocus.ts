/**
 * Orientation locale au Focus. Ne touche pas à app.json (portrait global Accueil Pro / stock).
 * No-op hors APK (tests Node, Expo Go). Restaurer au leave.
 */

type NativeOrient = { setOrientation?: (mode: string) => void };

function charger(): NativeOrient | null {
  try {
    const expo = require('expo') as { requireNativeModule?: (n: string) => NativeOrient };
    if (typeof expo.requireNativeModule === 'function') {
      return expo.requireNativeModule('CattrackRemoteNet');
    }
  } catch {
    /* tests / Expo Go */
  }
  try {
    const core = require('expo-modules-core') as { requireNativeModule?: (n: string) => NativeOrient };
    if (typeof core.requireNativeModule === 'function') {
      return core.requireNativeModule('CattrackRemoteNet');
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function poserOrientationFocus(): void {
  try {
    charger()?.setOrientation?.('landscape');
  } catch {
    /* compilation sans module */
  }
}

export function restaurerOrientationApp(): void {
  try {
    charger()?.setOrientation?.('portrait');
  } catch {
    /* ignore */
  }
}
