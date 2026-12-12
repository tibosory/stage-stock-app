import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { faderVersPercent, formaterDb, percentVersFader } from '../adapters/yamaha-dm7/fader';
import { at } from '../theme';
import { useFaderPad } from './useFaderPad';

type Props = {
  label: string;
  value: number;
  onChange: (entierYamaha: number) => void;
  disabled?: boolean;
  vertical?: boolean;
  gros?: boolean;
  /** yamaha = fader console ; percent = 0–100 (HA, pan). */
  echelle?: 'yamaha' | 'percent';
};

const GRAD_V = [
  { db: 10, label: '+10' },
  { db: 0, label: '0' },
  { db: -10, label: '−10' },
  { db: -20, label: '−20' },
  { db: -40, label: '−40' },
  { db: -72, label: '−∞' },
];

function snapZeroDb(pct: number): number {
  const zero = faderVersPercent(0);
  return Math.abs(pct - zero) < 1.6 ? zero : pct;
}

export function AudioFader({
  label,
  value,
  onChange,
  disabled,
  vertical = true,
  gros,
  echelle = 'yamaha',
}: Props) {
  const pct = echelle === 'yamaha' ? faderVersPercent(value) : Math.max(0, Math.min(100, value));
  const { viewRef, pan, onLayout } = useFaderPad(vertical, disabled, p => {
    onChange(echelle === 'yamaha' ? percentVersFader(snapZeroDb(p)) : Math.round(p));
  });

  const lecture = echelle === 'yamaha' ? formaterDb(value) : `${Math.round(pct)}`;
  const fill = vertical ? { height: `${pct}%` as const } : { width: `${pct}%` as const };
  const cap = vertical
    ? { bottom: `${pct}%` as const, marginBottom: -11 }
    : { left: `${pct}%` as const, marginLeft: -14 };

  const ticks = useCallback(() => {
    if (!vertical) return null;
    return GRAD_V.map(g => {
      const p = faderVersPercent(g.db === -72 ? -32768 : Math.round(g.db * 100));
      return (
        <View key={g.label} style={[styles.tick, { bottom: `${p}%` as const }]} pointerEvents="none">
          <View style={styles.tickBar} />
          <Text style={styles.tickTxt}>{g.label}</Text>
        </View>
      );
    });
  }, [vertical]);

  return (
    <View style={styles.wrap} accessibilityLabel={`${label} ${lecture}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, gros && styles.valueGros]}>{lecture}</Text>
      <View
        ref={viewRef}
        onLayout={onLayout}
        style={[
          styles.track,
          vertical ? styles.trackV : styles.trackH,
          gros && (vertical ? styles.trackVGros : styles.trackHGros),
          disabled && styles.disabled,
        ]}
        {...pan.panHandlers}
      >
        {echelle === 'yamaha' ? ticks() : null}
        <View
          pointerEvents="none"
          style={[styles.fill, vertical ? styles.fillV : styles.fillH, fill]}
        />
        <View pointerEvents="none" style={[styles.cap, vertical ? styles.capV : styles.capH, cap]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 2, flex: 1 },
  label: { color: at.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
  value: { color: at.text, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 20 },
  track: {
    backgroundColor: '#07080A',
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 3,
    overflow: 'visible',
  },
  trackV: { width: 44, flex: 1, minHeight: 160, justifyContent: 'flex-end' },
  trackVGros: { width: 56, minHeight: 220 },
  trackH: { height: 36, width: '100%', minWidth: 140, justifyContent: 'center' },
  trackHGros: { height: 48, minWidth: 200 },
  fill: { backgroundColor: at.fader, opacity: 0.85, position: 'absolute' },
  fillV: { width: '100%', left: 0, bottom: 0 },
  fillH: { height: '100%', left: 0, top: 0 },
  cap: {
    position: 'absolute',
    backgroundColor: at.faderCap,
    borderWidth: 1,
    borderColor: '#FFF3C4',
    zIndex: 2,
  },
  capV: { left: -6, right: -6, height: 22, borderRadius: 3 },
  capH: { top: -6, bottom: -6, width: 28, borderRadius: 3 },
  disabled: { opacity: 0.4 },
  tick: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  tickBar: { height: 1, width: 8, backgroundColor: 'rgba(255,255,255,0.18)' },
  tickTxt: {
    color: 'rgba(255,255,255,0.28)',
    fontSize: 8,
    fontWeight: '700',
    marginLeft: 2,
    fontVariant: ['tabular-nums'],
  },
});
