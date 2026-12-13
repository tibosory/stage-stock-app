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
  /** VU local 0–100, dessiné sur la piste (pas un mètre console). */
  vu?: number;
  /** Sans libellé ni valeur : la piste remplit la tranche. */
  nu?: boolean;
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
  vu,
  nu,
}: Props) {
  const pct = echelle === 'yamaha' ? faderVersPercent(value) : Math.max(0, Math.min(100, value));
  const vuP = Math.max(0, Math.min(100, vu ?? pct));
  const { viewRef, pan, onLayout } = useFaderPad(vertical, disabled, p => {
    onChange(echelle === 'yamaha' ? percentVersFader(snapZeroDb(p)) : Math.round(p));
  });

  const lecture = echelle === 'yamaha' ? formaterDb(value) : `${Math.round(pct)}`;
  const fill = vertical ? { height: `${pct}%` as const } : { width: `${pct}%` as const };
  const vuFill = vertical ? { height: `${vuP}%` as const } : { width: `${vuP}%` as const };
  const capH = gros ? 32 : 28;
  const capW = gros ? 56 : 52;
  const cap = vertical
    ? {
        bottom: `${pct}%` as const,
        left: '50%' as const,
        marginLeft: -(capW / 2),
        transform: [{ translateY: capH / 2 - (pct / 100) * capH }],
      }
    : {
        left: `${pct}%` as const,
        top: '50%' as const,
        marginTop: -20,
        transform: [{ translateX: 10 - (pct / 100) * 20 }],
      };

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
      style={[styles.wrap, vertical ? (nu ? styles.wrapVNu : styles.wrapV) : styles.wrapH]}
      accessibilityLabel={`${label} ${lecture}`}
    >
      {nu ? null : <Text style={styles.label}>{label}</Text>}
      {nu ? null : <Text style={[styles.value, gros && styles.valueGros]}>{lecture}</Text>}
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
        {vu != null ? (
          <View pointerEvents="none" style={[styles.vu, vertical ? styles.vuV : styles.vuH]}>
            <View style={[styles.vuFill, vertical ? styles.fillV : styles.fillH, vuFill]} />
          </View>
        ) : null}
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
  wrapV: { flex: 1, minWidth: 56, minHeight: 180, paddingHorizontal: 2 },
  wrapVNu: { flex: 1, alignSelf: 'stretch', minHeight: 180, paddingTop: 34, paddingBottom: 36, paddingHorizontal: 2 },
  wrapH: { alignSelf: 'stretch', flexGrow: 0 },
  label: { color: at.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
  value: { color: at.text, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 16 },
  track: {
    backgroundColor: '#1c2024',
    borderWidth: 1,
    borderColor: '#5a6168',
    borderRadius: 4,
    overflow: 'visible',
  },
  trackV: { width: 52, flex: 1, minHeight: 140, justifyContent: 'flex-end' },
  trackVGros: { width: 56 },
  trackH: { height: 28, width: '100%', minWidth: 96, justifyContent: 'center' },
  trackHGros: { height: 36, minWidth: 120 },
  rail: { position: 'absolute', backgroundColor: '#070809', overflow: 'hidden' },
  railV: { width: 8, left: '50%', marginLeft: -4, top: 6, bottom: 6 },
  railH: { height: 8, top: 10, left: 8, right: 8 },
  fill: { backgroundColor: at.faderFill, position: 'absolute' },
  fillV: { width: '100%', left: 0, bottom: 0 },
  fillH: { height: '100%', left: 0, top: 0 },
  capPos: { position: 'absolute', zIndex: 2, alignItems: 'center', justifyContent: 'center' },
  vu: { position: 'absolute', backgroundColor: '#070809', overflow: 'hidden', justifyContent: 'flex-end' },
  vuV: { width: 6, left: 4, top: 8, bottom: 8, borderRadius: 1 },
  vuH: { height: 6, left: 8, right: 8, top: 4, borderRadius: 1 },
  vuFill: { backgroundColor: at.onLit, position: 'absolute' },
  cap: {
    backgroundColor: '#c8ccd2',
    borderWidth: 1,
    borderColor: '#8e949c',
    overflow: 'hidden',
  },
  capV: { width: 52, height: 28, borderRadius: 4 },
  capH: { width: 22, height: 40, borderRadius: 4 },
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
  ridge: { height: 1, backgroundColor: '#5c6168', opacity: 0.9 },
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
