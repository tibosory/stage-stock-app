import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { R } from '../copy';
import { rt } from '../theme';
import type { Projecteur } from '../types';

export function RemoteCanalInfo({
  p,
  verrou,
}: {
  p: Projecteur;
  verrou: boolean;
}) {
  return (
    <View style={styles.wrap} accessibilityLabel={`${R.circuit} ${p.canal}`}>
      <View style={styles.chBloc}>
        <Text style={styles.chLabel}>{R.circuit}</Text>
        <Text style={styles.chNum}>{p.canal}</Text>
      </View>
      <View style={styles.nivBloc}>
        <Text style={styles.chLabel}>{R.intensite}</Text>
        <Text style={styles.niv}>{p.intensite}</Text>
      </View>
      <View style={styles.meta}>
        <Text style={styles.titre} numberOfLines={1}>
          {p.label}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {p.type} · U{p.univers}/{p.adresse}
          {verrou ? ` · ${R.verrouOn}` : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: rt.raised,
    borderBottomWidth: 1,
    borderBottomColor: rt.border,
  },
  chBloc: { minWidth: 64, alignItems: 'center' },
  nivBloc: { minWidth: 64, alignItems: 'center' },
  chLabel: {
    color: rt.secondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  chNum: {
    color: rt.text,
    fontSize: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 36,
  },
  niv: {
    color: rt.ok,
    fontSize: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 36,
  },
  meta: { flex: 1, minWidth: 0, gap: 2 },
  titre: { color: rt.text, fontSize: 16, fontWeight: '800' },
  sub: { color: rt.secondary, fontSize: 13, fontWeight: '600' },
});
