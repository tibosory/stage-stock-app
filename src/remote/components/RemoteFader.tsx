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

export function RemoteFader({ label, value, onChange, disabled, hint, vertical = true, gros }: Props) {
  const { viewRef, pan, onLayout } = useFaderPad(vertical, disabled, p => onChange(clamp(p)));

  const fill = vertical ? { height: `${value}%` as const } : { width: `${value}%` as const };
  const cap = vertical
    ? { bottom: `${value}%` as const, marginBottom: -12 }
    : { left: `${value}%` as const, marginLeft: -12 };

  return (
    <View style={styles.wrap} accessibilityLabel={`${label} ${value} pour cent`}>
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
        <View pointerEvents="none" style={[styles.fill, vertical ? styles.fillV : styles.fillH, fill]} />
        <View pointerEvents="none" style={[styles.cap, vertical ? styles.capV : styles.capH, cap]} />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4, flex: 1 },
  label: {
    color: rt.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  value: { color: rt.text, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 32 },
  track: {
    backgroundColor: '#050608',
    borderWidth: 1,
    borderColor: rt.slot,
    borderRadius: 2,
    overflow: 'visible',
  },
  trackV: { width: 48, flex: 1, minHeight: 180, justifyContent: 'flex-end' },
  trackVGros: { width: 64, minHeight: 240 },
  trackH: { height: 40, width: '100%', minWidth: 160, justifyContent: 'center' },
  trackHGros: { height: 52, minWidth: 200 },
  fill: { backgroundColor: rt.fader, opacity: 0.9, position: 'absolute' },
  fillV: { width: '100%', left: 0, bottom: 0 },
  fillH: { height: '100%', left: 0, top: 0 },
  cap: {
    position: 'absolute',
    backgroundColor: rt.faderCap,
    borderWidth: 1,
    borderColor: '#FFE8C8',
    zIndex: 2,
  },
  capV: { left: -8, right: -8, height: 24, borderRadius: 2 },
  capH: { top: -8, bottom: -8, width: 24, borderRadius: 2 },
  disabled: { opacity: 0.4 },
  hint: { color: rt.muted, fontSize: 11, textAlign: 'center' },
  tick: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  tickBar: { height: 1, flex: 1, backgroundColor: 'rgba(255,255,255,0.12)' },
  tickTxt: {
    color: 'rgba(255,255,255,0.32)',
    fontSize: 9,
    fontWeight: '700',
    width: 22,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
