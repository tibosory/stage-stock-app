import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioDcaScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { session, osc, dcas, commanderFaderDca, commanderOnDca } = useAudio();

  if (session.mode === 'idle') {
    return (
      <AudioSafe>
        <AudioHeader title={A.dca} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{A.sessionFermee}</Text>
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  return (
    <AudioSafe>
      <AudioHeader title={A.dca} subtitle={session.host} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <ScrollView horizontal style={styles.stripScroll} contentContainerStyle={styles.strips}>
        {dcas.map(d => (
          <View key={d.n} style={styles.strip}>
            <Text style={styles.num}>{d.n}</Text>
            <Text style={styles.nom}>{d.nom}</Text>
            <AudioFader label={A.fader} value={d.fader} onChange={v => commanderFaderDca(d.n, v)} />
            <ConsoleKey
              label={d.on ? A.on : A.off}
              lit={d.on}
              litColor={at.onLit}
              variant={d.on ? 'go' : 'stop'}
              onPress={() => commanderOnDca(d.n, !d.on)}
            />
          </View>
        ))}
      </ScrollView>
      <AudioDock />
    </AudioSafe>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  stripScroll: { flex: 1, minHeight: 0 },
  strips: { paddingHorizontal: 8, gap: 8, paddingBottom: 8, flexGrow: 1, alignItems: 'stretch' },
  strip: {
    width: 80,
    backgroundColor: at.strip,
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
    alignItems: 'center',
  },
  num: { color: at.accent, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  nom: { color: at.secondary, fontSize: 11, fontWeight: '700' },
});
