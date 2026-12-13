import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { V } from '../copy';
import { at } from '../theme';
import type { VideoStackParamList } from '../types';

const ITEMS: { route: keyof VideoStackParamList; label: string }[] = [
  { route: 'VideoCommande', label: V.commande },
  { route: 'VideoOptique', label: V.optique },
  { route: 'VideoGeometrie', label: V.geometrie },
];

export function VideoDock() {
  const nav = useNavigation<StackNavigationProp<VideoStackParamList>>();
  const route = useRoute();
  return (
    <View style={styles.bar}>
      {ITEMS.map(it => {
        const on = route.name === it.route;
        return (
          <Pressable
            key={it.route}
            onPress={() => nav.navigate(it.route as 'VideoCommande')}
            style={[styles.item, on && styles.itemOn]}
          >
            <Text style={[styles.txt, on && styles.txtOn]}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: at.slot,
    padding: 4,
    gap: 4,
    backgroundColor: at.strip,
  },
  item: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  itemOn: { backgroundColor: at.accentSoft },
  txt: { color: at.secondary, fontWeight: '800', fontSize: 12, textTransform: 'uppercase' },
  txtOn: { color: at.accent },
});
