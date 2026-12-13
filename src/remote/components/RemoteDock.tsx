import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { R } from '../copy';
import { rt } from '../theme';
import type { RemoteStackParamList } from '../types';

const ITEMS: { route: keyof RemoteStackParamList; label: string }[] = [
  { route: 'RemotePupitre', label: R.pupitre },
  { route: 'RemoteFocus', label: R.focus },
  { route: 'RemoteGroupes', label: R.groupes },
  { route: 'RemoteMemoires', label: R.memoires },
  { route: 'RemoteProjecteurs', label: R.liste },
];

export function RemoteDock() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const route = useRoute();

  return (
    <View style={styles.bar}>
      {ITEMS.map(it => {
        const active = route.name === it.route;
        return (
          <Pressable
            key={it.route}
            onPress={() => {
              if (it.route === 'RemoteFocus') nav.navigate('RemoteFocus', {});
              else nav.navigate(it.route as 'RemotePupitre');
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
    borderTopColor: rt.slot,
    backgroundColor: rt.raised,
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
  itemOn: { backgroundColor: rt.accentSoft, borderColor: rt.accent },
  txt: { color: rt.secondary, fontWeight: '800', fontSize: 11, textTransform: 'uppercase' },
  txtOn: { color: rt.accent },
});
