import React, { useCallback, useRef } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { rt } from '../theme';

type Props = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  hint?: string;
  vertical?: boolean;
  gros?: boolean;
};

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function RemoteFader({ label, value, onChange, disabled, hint, vertical = true, gros }: Props) {
  const hRef = useRef(1);
  const wRef = useRef(1);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    hRef.current = Math.max(1, e.nativeEvent.layout.height);
    wRef.current = Math.max(1, e.nativeEvent.layout.width);
  }, []);

  const fromEvt = useCallback(
    (x: number, y: number) => {
      if (disabled) return;
      if (vertical) {
        onChange(clamp(100 - (y / hRef.current) * 100));
      } else {
        onChange(clamp((x / wRef.current) * 100));
      }
    },
    [disabled, onChange, vertical]
  );

  const fill = vertical ? { height: `${value}%` as const } : { width: `${value}%` as const };

  return (
    <View style={styles.wrap} accessibilityLabel={`${label} ${value} pour cent`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, gros && styles.valueGros]}>{value}</Text>
      <View
        style={[
          styles.track,
          vertical ? styles.trackV : styles.trackH,
          gros && (vertical ? styles.trackVGros : styles.trackHGros),
          disabled && styles.disabled,
        ]}
        onLayout={onLayout}
        onStartShouldSetResponder={() => !disabled}
        onMoveShouldSetResponder={() => !disabled}
        onResponderGrant={e => fromEvt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        onResponderMove={e => fromEvt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
      >
        <View style={[styles.fill, vertical ? styles.fillV : styles.fillH, fill]} />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6, flex: 1 },
  label: { color: rt.secondary, fontSize: 13, fontWeight: '700' },
  value: { color: rt.text, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 36 },
  track: {
    backgroundColor: rt.raised,
    borderWidth: 2,
    borderColor: rt.borderStrong,
    borderRadius: 8,
    overflow: 'hidden',
  },
  trackV: { width: 72, flex: 1, minHeight: 160, justifyContent: 'flex-end' },
  trackVGros: { width: 96, minHeight: 220 },
  trackH: { height: 56, width: '100%', minWidth: 160, justifyContent: 'center' },
  trackHGros: { height: rt.touchLg, minWidth: 200 },
  fill: { backgroundColor: rt.accent },
  fillV: { width: '100%' },
  fillH: { height: '100%' },
  disabled: { opacity: 0.4 },
  hint: { color: rt.muted, fontSize: 11, textAlign: 'center' },
});
