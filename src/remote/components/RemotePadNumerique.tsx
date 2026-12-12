import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
        {TOUCHES.map(k => (
          <Pressable
            key={k}
            disabled={disabled}
            onPress={() => tap(k)}
            style={[styles.key, k === 'enter' && styles.enter, disabled && styles.off]}
            accessibilityRole="button"
            accessibilityLabel={k === 'enter' ? R.enter : k === 'clear' ? R.clear : k}
          >
            <Text style={styles.keyTxt}>{k === 'enter' ? R.enter : k === 'clear' ? R.clear : k}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  buf: {
    color: rt.fader,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    minHeight: 28,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  key: {
    width: '30%',
    minHeight: 44,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: rt.slot,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: rt.raised,
  },
  enter: { borderColor: rt.go },
  keyTxt: { color: rt.text, fontWeight: '800', fontSize: 14 },
  off: { opacity: 0.35 },
});
