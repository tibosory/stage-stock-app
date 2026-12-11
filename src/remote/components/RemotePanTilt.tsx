import React, { useCallback, useRef } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { rt } from '../theme';
import { R } from '../copy';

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
  const size = useRef({ w: 1, h: 1 });

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    size.current = {
      w: Math.max(1, e.nativeEvent.layout.width),
      h: Math.max(1, e.nativeEvent.layout.height),
    };
  }, []);

  const fromEvt = useCallback(
    (x: number, y: number) => {
      if (disabled) return;
      onChange(clamp((x / size.current.w) * 100), clamp(100 - (y / size.current.h) * 100));
    },
    [disabled, onChange]
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {R.pan} {pan} · {R.tilt} {tilt}
      </Text>
      <View
        style={[styles.pad, disabled && styles.disabled]}
        onLayout={onLayout}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onResponderGrant={e => fromEvt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        onResponderMove={e => fromEvt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessibilityLabel={`${R.pan} ${pan}, ${R.tilt} ${tilt}`}
      >
        <View style={[styles.crossH, { top: `${100 - tilt}%` as const }]} />
        <View style={[styles.crossV, { left: `${pan}%` as const }]} />
        <View style={[styles.dot, { left: `${pan}%` as const, top: `${100 - tilt}%` as const }]} />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 200, gap: 8 },
  label: { color: rt.text, fontSize: 15, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  pad: {
    flex: 1,
    minHeight: 180,
    backgroundColor: rt.raised,
    borderWidth: 2,
    borderColor: rt.borderStrong,
    borderRadius: 8,
    overflow: 'hidden',
  },
  disabled: { opacity: 0.4 },
  crossH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: rt.borderStrong,
    marginTop: -0.5,
  },
  crossV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: rt.borderStrong,
    marginLeft: -0.5,
  },
  dot: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: rt.accent,
    marginLeft: -10,
    marginTop: -10,
  },
  hint: { color: rt.muted, fontSize: 11, textAlign: 'center' },
});
