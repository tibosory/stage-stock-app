import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rt } from '../theme';
import { R } from '../copy';
import { usePadXy } from './useFaderPad';

type Props = {
  pan: number;
  tilt: number;
  onChange: (pan: number, tilt: number) => void;
  disabled?: boolean;
  hint?: string;
};

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function RemotePanTilt({ pan, tilt, onChange, disabled, hint }: Props) {
  const { viewRef, pan: handlers, onLayout } = usePadXy(disabled, (xPct, yPct) => {
    onChange(clamp(xPct), clamp(yPct));
  });

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {R.pan} {pan} · {R.tilt} {tilt}
      </Text>
      <View
        ref={viewRef}
        onLayout={onLayout}
        style={[styles.pad, disabled && styles.disabled]}
        {...handlers.panHandlers}
        accessibilityLabel={`${R.pan} ${pan}, ${R.tilt} ${tilt}`}
      >
        <View pointerEvents="none" style={[styles.crossH, { top: `${100 - tilt}%` as const }]} />
        <View pointerEvents="none" style={[styles.crossV, { left: `${pan}%` as const }]} />
        <View
          pointerEvents="none"
          style={[styles.dot, { left: `${pan}%` as const, top: `${100 - tilt}%` as const }]}
        />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 120, minHeight: 0, gap: 6 },
  label: { color: rt.text, fontSize: 15, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  pad: {
    flex: 1,
    minHeight: 0,
    backgroundColor: '#050608',
    borderWidth: 1,
    borderColor: rt.slot,
    borderRadius: 4,
    overflow: 'hidden',
  },
  disabled: { opacity: 0.4 },
  crossH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rt.slot,
    marginTop: -0.5,
  },
  crossV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: rt.slot,
    marginLeft: -0.5,
  },
  dot: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: rt.fader,
    borderWidth: 2,
    borderColor: '#e8e4dc',
    marginLeft: -11,
    marginTop: -11,
  },
  hint: { color: rt.muted, fontSize: 11, textAlign: 'center' },
});
