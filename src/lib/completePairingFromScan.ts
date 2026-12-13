import {
  probeStageStockSyncApi,
  getResolvedApiBase,
  invalidateQuickReachabilityCache,
} from '../config/stageStockApi';
import {
  pairingPingHealthBase,
  resolveStageStockBaseFromHealthProbe,
} from './apiBaseResolution';
import { setApiBaseOverride } from './apiEndpointStorage';
import {
  tryApplyPairingFromScan,
  getPairingHostIssue,
  pairingScanHadApiKey,
} from './pairingDeepLink';
import { setServerPairingVerified } from './workspaceOnboardingStorage';
import { toUserFriendlyNetworkMessage } from './userFriendlyNetworkError';
import { hasLocalSyncApiKey } from './serverAuthHeaders';
import {
  ensureWireGuardIfNeeded,
  nativeWireGuardLoadError,
  prepareVpnConsent,
  type EnsureWireGuardResult,
} from './ensureWireGuardIfNeeded';
import { getStoredWireGuardProfile } from './wireguardProfileStorage';
import { synchroniserProfilTunnelDepuisServeur } from './syncWireGuardProfileFromServer';
import { tForLanguage, type AppLanguage } from '../i18n/strings';

export type PairingScanResult =
  | { kind: 'not_pairing' }
  | { kind: 'success'; baseUrl: string; tunnel: EnsureWireGuardResult }
  | { kind: 'error'; title: string; message: string };

export function pairingSuccessDetail(
  language: AppLanguage,
  tunnel: EnsureWireGuardResult,
  baseUrl: string
): string {
  const url = baseUrl ? `\n\n${baseUrl}` : '';
  if (tunnel === 'up' || tunnel === 'skipped') {
    return language === 'en'
      ? `Server connected. CATRACK 4G tunnel is on (key icon in the status bar).${url}`
      : `Serveur connecté. Tunnel 4G CATRACK actif (icône clé en haut de l’écran).${url}`;
  }
  return language === 'en'
    ? `Server connected. If Android did not ask for VPN: Settings → Network → VPN → revoke CATRACK, turn Tailscale off, scan again.${url}`
    : `Serveur connecté. Si Android n’a pas demandé le VPN : Paramètres → Réseau → VPN → révoquer CATRACK, coupez Tailscale, rescannez.${url}`;
}

function loopbackMessage(language: AppLanguage): string {
  return language === 'en'
    ? 'The QR code uses 127.0.0.1 (PC only). On the PC, open StageStock Local again — the address under the QR must start with 192.168… or 10…, not 127.0.0.1. Same Wi‑Fi on phone and PC.'
    : 'Le QR utilise 127.0.0.1 (adresse PC seulement). Sur le PC, relancez « StageStock Local » : l’adresse sous le QR doit commencer par 192.168… ou 10…, pas 127.0.0.1. Même Wi‑Fi sur le téléphone et le PC.';
}

/** Laisse le temps de démonter caméra / Modal avant VpnService.prepare(). */
export async function completePairingFromScanAfterCamera(
  raw: string,
  language: AppLanguage
): Promise<PairingScanResult> {
  await new Promise(r => setTimeout(r, 800));
  return completePairingFromScan(raw, language);
}

export async function completePairingFromScan(
  raw: string,
  language: AppLanguage
): Promise<PairingScanResult> {
  const paired = await tryApplyPairingFromScan(raw);
  if (!paired) {
    return { kind: 'not_pairing' };
  }

  invalidateQuickReachabilityCache();

  let baseUrl = await getResolvedApiBase();
  if (!(await hasLocalSyncApiKey())) {
    const hadKeyInQr = pairingScanHadApiKey(raw);
    return {
      kind: 'error',
      title: language === 'en' ? 'API key required' : 'Clé API requise',
      message:
        language === 'en'
          ? hadKeyInQr
            ? 'Server found but refused the API key from the QR. Restart StageStock Local on the PC, reload /pair, then scan again. If the server was reinstalled, the old QR is invalid.'
            : 'The scanned code has no API key (often the address line under the QR, not the QR itself). In the app: Network → Scan pairing QR, or Scanner tab — aim at the QR on the PC /pair page (message: key included in QR).'
          : hadKeyInQr
            ? 'Serveur trouvé, mais la clé du QR est refusée. Relancez « StageStock Local », rechargez /pair, rescannez. Si le serveur a été réinstallé, l’ancien QR ne fonctionne plus.'
            : 'Le code scanné ne contient pas la clé API (souvent l’adresse affichée sous le QR, pas le QR lui‑même). Dans l’app : Réseau → Scanner le QR d’appairage, ou onglet Scanner — visez le QR de la page /pair du PC (texte « clé incluse dans le QR »).',
    };
  }

  const hostIssue = getPairingHostIssue(baseUrl);
  if (hostIssue === 'loopback') {
    return {
      kind: 'error',
      title: language === 'en' ? 'Wrong QR address' : 'Mauvaise adresse dans le QR',
      message: loopbackMessage(language),
    };
  }
  if (hostIssue === 'docker') {
    return {
      kind: 'error',
      title: language === 'en' ? 'Wrong QR address' : 'Mauvaise adresse dans le QR',
      message:
        language === 'en'
          ? 'This QR uses a Docker address the phone cannot reach. In Régie-Tech: Stock → New phone, then scan that QR (address must start with 192.168… or 10…). Turn Tailscale off.'
          : 'Ce QR utilise une adresse Docker que le téléphone ne peut pas joindre. Dans Régie-Tech : Stock → Nouveau téléphone, puis scannez ce QR (l’adresse doit commencer par 192.168… ou 10…). Coupez Tailscale.',
    };
  }

  // Wi‑Fi : récupérer les clés serveur avant le VPN (le QR peut ne pas contenir wgk).
  await synchroniserProfilTunnelDepuisServeur(baseUrl);

  const consent = await prepareVpnConsent();
  if (consent === 'unavailable') {
    const detail = nativeWireGuardLoadError();
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message:
        language === 'en'
          ? `VPN module missing. Reinstall CATRACK Pro 1.0.60.${detail ? ` (${detail})` : ''}`
          : `Le module VPN n’est pas dans cette app. Réinstallez CATRACK Pro 1.0.60.${detail ? ` (${detail})` : ''}`,
    };
  }
  if (consent === 'refused') {
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message: tForLanguage(language, 'network.tunnel.refused'),
    };
  }

  let wg: EnsureWireGuardResult = (await getStoredWireGuardProfile())
    ? await ensureWireGuardIfNeeded()
    : 'missing';
  if (wg === 'refused') {
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message: tForLanguage(language, 'network.tunnel.refused'),
    };
  }

  const tunnelPret = wg === 'up' || wg === 'skipped';
  const pairingPingOpts = {
    attempts: tunnelPret ? 4 : 2,
    timeoutMs: tunnelPret ? 5_000 : 3_000,
  };
  let ping = await pairingPingHealthBase(baseUrl, pairingPingOpts);
  if (!ping.ok && !tunnelPret) {
    const probed = await resolveStageStockBaseFromHealthProbe(baseUrl, {
      maxExtraPorts: 8,
      timeoutMs: 2_500,
    });
    if (probed) {
      if (probed !== baseUrl) {
        await setApiBaseOverride(probed);
        invalidateQuickReachabilityCache();
        baseUrl = probed;
      }
      ping = await pairingPingHealthBase(baseUrl, pairingPingOpts);
    }
  }
  if (!ping.ok && tunnelPret) {
    await new Promise(r => setTimeout(r, 1500));
    invalidateQuickReachabilityCache();
    ping = await pairingPingHealthBase(baseUrl, { attempts: 3, timeoutMs: 5_000 });
  }
  if (!ping.ok) {
    if (wg === 'missing') {
      return {
        kind: 'error',
        title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
        message:
          language === 'en'
            ? 'No 4G tunnel keys on this phone. Turn Wi‑Fi on (same network as the PC), open Régie-Tech → Stock → New phone, reload (F5), scan that QR. Turn the WireGuard/Tailscale apps off first.'
            : 'Pas de clés tunnel 4G sur ce téléphone. Activez le Wi‑Fi (même réseau que le PC), ouvrez Régie-Tech → Stock → Nouveau téléphone, rechargez (F5), scannez ce QR. Coupez d’abord les apps WireGuard et Tailscale.',
      };
    }
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message: tForLanguage(language, 'network.tunnel.error'),
    };
  }

  const wgBase = ping.testedBase || baseUrl;
  await synchroniserProfilTunnelDepuisServeur(wgBase);
  if (wg === 'missing' || wg === 'error') {
    wg = await ensureWireGuardIfNeeded();
    if (wg === 'missing' || wg === 'error') {
      await synchroniserProfilTunnelDepuisServeur(wgBase);
      wg = await ensureWireGuardIfNeeded();
    }
  }
  if (wg === 'refused') {
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message: tForLanguage(language, 'network.tunnel.refused'),
    };
  }

  invalidateQuickReachabilityCache();
  const sync = await probeStageStockSyncApi();
  if (!sync.ok) {
    const friendly = toUserFriendlyNetworkMessage(sync.message, language);
    const isAuth =
      sync.message.includes('401') ||
      friendly.toLowerCase().includes('session') ||
      friendly.toLowerCase().includes('clé') ||
      friendly.toLowerCase().includes('key');
    return {
      kind: 'error',
      title: isAuth
        ? language === 'en'
          ? 'API key required'
          : 'Clé API requise'
        : language === 'en'
          ? 'Sync not ready'
          : 'Synchronisation indisponible',
      message: isAuth
        ? language === 'en'
          ? 'Server found but sync refused access. Rescan the QR from the PC /pair page (API key must be included). Restart StageStock Local on the PC if needed.'
          : 'Serveur trouvé, mais la synchronisation refuse l’accès. Rescannez le QR de la page /pair du PC (clé API incluse). Relancez « StageStock Local » sur le PC si besoin.'
        : friendly,
    };
  }

  if (!(await getStoredWireGuardProfile())) {
    const testUrl = `${(wgBase || baseUrl).replace(/\/+$/, '')}/pair/wg.json`;
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message:
        language === 'en'
          ? `No tunnel profile on the phone. On Wi‑Fi, open in the phone browser: ${testUrl} (must show wgk / wga). Then scan the Stock QR again. Turn the WireGuard app off.`
          : `Pas de profil tunnel sur ce téléphone. En Wi‑Fi, ouvrez dans le navigateur du téléphone : ${testUrl} (doit afficher wgk / wga). Puis rescannez le QR Stock. Coupez l’app WireGuard.`,
    };
  }
  if (wg !== 'up' && wg !== 'skipped') {
    wg = await ensureWireGuardIfNeeded();
  }
  if (wg === 'refused') {
    return {
      kind: 'error',
      title: language === 'en' ? '4G tunnel' : 'Tunnel 4G',
      message: tForLanguage(language, 'network.tunnel.refused'),
    };
  }

  await setServerPairingVerified();
  const finalBase = await getResolvedApiBase();
  return { kind: 'success', baseUrl: finalBase, tunnel: wg };
}
