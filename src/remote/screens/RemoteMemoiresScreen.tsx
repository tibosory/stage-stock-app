import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { RemoteBarrePlayback } from '../components/RemoteBarrePlayback';
import { RemoteDock } from '../components/RemoteDock';
import { BandeauSession, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';

export default function RemoteMemoiresScreen() {
  const { catalogue, session, osc, commanderCue } = useRemote();
  const live = session.mode === 'eos' && osc.phase === 'pret';
  const cues = catalogue.adapter.aCapacite('cues') && catalogue.memoires.length > 0;

  return (
    <RemoteSafe>
      <RemoteHeader title={R.memoires} />
      <View style={styles.pad}>
        <BandeauSession mode={session.mode} />
        {!cues ? (
          <View style={styles.card}>
            <Text style={styles.body}>{R.memoiresIndispo}</Text>
          </View>
        ) : (
          catalogue.memoires.map(m => (
            <Pressable
              key={m.id}
              onPress={() => {
                if (!live) return;
                Alert.alert(R.memoires, `${R.cueConfirm}\n${m.liste}/${m.numero} ${m.label}`, [
                  { text: R.annuler, style: 'cancel' },
                  { text: R.cueFire, onPress: () => commanderCue(m.id) },
                ]);
              }}
              style={({ pressed }) => [styles.card, styles.row, { opacity: pressed ? 0.88 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={`${m.liste}/${m.numero} ${m.label}`}
              accessibilityState={{ disabled: !live }}
            >
              <View style={styles.bodyWrap}>
                <Text style={styles.label}>
                  {m.liste}/{m.numero} {m.label}
                </Text>
                <Text style={styles.meta}>{live ? R.cueFire : R.commandesInactives}</Text>
              </View>
            </Pressable>
          ))
        )}
      </View>
      <RemoteBarrePlayback disabled={!live} />
      <RemoteDock />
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
  row: { minHeight: 64, justifyContent: 'center' },
  body: { color: rt.secondary, fontSize: 15, lineHeight: 22 },
  bodyWrap: { gap: 4 },
  label: { color: rt.text, fontSize: 16, fontWeight: '800' },
  meta: { color: rt.accent, fontSize: 13, fontWeight: '700' },
});
