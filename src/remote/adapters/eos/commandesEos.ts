import type { ParametreProjecteur, Projecteur } from '../../types';

export function adresseIntensite(canal: number): string {
  return `/eos/chan/${canal}/intens`;
}

export function adresseParametre(canal: number, nomOsc: string): string {
  return `/eos/chan/${canal}/param/${nomOsc}`;
}

export function adresseExtinction(canal: number): string {
  return `/eos/chan/${canal}/out`;
}

export function adresseSelection(): string {
  return '/eos/chan';
}

export function adresseCouleurHs(): string {
  return '/eos/color/hs';
}

export function adresseSubscribe(nomOsc: string): string {
  return `/eos/subscribe/param/${nomOsc}`;
}

export function adresseFiltreAdd(): string {
  return '/eos/filter/add';
}

export function adresseFiltreClear(): string {
  return '/eos/filter/clear';
}

export function adresseGroupe(numero: number): string {
  return `/eos/group/${numero}`;
}

export function adresseCueFire(liste: number, numero: number): string {
  return `/eos/cue/${liste}/${numero}/fire`;
}

/** Touches OSC ETC documentées (Eos Family OSC). */
export const TOUCHES_EOS = [
  'go_0',
  'stop',
  'full',
  'out',
  'home',
  'highlight',
  'rem_dim',
  'level',
  'last',
  'next',
  'enter',
  'clear_cmd',
  'plus',
  'minus',
  'thru',
  'at',
  'sneak',
  'cue',
  'group',
  'macro',
  'sub',
  'preset',
  'intensity_palette',
  'focus_palette',
  'color_palette',
  'beam_palette',
  'record',
  'update',
  'undo',
  'live',
  'blind',
  'time',
  'wait',
  'plus_percent',
  'minus_percent',
  'select_last',
  'go_to_cue',
  'park',
  'label',
  'copy_to',
  'delete',
  'part',
  'address',
  'flash',
  'chan_check',
  'offset',
  'effect',
  'mark',
  'capture',
  'query',
  'assert',
  'block',
  'softkey_1',
  'softkey_2',
  'softkey_3',
  'softkey_4',
  'softkey_5',
  'softkey_6',
  'softkey_7',
  'softkey_8',
  'more_softkeys',
  'shift',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
] as const;

export type ToucheEos = (typeof TOUCHES_EOS)[number];

export function estToucheEos(nom: string): nom is ToucheEos {
  return (TOUCHES_EOS as readonly string[]).includes(nom);
}

export function adresseTouche(nom: ToucheEos): string {
  return `/eos/key/${nom}`;
}

/** Ligne de commande renvoyée par la console (`/eos/out/cmd`). */
export function texteCommandeOsc(address: string, args: unknown[]): string | null {
  if (!address.toLowerCase().includes('/eos/out/cmd')) return null;
  const s = args.find(a => typeof a === 'string');
  return typeof s === 'string' ? s : null;
}

export function adresseRoue(): string {
  return '/eos/wheel';
}

/** Nom OSC ETC. `couleur` passe par /eos/color/hs, pas un param unique. */
export function nomOscParametre(p: ParametreProjecteur): string | null {
  if (p === 'intensite') return 'intens';
  if (p === 'couleur') return null;
  if (p === 'focus') return 'focus';
  return p;
}

export function clampNiveau(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

export function patchDepuisOutParam(address: string, args: unknown[]): Partial<Projecteur> | null {
  const low = address.toLowerCase();
  const m = low.match(/\/eos\/out\/param\/([^/]+)$/);
  if (!m) return null;
  const nom = m[1];
  const raw = args[0];
  const v = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(v)) return null;
  if (nom === 'intens') return { intensite: clampNiveau(v) };
  if (nom === 'pan') return { pan: clampNiveau(v) };
  if (nom === 'tilt') return { tilt: clampNiveau(v) };
  if (nom === 'zoom') return { zoom: clampNiveau(v) };
  if (nom === 'focus') return { focusOptique: clampNiveau(v) };
  if (nom === 'iris') return { iris: clampNiveau(v) };
  return null;
}
