export type AudioStackParamList = {
  AudioConnexion: undefined;
  AudioAccueil: undefined;
  AudioMix: undefined;
  AudioMonitor: undefined;
  AudioDca: undefined;
  AudioEq: { voie: number };
  AudioScenes: undefined;
};

export type SessionAudio = {
  mode: 'idle' | 'maquette' | 'dm7';
  host: string;
  port: number;
  label: string;
  openedAt: number | null;
};

export type OscPhaseAudio = 'idle' | 'connexion' | 'ouvert' | 'pret' | 'perdu' | 'erreur';

export type OscEtatAudio = {
  phase: OscPhaseAudio;
  erreur: string | null;
  paquetsRecus: number;
  dernierEnvoi: number | null;
};

export type VoieLocale = {
  n: number;
  nom: string;
  fader: number;
  on: boolean;
  pan: number;
  ha: number;
  cue: boolean;
};

export type MixLocal = {
  n: number;
  nom: string;
  fader: number;
  on: boolean;
};

export type DcaLocal = {
  n: number;
  nom: string;
  fader: number;
  on: boolean;
};

export type ConsoleMemorisee = { host: string; label: string };
