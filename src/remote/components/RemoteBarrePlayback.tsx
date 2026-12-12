import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ConsoleKey } from '../../components/ConsoleKey';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';

export function RemoteBarrePlayback({ disabled }: { disabled?: boolean }) {
  const { commanderTouche, commanderRoue } = useRemote();
  return (
    <View style={styles.row}>
      <ConsoleKey flex variant="stop" disabled={disabled} label={R.stopBack} onPress={() => commanderTouche('stop')} />
      <ConsoleKey flex variant="go" disabled={disabled} label={R.go} onPress={() => commanderTouche('go_0')} />
      <ConsoleKey flex disabled={disabled} label={R.roueMoins} onPress={() => commanderRoue(-1)} />
      <ConsoleKey flex disabled={disabled} label={R.rouePlus} onPress={() => commanderRoue(1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingHorizontal: 8, paddingVertical: 4 },
});
