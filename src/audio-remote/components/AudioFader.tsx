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

function Cap({ vertical }: { vertical: boolean }) {
  return (
    <View style={[styles.cap, vertical ? styles.capV : styles.capH]} pointerEvents="none">
      <View style={styles.capShine} />
      <View style={vertical ? styles.ridgesV : styles.ridgesH}>
        <View style={styles.ridge} />
        <View style={styles.ridge} />
        <View style={styles.ridge} />
      </View>
    </View>
  );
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
    ? { bottom: `${pct}%` as const, marginBottom: -12, left: '50%' as const, marginLeft: -22 }
    : { left: `${pct}%` as const, marginLeft: -10, top: '50%' as const, marginTop: -20 };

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
    <View
      style={[styles.wrap, vertical ? styles.wrapV : styles.wrapH]}
      accessibilityLabel={`${label} ${lecture}`}
    >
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
        <View pointerEvents="none" style={[styles.rail, vertical ? styles.railV : styles.railH]}>
          <View style={[styles.fill, vertical ? styles.fillV : styles.fillH, fill]} />
        </View>
        <View pointerEvents="none" style={[styles.capPos, cap]}>
          <Cap vertical={vertical} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 2 },
  wrapV: { flex: 1, minHeight: 0, paddingHorizontal: 2, alignSelf: 'stretch' },
  wrapH: { alignSelf: 'stretch', flexGrow: 0 },
  label: { color: at.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
  value: { color: at.text, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 16 },
  track: {
    backgroundColor: '#121416',
    borderWidth: 1,
    borderColor: '#2a2e32',
    borderRadius: 3,
    overflow: 'visible',
  },
  trackV: { width: 32, flex: 1, minHeight: 0, justifyContent: 'flex-end' },
  trackVGros: { width: 40 },
  trackH: { height: 28, width: '100%', minWidth: 96, justifyContent: 'center' },
  trackHGros: { height: 36, minWidth: 120 },
  rail: { position: 'absolute', backgroundColor: '#070809', overflow: 'hidden' },
  railV: { width: 8, left: '50%', marginLeft: -4, top: 6, bottom: 6 },
  railH: { height: 8, top: 10, left: 8, right: 8 },
  fill: { backgroundColor: at.faderFill, position: 'absolute' },
  fillV: { width: '100%', left: 0, bottom: 0 },
  fillH: { height: '100%', left: 0, top: 0 },
  capPos: { position: 'absolute', zIndex: 2, alignItems: 'center', justifyContent: 'center' },
  cap: {
    backgroundColor: at.faderCap,
    borderWidth: 1,
    borderColor: '#1c1e22',
    overflow: 'hidden',
  },
  capV: { width: 44, height: 24, borderRadius: 3 },
  capH: { width: 20, height: 40, borderRadius: 3 },
  capShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  ridgesV: { flex: 1, justifyContent: 'center', gap: 3, paddingHorizontal: 8 },
  ridgesH: { flex: 1, justifyContent: 'center', gap: 3, paddingVertical: 6 },
  ridge: { height: 1, backgroundColor: at.faderCapHi, opacity: 0.85 },
  disabled: { opacity: 0.4 },
  tick: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  tickBar: { height: 1, width: 6, backgroundColor: 'rgba(255,255,255,0.14)' },
  tickTxt: {
    color: 'rgba(255,255,255,0.28)',
    fontSize: 8,
    fontWeight: '700',
    marginLeft: 2,
    fontVariant: ['tabular-nums'],
  },
});
