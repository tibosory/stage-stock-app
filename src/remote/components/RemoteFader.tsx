import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rt } from '../theme';
import { useFaderPad } from './useFaderPad';

type Props = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  hint?: string;
  vertical?: boolean;
  gros?: boolean;
};

const GRAD_V = [
  { p: 100, label: 'FL' },
  { p: 75, label: '75' },
  { p: 50, label: '50' },
  { p: 25, label: '25' },
  { p: 0, label: '0' },
];

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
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

export function RemoteFader({ label, value, onChange, disabled, hint, vertical = true, gros }: Props) {
  const { viewRef, pan, onLayout } = useFaderPad(vertical, disabled, p => onChange(clamp(p)));

  const fill = vertical ? { height: `${value}%` as const } : { width: `${value}%` as const };
  const cap = vertical
    ? { bottom: `${value}%` as const, marginBottom: -12, left: '50%' as const, marginLeft: -24 }
    : { left: `${value}%` as const, marginLeft: -10, top: '50%' as const, marginTop: -20 };

  return (
    <View
      style={[styles.wrap, vertical ? styles.wrapV : styles.wrapH]}
      accessibilityLabel={`${label} ${value} pour cent`}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, gros && styles.valueGros]}>{value}</Text>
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
        {vertical
          ? GRAD_V.map(g => (
              <View key={g.label} style={[styles.tick, { bottom: `${g.p}%` as const }]} pointerEvents="none">
                <View style={styles.tickBar} />
                <Text style={styles.tickTxt}>{g.label}</Text>
              </View>
            ))
          : null}
        <View pointerEvents="none" style={[styles.rail, vertical ? styles.railV : styles.railH]}>
          <View style={[styles.fill, vertical ? styles.fillV : styles.fillH, fill]} />
        </View>
        <View pointerEvents="none" style={[styles.capPos, cap]}>
          <Cap vertical={vertical} />
        </View>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  wrapV: { flex: 1, minHeight: 140, paddingHorizontal: 8 },
  wrapH: { alignSelf: 'stretch', flexGrow: 0 },
  label: {
    color: rt.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  value: { color: rt.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 24 },
  track: {
    backgroundColor: '#121416',
    borderWidth: 1,
    borderColor: '#2a2e32',
    borderRadius: 3,
    overflow: 'visible',
  },
  trackV: { width: 36, flex: 1, minHeight: 120, justifyContent: 'flex-end' },
  trackVGros: { width: 44 },
  trackH: { height: 28, width: '100%', minWidth: 96, justifyContent: 'center' },
  trackHGros: { height: 36, minWidth: 120 },
  rail: { position: 'absolute', backgroundColor: '#070809', overflow: 'hidden' },
  railV: { width: 8, left: '50%', marginLeft: -4, top: 6, bottom: 6 },
  railH: { height: 8, top: 10, left: 8, right: 8 },
  fill: { backgroundColor: rt.faderFill, position: 'absolute' },
  fillV: { width: '100%', left: 0, bottom: 0 },
  fillH: { height: '100%', left: 0, top: 0 },
  capPos: { position: 'absolute', zIndex: 2, alignItems: 'center', justifyContent: 'center' },
  cap: {
    backgroundColor: rt.faderCap,
    borderWidth: 1,
    borderColor: '#1c1e22',
    overflow: 'hidden',
  },
  capV: { width: 48, height: 24, borderRadius: 3 },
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
  ridge: { height: 1, backgroundColor: rt.faderCapHi, opacity: 0.85 },
  disabled: { opacity: 0.4 },
  hint: { color: rt.muted, fontSize: 10, textAlign: 'center' },
  tick: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  tickBar: { height: 1, flex: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  tickTxt: {
    color: 'rgba(255,255,255,0.28)',
    fontSize: 8,
    fontWeight: '700',
    width: 20,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
