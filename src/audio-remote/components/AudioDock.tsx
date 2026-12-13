import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

const ITEMS: { route: keyof AudioStackParamList; label: string }[] = [
  { route: 'AudioMix', label: A.mix },
  { route: 'AudioMonitor', label: A.monitor },
  { route: 'AudioDca', label: A.dca },
  { route: 'AudioEq', label: A.eq },
  { route: 'AudioScenes', label: A.scenes },
];

export function AudioDock() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const route = useRoute();
  const { voieSel } = useAudio();

  return (
    <View style={styles.bar}>
      {ITEMS.map(it => {
        const active = route.name === it.route;
        return (
          <Pressable
            key={it.route}
            onPress={() => {
              if (it.route === 'AudioEq') nav.navigate('AudioEq', { voie: voieSel });
              else nav.navigate(it.route as 'AudioMix');
            }}
            style={[styles.item, active && styles.itemOn]}
            accessibilityRole="button"
            accessibilityLabel={it.label}
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.txt, active && styles.txtOn]} numberOfLines={1}>
              {it.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: at.slot,
    backgroundColor: at.strip,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 4,
    flexGrow: 0,
    flexShrink: 0,
  },
  item: {
    flex: 1,
    minHeight: 36,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemOn: { backgroundColor: at.accentSoft, borderColor: at.accent },
  txt: { color: at.secondary, fontWeight: '800', fontSize: 11, textTransform: 'uppercase' },
  txtOn: { color: at.accent },
});
