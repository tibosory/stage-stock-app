import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { at } from '../theme';

/** Tranche MixPad : fader pleine hauteur, touches et nom en overlay (ne comprimment pas la piste). */
export function AudioTranche({
  width,
  hauteur,
  sel,
  n,
  nom,
  keys,
  children,
}: {
  width: number;
  hauteur: number;
  sel?: boolean;
  n: number;
  nom: string;
  keys: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={[styles.strip, { width, minHeight: hauteur }, sel && styles.stripSel]}>
      <View style={[styles.colorBar, { backgroundColor: sel ? at.selLit : at.faderFill }]} />
      <View style={[styles.corps, { minHeight: hauteur - 8 }]}>{children}</View>
      <View style={styles.keys} pointerEvents="box-none">
        {keys}
      </View>
      <View style={styles.bas} pointerEvents="none">
        <Text style={styles.num}>{n}</Text>
        <Text style={styles.nom} numberOfLines={1}>
          {nom}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexGrow: 1,
    flexShrink: 0,
    alignSelf: 'stretch',
    backgroundColor: at.strip,
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    overflow: 'hidden',
  },
  stripSel: { borderColor: at.selLit },
  colorBar: { height: 3, alignSelf: 'stretch' },
  corps: { flex: 1, minHeight: 180 },
  keys: {
    position: 'absolute',
    top: 6,
    left: 3,
    right: 3,
    zIndex: 3,
  },
  bas: {
    position: 'absolute',
    bottom: 4,
    left: 2,
    right: 2,
    alignItems: 'center',
    zIndex: 3,
  },
  num: {
    color: at.text,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  nom: { color: at.secondary, fontSize: 10, fontWeight: '700', textAlign: 'center' },
});
