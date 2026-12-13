import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { A } from '../copy';
import type { CoucheMix } from '../lib/dispositionMix';
import { at } from '../theme';

export function AudioCouches({
  couches,
  page,
  onPage,
}: {
  couches: CoucheMix[];
  page: number;
  onPage: (n: number) => void;
}) {
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      style={styles.couchesScroll}
      contentContainerStyle={styles.couches}
      accessibilityLabel={A.couches}
    >
      {couches.map(c => (
        <Pressable
          key={c.page}
          onPress={() => onPage(c.page)}
          style={[styles.couche, page === c.page && styles.coucheOn]}
          accessibilityRole="button"
          accessibilityState={{ selected: page === c.page }}
          accessibilityLabel={`${A.couches} ${c.libelle}`}
        >
          <Text style={[styles.coucheTxt, page === c.page && styles.coucheTxtOn]}>{c.libelle}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  couchesScroll: { flexGrow: 0, flexShrink: 0, maxHeight: 44 },
  couches: { gap: 6, paddingHorizontal: 10, paddingVertical: 4, alignItems: 'center' },
  couche: {
    minHeight: 36,
    minWidth: 56,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: at.slot,
    backgroundColor: at.strip,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coucheOn: { borderColor: at.selLit, backgroundColor: '#1a2430' },
  coucheTxt: { color: at.secondary, fontWeight: '800', fontSize: 13, fontVariant: ['tabular-nums'] },
  coucheTxtOn: { color: at.text },
});
