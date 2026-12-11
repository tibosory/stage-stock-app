import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BandeauSession, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';

export default function RemoteMemoiresScreen() {
  const { catalogue, session } = useRemote();
  const cues = catalogue.adapter.aCapacite('cues');

  return (
    <RemoteSafe>
      <RemoteHeader title={R.memoires} />
      <View style={styles.pad}>
        <BandeauSession mode={session.mode} />
        <View style={styles.card}>
          <Text style={styles.body}>
            {cues && catalogue.memoires.length
              ? catalogue.memoires.map(m => `${m.liste}/${m.numero} ${m.label}`).join('\n')
              : R.memoiresIndispo}
          </Text>
        </View>
      </View>
    </RemoteSafe>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, gap: 12 },
  card: {
    backgroundColor: rt.card,
    borderRadius: rt.radius,
    borderWidth: 1,
    borderColor: rt.border,
    padding: 16,
  },
  body: { color: rt.secondary, fontSize: 15, lineHeight: 22 },
});
