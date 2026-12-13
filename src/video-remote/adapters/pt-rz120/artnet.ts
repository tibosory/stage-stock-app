import { ARTNET_CH_MODE2, ARTNET_DMX, PORT_ARTNET } from './constantes';

const ID = [0x41, 0x72, 0x74, 0x2d, 0x4e, 0x65, 0x74, 0x00];

export type TrameArtDmx = {
  universe: number;
  start: number;
  canaux: Partial<Record<keyof typeof ARTNET_CH_MODE2, number>>;
};

/** ArtDmx (opcode 0x5000) — canaux mode [2] notice. */
export function encoderArtDmx(t: TrameArtDmx): Uint8Array {
  const start = Math.max(1, Math.min(512, Math.round(t.start)));
  const dmx = new Uint8Array(512);
  const poser = (ch: number, v: number) => {
    const i = start - 1 + (ch - 1);
    if (i >= 0 && i < 512) dmx[i] = v & 0xff;
  };
  poser(ARTNET_CH_MODE2.enable, ARTNET_DMX.enable);
  for (const [k, ch] of Object.entries(ARTNET_CH_MODE2)) {
    const v = t.canaux[k as keyof typeof ARTNET_CH_MODE2];
    if (v == null) continue;
    poser(ch, v);
  }
  const uni = Math.max(0, Math.min(32767, t.universe));
  const out = new Uint8Array(18 + 512);
  out.set(ID, 0);
  out[8] = 0x00;
  out[9] = 0x50;
  out[10] = 0;
  out[11] = 14;
  out[12] = 0;
  out[13] = 0;
  out[14] = uni & 0xff;
  out[15] = (uni >> 8) & 0xff;
  out[16] = 0x02;
  out[17] = 0x00;
  out.set(dmx, 18);
  return out;
}

export { PORT_ARTNET };

export function dmxLens(sens: 'stop' | '+' | '-', vitesse: 'fin' | 'lent' | 'rapide'): number {
  if (sens === 'stop') return ARTNET_DMX.lensStop;
  if (sens === '+') {
    if (vitesse === 'rapide') return ARTNET_DMX.lensHPlusFast;
    if (vitesse === 'lent') return 208;
    return ARTNET_DMX.lensHPlusFine;
  }
  if (vitesse === 'rapide') return ARTNET_DMX.lensHMinusFast;
  if (vitesse === 'lent') return 48;
  return ARTNET_DMX.lensHMinusFine;
}
