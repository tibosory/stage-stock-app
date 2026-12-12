import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { formaterNumeroScene } from '../adapters/yamaha-dm7/adresses';
import { AudioDock } from '../components/AudioDock';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioScenesScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { session, osc, commanderScene, commanderScenePas } = useAudio();
  const [numero, setNumero] = useState('1');

  if (session.mode === 'idle') {
    return (
      <AudioSafe>
        <AudioHeader title={A.scenes} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{A.sessionFermee}</Text>
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  const n = Number(numero) || 0;

  const confirmer = (valeur: number) => {
    Alert.alert(A.scenes, `${A.sceneConfirm}\n${formaterNumeroScene(valeur)} (liste A)`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: A.rappeler,
        style: 'destructive',
        onPress: () => {
          void commanderScene(valeur);
        },
      },
    ]);
  };

  return (
    <AudioSafe>
      <AudioHeader title={A.scenes} subtitle={session.host} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.hint}>{A.sceneNumero}</Text>
        <TextInput
          value={numero}
          onChangeText={setNumero}
          keyboardType="decimal-pad"
          style={styles.input}
          accessibilityLabel={A.sceneNumero}
        />
        <Text style={styles.preview}>{formaterNumeroScene(n)}</Text>
        <Bouton label={A.rappeler} variant="danger" onPress={() => confirmer(n)} />
        <View style={styles.grid}>
          <Bouton
            label={A.sceneMoins}
            variant="ghost"
            compact
            onPress={() => {
              Alert.alert(A.scenes, A.sceneConfirm, [
                { text: 'Annuler', style: 'cancel' },
                { text: A.sceneMoins, onPress: () => void commanderScenePas(-1) },
              ]);
            }}
          />
          <Bouton
            label={A.scenePlus}
            variant="ghost"
            compact
            onPress={() => {
              Alert.alert(A.scenes, A.sceneConfirm, [
                { text: 'Annuler', style: 'cancel' },
                { text: A.scenePlus, onPress: () => void commanderScenePas(1) },
              ]);
            }}
          />
        </View>
        <View style={styles.grid}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <Bouton key={i} label={`${i}`} variant="ghost" compact onPress={() => confirmer(i)} />
          ))}
        </View>
      </ScrollView>
      <AudioDock />
    </AudioSafe>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  hint: { color: at.secondary, fontSize: 14, fontWeight: '700' },
  input: {
    backgroundColor: at.input,
    borderWidth: 1,
    borderColor: at.borderStrong,
    borderRadius: at.radiusSm,
    color: at.text,
    fontSize: 22,
    fontWeight: '800',
    paddingHorizontal: 12,
    minHeight: at.touchLg,
  },
  preview: { color: at.accent, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
