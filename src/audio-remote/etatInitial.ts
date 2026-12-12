import { DCA_MAX, INCH_MAX, MIX_MAX } from './adapters/yamaha-dm7/adresses';
import { FADER_INF } from './adapters/yamaha-dm7/fader';
import type { DcaLocal, MixLocal, VoieLocale } from './types';

export function voiesInitiales(): VoieLocale[] {
  const out: VoieLocale[] = [];
  for (let n = 1; n <= INCH_MAX; n++) {
    out.push({ n, nom: `Voie ${n}`, fader: FADER_INF, on: true, pan: 0, ha: 0, cue: false });
  }
  return out;
}

export function mixInitiaux(): MixLocal[] {
  const out: MixLocal[] = [];
  for (let n = 1; n <= MIX_MAX; n++) {
    out.push({ n, nom: `Mix ${n}`, fader: FADER_INF, on: true });
  }
  return out;
}

export function dcaInitiaux(): DcaLocal[] {
  const out: DcaLocal[] = [];
  for (let n = 1; n <= DCA_MAX; n++) {
    out.push({ n, nom: `DCA ${n}`, fader: FADER_INF, on: true });
  }
  return out;
}
