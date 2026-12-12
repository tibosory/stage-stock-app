import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { R } from '../copy';
import { rt } from '../theme';
import { usePadXy } from './useFaderPad';

type Props = {
  hue: number;
  saturation: number;
  onChange: (hue: number, saturation: number) => void;
  disabled?: boolean;
};

export function RemoteCouleurPad({ hue, saturation, onChange, disabled }: Props) {
  const { viewRef, pan, onLayout } = usePadXy(disabled, (xPct, yPct) => {
    onChange((xPct / 100) * 360, yPct);
  });

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        {R.couleur} · {Math.round(hue)}° · {Math.round(saturation)} %
      </Text>
      <View
        ref={viewRef}
        onLayout={onLayout}
        style={[styles.pad, disabled && styles.off]}
        {...pan.panHandlers}
        accessibilityLabel={`${R.couleur} ${Math.round(hue)} ${Math.round(saturation)}`}
      >
        <View pointerEvents="none" style={styles.hue} />
        <View
          pointerEvents="none"
          style={[
            styles.dot,
            {
              left: `${(hue / 360) * 100}%` as const,
              top: `${100 - saturation}%` as const,
              backgroundColor: `hsl(${hue}, ${saturation}%, 50%)`,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4, flex: 1, minHeight: 0 },
  label: { color: rt.secondary, fontSize: 12, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  pad: {
    flex: 1,
    minHeight: 72,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: rt.slot,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  hue: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.85,
    backgroundColor: '#222',
  },
  dot: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#fff',
    marginLeft: -11,
    marginTop: -11,
  },
  off: { opacity: 0.4 },
});
