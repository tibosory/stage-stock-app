import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ConsoleKey } from '../../components/ConsoleKey';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';

export function RemoteBarrePlayback({ disabled, compact }: { disabled?: boolean; compact?: boolean }) {
  const { commanderTouche, commanderRoue } = useRemote();
  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <ConsoleKey
        flex
        gros={!compact}
        compact={compact}
        variant="stop"
        disabled={disabled}
        label={R.stopBack}
        onPress={() => commanderTouche('stop')}
      />
      <ConsoleKey
        flex
        gros={!compact}
        compact={compact}
        variant="go"
        disabled={disabled}
        label={R.go}
        onPress={() => commanderTouche('go_0')}
      />
      <ConsoleKey
        flex
        gros={!compact}
        compact={compact}
        disabled={disabled}
        label={R.roueMoins}
        onPress={() => commanderRoue(-1)}
      />
      <ConsoleKey
        flex
        gros={!compact}
        compact={compact}
        disabled={disabled}
        label={R.rouePlus}
        onPress={() => commanderRoue(1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexGrow: 0, flexShrink: 0, gap: 8, paddingHorizontal: 8, paddingVertical: 8 },
  rowCompact: { gap: 4, paddingVertical: 4 },
});
