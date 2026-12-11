/**
 * Règles 5G + Wi‑Fi. Le process Android n’est jamais lié au Wi‑Fi lumière.
 */

export type DualEvt = 'wifi_perdu' | 'cell_perdu' | 'ping_perdu' | 'fermer';

export type DualEtat = {
  commandesActives: boolean;
  rejouerFile: boolean;
  remoteContinue: boolean;
  accueilProNotifie: boolean;
};

export function etatDualPret(): DualEtat {
  return {
    commandesActives: true,
    rejouerFile: false,
    remoteContinue: true,
    accueilProNotifie: false,
  };
}

export function reduireDual(etat: DualEtat, evt: DualEvt): DualEtat {
  if (evt === 'fermer' || evt === 'wifi_perdu' || evt === 'ping_perdu') {
    return {
      commandesActives: false,
      rejouerFile: false,
      remoteContinue: false,
      accueilProNotifie: false,
    };
  }
  if (evt === 'cell_perdu') {
    return {
      ...etat,
      accueilProNotifie: false,
      remoteContinue: etat.commandesActives,
    };
  }
  return etat;
}

export type NatifReseau = {
  wifiHeld: boolean;
  cellularHeld: boolean;
  vpn: boolean;
  boundSocketToWifi: boolean;
};

export function natifVide(): NatifReseau {
  return { wifiHeld: false, cellularHeld: false, vpn: false, boundSocketToWifi: false };
}

export function parseNatifReseau(raw: unknown): NatifReseau {
  if (!raw || typeof raw !== 'object') return natifVide();
  const o = raw as Record<string, unknown>;
  return {
    wifiHeld: o.wifiHeld === true,
    cellularHeld: o.cellularHeld === true,
    vpn: o.vpn === true,
    boundSocketToWifi: o.boundSocketToWifi === true,
  };
}
