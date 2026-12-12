import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';

export function RemoteBarrePlayback({ disabled }: { disabled?: boolean }) {
  const { commanderTouche, commanderRoue } = useRemote();
  return (
    <View style={styles.row}>
      <Pressable
        disabled={disabled}
        onPress={() => commanderTouche('stop')}
        style={[styles.btn, styles.stop, disabled && styles.off]}
        accessibilityRole="button"
        accessibilityLabel={R.stopBack}
      >
        <Text style={styles.stopTxt}>{R.stopBack}</Text>
      </Pressable>
      <Pressable
        disabled={disabled}
        onPress={() => commanderTouche('go_0')}
        style={[styles.btn, styles.go, disabled && styles.off]}
        accessibilityRole="button"
        accessibilityLabel={R.go}
      >
        <Text style={styles.goTxt}>{R.go}</Text>
      </Pressable>
      <Pressable
        disabled={disabled}
        onPress={() => commanderRoue(-1)}
        style={[styles.btn, styles.ghost, disabled && styles.off]}
        accessibilityRole="button"
        accessibilityLabel={R.roueMoins}
      >
        <Text style={styles.ghostTxt}>{R.roueMoins}</Text>
      </Pressable>
      <Pressable
        disabled={disabled}
        onPress={() => commanderRoue(1)}
        style={[styles.btn, styles.ghost, disabled && styles.off]}
        accessibilityRole="button"
        accessibilityLabel={R.rouePlus}
      >
        <Text style={styles.ghostTxt}>{R.rouePlus}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingHorizontal: 8, paddingVertical: 6 },
  btn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  go: { backgroundColor: rt.go, borderColor: '#F5B041' },
  stop: { backgroundColor: rt.stop, borderColor: '#E74C3C' },
  ghost: { backgroundColor: 'transparent', borderColor: rt.slot },
  goTxt: { color: '#111', fontWeight: '900', fontSize: 18, letterSpacing: 1 },
  stopTxt: { color: '#fff', fontWeight: '800', fontSize: 13, textAlign: 'center' },
  ghostTxt: { color: rt.text, fontWeight: '800', fontSize: 13 },
  off: { opacity: 0.35 },
});
