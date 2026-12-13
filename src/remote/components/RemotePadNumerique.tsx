import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ConsoleKey } from '../../components/ConsoleKey';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';

const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'enter'] as const;

export function RemotePadNumerique({ disabled }: { disabled?: boolean }) {
  const { commanderSelectionCanal, commanderTouche } = useRemote();
  const [buf, setBuf] = useState('');

  const tap = (k: (typeof TOUCHES)[number]) => {
    if (k === 'clear') {
      setBuf('');
      commanderTouche('clear_cmd');
      return;
    }
    if (k === 'enter') {
      const n = Number(buf);
      if (Number.isFinite(n) && n > 0) commanderSelectionCanal(n);
      commanderTouche('enter');
      setBuf('');
      return;
    }
    setBuf(s => (s + k).slice(0, 5));
    commanderTouche(k);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.buf} accessibilityLabel={R.pad}>
        {buf || '—'}
      </Text>
      <View style={styles.grid}>
        {[0, 1, 2, 3].map(row => (
          <View key={row} style={styles.row}>
            {TOUCHES.slice(row * 3, row * 3 + 3).map(k => (
              <ConsoleKey
                key={k}
                flex
                gros
                label={k === 'enter' ? R.enter : k === 'clear' ? R.clear : k}
                disabled={disabled}
                variant={k === 'enter' ? 'enter' : 'neutral'}
                onPress={() => tap(k)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 240, minWidth: 220, gap: 8 },
  buf: {
    color: rt.text,
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    minHeight: 36,
  },
  grid: { flex: 1, minHeight: 200, gap: 8 },
  row: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 52 },
});
