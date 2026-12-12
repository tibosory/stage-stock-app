import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import {
  bornerFreq,
  bornerGain,
  echantillonsEtat,
  formaterFreq,
  formaterPente,
  freqVersX,
  gainVersY,
  magnitudeEtat,
  PEQ_GAIN_MAX,
  PEQ_GAIN_MIN,
  xVersFreq,
  yVersGain,
  type PeqCible,
  type PeqEtat,
} from '../lib/peqCourbe';
import { at } from '../theme';
import { usePadXy } from './useFaderPad';

const COLORS = ['#6a8aaa', '#4d6b5c', '#8a7a4a', '#8f5428'];
const FILL = 'rgba(90, 158, 118, 0.42)';
const STROKE = '#8fbf9a';
const GRID = [100, 1000, 10000];

type Props = {
  etat: PeqEtat;
  cible: PeqCible;
  onSelect: (c: PeqCible) => void;
  onChangeBande: (index: number, part: { freqHz?: number; gainDb?: number }) => void;
  onChangeCoupe: (kind: 'hpf' | 'lpf', freqHz: number, activer?: boolean) => void;
  disabled?: boolean;
};

export function AudioPeqGraphique({
  etat,
  cible,
  onSelect,
  onChangeBande,
  onChangeCoupe,
  disabled,
}: Props) {
  const [size, setSize] = useState({ w: 1, h: 220 });
  const samples = useMemo(() => echantillonsEtat(etat, 96), [etat]);
  const zeroY = size.h / 2;

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    setSize(s => (s.w === w && s.h === h ? s : { w, h }));
  };

  const { viewRef, pan, onLayout: onPadLayout } = usePadXy(disabled, (xPct, yPct) => {
    const x = (xPct / 100) * size.w;
    const y = ((100 - yPct) / 100) * size.h;
    const next = plusProche(etat, x, size.w, cible);
    onSelect(next);
    const freq = bornerFreq(xVersFreq(x, size.w));
    if (next.kind === 'hpf') onChangeCoupe('hpf', freq, true);
    else if (next.kind === 'lpf') onChangeCoupe('lpf', freq, true);
    else onChangeBande(next.index, { freqHz: freq, gainDb: bornerGain(yVersGain(y, size.h)) });
  });

  return (
    <View
      ref={viewRef}
      onLayout={e => {
        onLayout(e);
        onPadLayout();
      }}
      style={[styles.graph, disabled && styles.disabled]}
      {...pan.panHandlers}
      accessibilityLabel="Égaliseur"
    >
      {GRID.map(hz => (
        <View
          key={hz}
          pointerEvents="none"
          style={[styles.gridV, { left: freqVersX(hz, size.w) }]}
        />
      ))}
      <View pointerEvents="none" style={[styles.zero, { top: zeroY }]} />
      <View pointerEvents="none" style={styles.cols}>
        {samples.map((db, i) => {
          const mag = Math.max(PEQ_GAIN_MIN, Math.min(PEQ_GAIN_MAX, db));
          const px = (Math.abs(mag) / PEQ_GAIN_MAX) * (size.h / 2);
          const up = mag >= 0;
          return (
            <View key={i} style={styles.col}>
              <View
                style={[
                  styles.fill,
                  up
                    ? { bottom: '50%', height: px, backgroundColor: FILL }
                    : { top: '50%', height: px, backgroundColor: FILL },
                ]}
              />
              <View style={[styles.stroke, { top: gainVersY(mag, size.h) - 1 }]} />
            </View>
          );
        })}
      </View>
      {etat.bandes.map((b, i) => {
        if (etat.bypass[i]) return null;
        const left = freqVersX(b.freqHz, size.w) - 13;
        const top = gainVersY(b.gainDb, size.h) - 13;
        const active = cible.kind === 'bande' && cible.index === i;
        const color = COLORS[i] ?? at.accent;
        return (
          <View
            key={`b${i}`}
            pointerEvents="none"
            style={[
              styles.handle,
              { left, top, borderColor: color, backgroundColor: active ? color : '#1a1c1e' },
            ]}
          >
            <Text style={[styles.handleN, { color: active ? '#111' : color }]}>{i + 1}</Text>
          </View>
        );
      })}
      <CoupeHandle
        label="CB"
        freq={etat.hpf.freqHz}
        y={gainVersY(etat.hpf.on ? magnitudeEtat(etat.hpf.freqHz, etat) : 0, size.h)}
        width={size.w}
        on={etat.hpf.on}
        active={cible.kind === 'hpf'}
        color="#6aaa78"
      />
      <CoupeHandle
        label="CH"
        freq={etat.lpf.freqHz}
        y={gainVersY(etat.lpf.on ? magnitudeEtat(etat.lpf.freqHz, etat) : 0, size.h)}
        width={size.w}
        on={etat.lpf.on}
        active={cible.kind === 'lpf'}
        color="#6a8aaa"
      />
      <Text pointerEvents="none" style={styles.axisL}>
        +{PEQ_GAIN_MAX} dB
      </Text>
      <Text pointerEvents="none" style={[styles.axisL, { top: zeroY - 8 }]}>
        0
      </Text>
      <Text pointerEvents="none" style={[styles.axisL, { bottom: 4, top: undefined }]}>
        {PEQ_GAIN_MIN} dB
      </Text>
      <Text pointerEvents="none" style={styles.axisB}>
        20 Hz
      </Text>
      <Text pointerEvents="none" style={[styles.axisB, { left: freqVersX(1000, size.w) - 10 }]}>
        1 k
      </Text>
      <Text pointerEvents="none" style={[styles.axisB, { right: 6, left: undefined }]}>
        20 k
      </Text>
    </View>
  );
}

function CoupeHandle({
  label,
  freq,
  y,
  width,
  on,
  active,
  color,
}: {
  label: string;
  freq: number;
  y: number;
  width: number;
  on: boolean;
  active: boolean;
  color: string;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.coupe,
        {
          left: freqVersX(freq, width) - 14,
          top: y - 14,
          borderColor: color,
          backgroundColor: active ? color : '#1a1c1e',
          opacity: on || active ? 1 : 0.45,
        },
      ]}
    >
      <Text style={[styles.handleN, { color: active ? '#111' : color, fontSize: 9 }]}>{label}</Text>
    </View>
  );
}

function plusProche(etat: PeqEtat, x: number, width: number, fallback: PeqCible): PeqCible {
  const candidats: { c: PeqCible; d: number }[] = [
    { c: { kind: 'hpf' }, d: Math.abs(freqVersX(etat.hpf.freqHz, width) - x) },
    { c: { kind: 'lpf' }, d: Math.abs(freqVersX(etat.lpf.freqHz, width) - x) },
  ];
  etat.bandes.forEach((b, i) => {
    if (etat.bypass[i]) return;
    candidats.push({ c: { kind: 'bande', index: i }, d: Math.abs(freqVersX(b.freqHz, width) - x) });
  });
  let best = fallback;
  let dist = 56;
  for (const it of candidats) {
    if (it.d < dist) {
      dist = it.d;
      best = it.c;
    }
  }
  return best;
}

export function AudioPeqMeta({ etat, cible }: { etat: PeqEtat; cible: PeqCible }) {
  if (cible.kind === 'hpf') {
    return (
      <Text style={styles.meta}>
        Coupe-bas · {formaterFreq(etat.hpf.freqHz)} · {formaterPente(etat.hpf.ordre)}
        {etat.hpf.on ? '' : ' · off'}
      </Text>
    );
  }
  if (cible.kind === 'lpf') {
    return (
      <Text style={styles.meta}>
        Coupe-haut · {formaterFreq(etat.lpf.freqHz)} · {formaterPente(etat.lpf.ordre)}
        {etat.lpf.on ? '' : ' · off'}
      </Text>
    );
  }
  const bande = etat.bandes[cible.index];
  if (!bande) return null;
  const shelf =
    (cible.index === 0 && etat.shelfLo) || (cible.index === etat.bandes.length - 1 && etat.shelfHi);
  return (
    <Text style={styles.meta}>
      Bande {cible.index + 1}
      {shelf ? (cible.index === 0 ? ' · shelf grave' : ' · shelf aigu') : ''} · {formaterFreq(bande.freqHz)} ·{' '}
      {bande.gainDb >= 0 ? '+' : ''}
      {bande.gainDb.toFixed(1)} dB · Q {bande.q.toFixed(2)}
    </Text>
  );
}

const styles = StyleSheet.create({
  graph: {
    height: 228,
    backgroundColor: '#07080A',
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    overflow: 'hidden',
  },
  disabled: { opacity: 0.45 },
  zero: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.28)', zIndex: 1 },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.06)' },
  cols: { ...StyleSheet.absoluteFillObject, flexDirection: 'row' },
  col: { flex: 1, position: 'relative' },
  fill: { position: 'absolute', left: 0, right: 0 },
  stroke: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: STROKE, zIndex: 2 },
  handle: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  coupe: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  handleN: { fontSize: 11, fontWeight: '800' },
  axisL: { position: 'absolute', top: 4, left: 6, color: 'rgba(255,255,255,0.38)', fontSize: 10, fontWeight: '700' },
  axisB: { position: 'absolute', bottom: 4, left: 6, color: 'rgba(255,255,255,0.38)', fontSize: 10, fontWeight: '700' },
  meta: { color: at.text, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center', fontSize: 14 },
});
