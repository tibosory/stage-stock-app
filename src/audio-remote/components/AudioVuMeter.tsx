import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { A } from '../copy';
import { at } from '../theme';

export function AudioVuMeter({ niveau }: { niveau: number }) {
  const p = Math.max(0, Math.min(100, niveau));
  const couleur = p >= 90 ? at.danger : p >= 70 ? at.warn : at.onLit;
  return (
    <View style={styles.wrap} accessibilityLabel={`${A.vu} ${Math.round(p)}`}>
      <View style={styles.rail}>
        <View style={[styles.fill, { height: `${p}%` as const, backgroundColor: couleur }]} />
      </View>
      <Text style={styles.cap}>{A.vuCourt}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 18, alignSelf: 'stretch', minHeight: 140, alignItems: 'center', gap: 4 },
  rail: {
    flex: 1,
    width: 10,
    minHeight: 120,
    backgroundColor: '#070809',
    borderWidth: 1,
    borderColor: '#2a2e32',
    borderRadius: 2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  fill: { width: '100%', alignSelf: 'stretch' },
  cap: {
    color: at.secondary,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
