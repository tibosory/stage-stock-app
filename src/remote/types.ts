/** Types métier Remote — isolés de l’inventaire et d’Accueil Pro. */

export type CapaciteConsole =
  | 'connexion'
  | 'patchLire'
  | 'projecteurs'
  | 'selection'
  | 'intensite'
  | 'couleur'
  | 'panTilt'
  | 'parametres'
  | 'groupes'
  | 'cues'
  | 'subs';

export type ParametreProjecteur =
  | 'intensite'
  | 'couleur'
  | 'pan'
  | 'tilt'
  | 'zoom'
  | 'focus'
  | 'iris'
  | 'shutter';

export type Projecteur = {
  id: string;
  canal: number;
  label: string;
  fabricant: string;
  type: string;
  univers: number;
  adresse: number;
  mode: string;
  /** Paramètres réellement présents sur ce projecteur (jamais inventés). */
  parametres: ParametreProjecteur[];
  intensite: number;
  pan?: number;
  tilt?: number;
  hue?: number;
  saturation?: number;
  zoom?: number;
  focusOptique?: number;
  iris?: number;
};

export type GroupeRemote = {
  id: string;
  numero: number;
  label: string;
  canaux: number[];
};

export type MemoireRemote = {
  id: string;
  liste: number;
  numero: number;
  label: string;
};

export type EtatLiaison =
  | 'ferme'
  | 'wifi_absent'
  | 'ip_saisie'
  | 'maquette'
  | 'osc_pret';

export type VoyantReseau = 'ok' | 'veille' | 'perdu' | 'inconnu';

export type SnapshotReseau = {
  internet: VoyantReseau;
  wifiLocal: VoyantReseau;
  typeTransport: 'wifi' | 'cellulaire' | 'ethernet' | 'aucun' | 'inconnu';
  ssid: string | null;
  ipTerminal: string | null;
  vpn: boolean;
  wifiSocketLie: boolean;
  cellulaireTenu: boolean;
};

export type SessionRemote = {
  mode: 'idle' | 'maquette' | 'eos';
  host: string;
  port: number;
  label: string;
  openedAt: number | null;
};

export type OscPhase = 'idle' | 'connexion' | 'ping' | 'patch' | 'pret' | 'erreur' | 'perdu';

export type OscEtat = {
  phase: OscPhase;
  erreur: string | null;
  patchFaits: number;
  patchTotal: number;
  versionEos: string | null;
  userOsc: number | null;
};

export type ConsoleAutorisee = {
  host: string;
  label: string;
};

export type RemoteStackParamList = {
  RemoteConnexion: undefined;
  RemoteVue: undefined;
  RemoteProjecteurs: undefined;
  RemoteFocus: { projecteurId?: string };
  RemoteGroupes: undefined;
  RemotePatch: undefined;
  RemoteMemoires: undefined;
  RemotePupitre: undefined;
};
