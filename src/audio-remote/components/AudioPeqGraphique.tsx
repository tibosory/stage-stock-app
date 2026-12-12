import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import {
  bornerFreq,
  bornerGain,
  echantillonsCourbe,
  formaterFreq,
  freqVersX,
  gainVersY,
  PEQ_GAIN_MAX,
  PEQ_GAIN_MIN,
  xVersFreq,
  yVersGain,
  type BandePeq,
} from '../lib/peqCourbe';
import { at } from '../theme';
import { usePadXy } from './useFaderPad';

const COLORS = ['#3DA9FC', '#7DCEA0', '#F4D03F', '#E67E22'];

type Props = {
  bandes: BandePeq[];
  onChangeBande: (index: number, part: Partial<BandePeq>) => void;
  disabled?: boolean;
  bandeActive: number;
  onSelectBande: (index: number) => void;
};

export function AudioPeqGraphique({ bandes, onChangeBande, disabled, bandeActive, onSelectBande }: Props) {
  const [size, setSize] = useState({ w: 1, h: 180 });
  const samples = useMemo(() => echantillonsCourbe(bandes, 56), [bandes]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: Math.max(1, width), h: Math.max(1, height) });
  };

  const { viewRef, pan, onLayout: onPadLayout } = usePadXy(disabled, (xPct, yPct) => {
    const x = (xPct / 100) * size.w;
    const y = ((100 - yPct) / 100) * size.h;
    const i = plusProche(bandes, x, size.w, bandeActive);
    onSelectBande(i);
    onChangeBande(i, { freqHz: bornerFreq(xVersFreq(x, size.w)), gainDb: bornerGain(yVersGain(y, size.h)) });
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
      accessibilityLabel="Égaliseur graphique"
    >
      <View pointerEvents="none" style={[styles.zero, { top: gainVersY(0, size.h) }]} />
      <View pointerEvents="none" style={styles.bars}>
        {samples.map((db, i) => {
          const h = Math.abs(db) / (PEQ_GAIN_MAX - PEQ_GAIN_MIN);
          const up = db >= 0;
          return (
            <View key={i} style={styles.col}>
              <View
                style={[
                  styles.bar,
                  {
                    height: `${Math.max(2, h * 100)}%`,
                    backgroundColor: up ? at.fader : at.info,
                    alignSelf: up ? 'flex-end' : 'flex-start',
                    marginTop: up ? undefined : '50%',
                    marginBottom: up ? '50%' : undefined,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      {bandes.map((b, i) => {
        const left = freqVersX(b.freqHz, size.w) - 14;
        const top = gainVersY(b.gainDb, size.h) - 14;
        const active = i === bandeActive;
        return (
          <View
            key={i}
            pointerEvents="none"
            style={[
              styles.handle,
              { left, top, borderColor: COLORS[i] ?? at.accent, backgroundColor: active ? COLORS[i] : '#111' },
            ]}
          >
            <Text style={styles.handleN}>{i + 1}</Text>
          </View>
        );
      })}
      <Text pointerEvents="none" style={styles.axisL}>
        {PEQ_GAIN_MAX} dB
      </Text>
      <Text pointerEvents="none" style={[styles.axisL, { bottom: 4, top: undefined }]}>
        {PEQ_GAIN_MIN} dB
      </Text>
      <Text pointerEvents="none" style={styles.axisB}>
        20 Hz
      </Text>
      <Text pointerEvents="none" style={[styles.axisB, { right: 6, left: undefined }]}>
        20 k
      </Text>
    </View>
  );
}

function plusProche(bandes: BandePeq[], x: number, width: number, fallback: number): number {
  let best = fallback;
  let dist = Infinity;
  bandes.forEach((b, i) => {
    const d = Math.abs(freqVersX(b.freqHz, width) - x);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return dist < 48 ? best : fallback;
}

export function AudioPeqMeta({ bande }: { bande: BandePeq }) {
  return (
    <Text style={styles.meta}>
      {formaterFreq(bande.freqHz)} · {bande.gainDb >= 0 ? '+' : ''}
      {bande.gainDb.toFixed(1)} dB · Q {bande.q.toFixed(2)}
    </Text>
  );
}

const styles = StyleSheet.create({
  graph: {
    height: 200,
    backgroundColor: '#07080A',
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    overflow: 'hidden',
  },
  disabled: { opacity: 0.45 },
  zero: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  bars: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 2 },
  col: { flex: 1, justifyContent: 'center' },
  bar: { width: '70%', alignSelf: 'center', borderRadius: 1, opacity: 0.7 },
  handle: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleN: { color: '#111', fontSize: 11, fontWeight: '800' },
  axisL: { position: 'absolute', top: 4, left: 6, color: 'rgba(255,255,255,0.35)', fontSize: 10, fontWeight: '700' },
  axisB: { position: 'absolute', bottom: 4, left: 6, color: 'rgba(255,255,255,0.35)', fontSize: 10, fontWeight: '700' },
  meta: { color: at.text, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center', fontSize: 14 },
});
