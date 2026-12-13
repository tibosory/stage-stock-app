/**
 * Panasonic PT-RZ120 uniquement (manuel + liste de commandes officielle).
 * Pas le PT-RZ1230.
 */

export const MODELE_PT_RZ120 = 'PT-RZ120';
export const MODELES_REFUSES = ['PT-RZ1230', 'RZ1230'] as const;

/** COMMAND PORT — valeur initiale notice. */
export const PORT_LAN_PANASONIC = 1024;
/** PJLink Class 1 / 2. */
export const PORT_PJLINK = 4352;
/** Art-Net UDP. */
export const PORT_ARTNET = 6454;

/** Identifiant LAN notice (WEB CONTROL / Command Control). */
export const UTILISATEUR_LAN_DEFAUT = 'admin1';

export const SOURCES_LAN = [
  { code: 'RG1', label: 'Computer 1' },
  { code: 'RG2', label: 'Computer 2' },
  { code: 'DVI', label: 'DVI' },
  { code: 'HD1', label: 'HDMI 1' },
  { code: 'SD1', label: 'SDI 1' },
  { code: 'DL1', label: 'Digital Link' },
] as const;

export const PRESETS_IMAGE = [
  { code: 'DYN', label: 'Dynamique' },
  { code: 'NAT', label: 'Naturel' },
  { code: 'STD', label: 'Standard' },
  { code: 'CIN', label: 'Cinéma' },
] as const;

export const GEOMETRIE_LAN = [
  { code: '+00000', label: 'Arrêt' },
  { code: '+00001', label: 'Keystone' },
  { code: '+00002', label: 'Courbe' },
  { code: '+00003', label: 'PC-1' },
  { code: '+00004', label: 'PC-2' },
  { code: '+00005', label: 'PC-3' },
  { code: '+00010', label: 'Coins' },
] as const;

/** Art-Net CHANNEL SETTING [2] — notice p.193. */
export const ARTNET_CH_MODE2 = {
  lightOutput: 1,
  inputSelect: 2,
  lensPosition: 3,
  lensH: 4,
  lensV: 5,
  lensFocus: 6,
  lensZoom: 7,
  power: 8,
  geometry: 9,
  customMasking: 10,
  enable: 11,
} as const;

export const ARTNET_DMX = {
  enable: 200,
  disable: 0,
  powerOn: 220,
  powerStandby: 32,
  powerNoOp: 128,
  shutterOpen: 32,
  shutterClosed: 220,
  shutterNoOp: 128,
  lensStop: 128,
  lensHPlusFine: 176,
  lensHMinusFine: 80,
  lensHPlusFast: 240,
  lensHMinusFast: 16,
  lensHome: 48,
  geometryOff: 8,
  geometryKeystone: 24,
  geometryCurved: 40,
  geometryCorner: 104,
} as const;

export function modeleEstRz120(nom: string): boolean {
  const n = nom.replace(/[\s_]/g, '').toUpperCase();
  if (/RZ1230/.test(n)) return false;
  return /PT-?RZ120(?!\d)/.test(n);
}
