import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  lit?: boolean;
  litColor?: string;
  variant?: 'neutral' | 'go' | 'stop' | 'enter';
  flex?: boolean;
  gros?: boolean;
  compact?: boolean;
};

const FACE = {
  neutral: '#2a2d32',
  go: '#3c6848',
  stop: '#8a3e3a',
  enter: '#3d5870',
} as const;

export function ConsoleKey({
  label,
  onPress,
  disabled,
  lit,
  litColor,
  variant = 'neutral',
  flex,
  gros,
  compact,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.key,
        flex && styles.flex,
        gros && styles.gros,
        compact && styles.compact,
        {
          backgroundColor: FACE[variant],
          opacity: disabled ? 0.4 : pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={styles.bevel} pointerEvents="none" />
      {litColor ? (
        <View style={[styles.led, { backgroundColor: lit ? litColor : '#1a1c1e' }]} pointerEvents="none" />
      ) : null}
      <Text style={[styles.txt, gros && styles.txtGros, compact && styles.txtCompact]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  key: {
    minHeight: 36,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#15171a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  flex: { flex: 1, minHeight: 36 },
  gros: { minHeight: 52, paddingHorizontal: 10 },
  compact: { minHeight: 28, height: 28, paddingHorizontal: 4 },
  txtGros: { fontSize: 16 },
  txtCompact: { fontSize: 11 },
  bevel: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  led: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  txt: {
    color: '#e8e4dc',
    fontWeight: '800',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
