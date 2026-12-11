import React, { useCallback, useRef } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { faderVersPercent, formaterDb, percentVersFader } from '../adapters/yamaha-dm7/fader';
import { at } from '../theme';

type Props = {
  label: string;
  value: number;
  onChange: (entierYamaha: number) => void;
  disabled?: boolean;
  vertical?: boolean;
  gros?: boolean;
};

export function AudioFader({ label, value, onChange, disabled, vertical = true, gros }: Props) {
  const hRef = useRef(1);
  const wRef = useRef(1);
  const pct = faderVersPercent(value);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    hRef.current = Math.max(1, e.nativeEvent.layout.height);
    wRef.current = Math.max(1, e.nativeEvent.layout.width);
  }, []);

  const fromEvt = useCallback(
    (x: number, y: number) => {
      if (disabled) return;
      const p = vertical ? 100 - (y / hRef.current) * 100 : (x / wRef.current) * 100;
      onChange(percentVersFader(p));
    },
    [disabled, onChange, vertical]
  );

  const fill = vertical ? { height: `${pct}%` as const } : { width: `${pct}%` as const };

  return (
    <View style={styles.wrap} accessibilityLabel={`${label} ${formaterDb(value)}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, gros && styles.valueGros]}>{formaterDb(value)}</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4, flex: 1 },
  label: { color: at.secondary, fontSize: 12, fontWeight: '700' },
  value: { color: at.text, fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  valueGros: { fontSize: 22 },
  track: {
    backgroundColor: at.raised,
    borderWidth: 2,
    borderColor: at.borderStrong,
    borderRadius: 8,
    overflow: 'hidden',
  },
  trackV: { width: 56, flex: 1, minHeight: 140, justifyContent: 'flex-end' },
  trackVGros: { width: 88, minHeight: 200 },
  trackH: { height: 52, width: '100%', minWidth: 140, justifyContent: 'center' },
  trackHGros: { height: at.touchLg, minWidth: 200 },
  fill: { backgroundColor: at.accent },
  fillV: { width: '100%' },
  fillH: { height: '100%' },
  disabled: { opacity: 0.4 },
});
