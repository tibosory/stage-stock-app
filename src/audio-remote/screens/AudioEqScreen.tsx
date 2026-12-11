import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { PEQ_BANDS_INCH } from '../adapters/yamaha-dm7/adresses';
import { peqFreqVersEntier, peqGainVersEntier, peqQVersEntier } from '../adapters/yamaha-dm7/fader';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

type Bande = { freqHz: number; gainDb: number; q: number };

const DEFAUT: Bande = { freqHz: 1000, gainDb: 0, q: 1.4 };

export default function AudioEqScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const route = useRoute<RouteProp<AudioStackParamList, 'AudioEq'>>();
  const voie = route.params?.voie ?? 1;
  const { session, osc, commanderPeqOn, commanderPeqBande } = useAudio();
  const [on, setOn] = useState(true);
  const [bandes, setBandes] = useState<Bande[]>(() => Array.from({ length: PEQ_BANDS_INCH }, () => ({ ...DEFAUT })));

  const titre = useMemo(() => `${A.eq} · voie ${voie}`, [voie]);

  if (session.mode === 'idle') {
    return (
      <AudioSafe>
        <AudioHeader title={A.eq} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{A.sessionFermee}</Text>
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  return (
    <AudioSafe>
      <AudioHeader title={titre} subtitle={session.host} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <ScrollView contentContainerStyle={styles.pad}>
        <Bouton
          label={on ? `${A.peqOn} ${A.on}` : `${A.peqOn} ${A.off}`}
          variant={on ? 'primary' : 'danger'}
          onPress={() => {
            const next = !on;
            setOn(next);
            commanderPeqOn(voie, next);
          }}
        />
        {bandes.map((b, i) => {
          const bande = i + 1;
          return (
            <View key={bande} style={styles.card}>
              <Text style={styles.titreBande}>
                {A.bande} {bande}
              </Text>
              <Ligne
                k={`${A.freq} ${b.freqHz.toFixed(0)} Hz`}
                moins={() => patch(i, { freqHz: Math.max(20, b.freqHz / 1.4) })}
                plus={() => patch(i, { freqHz: Math.min(20000, b.freqHz * 1.4) })}
              />
              <Ligne
                k={`${A.fader.replace('Fader', 'Gain')} ${b.gainDb.toFixed(1)} dB`}
                moins={() => patch(i, { gainDb: Math.max(-18, b.gainDb - 1.5) })}
                plus={() => patch(i, { gainDb: Math.min(18, b.gainDb + 1.5) })}
              />
              <Ligne
                k={`${A.q} ${b.q.toFixed(2)}`}
                moins={() => patch(i, { q: Math.max(0.1, b.q / 1.3) })}
                plus={() => patch(i, { q: Math.min(16, b.q * 1.3) })}
              />
            </View>
          );
        })}
      </ScrollView>
    </AudioSafe>
  );

  function patch(i: number, part: Partial<Bande>) {
    setBandes(list => {
      const next = list.map((b, idx) => (idx === i ? { ...b, ...part } : b));
      const b = next[i]!;
      const bande = i + 1;
      if (part.freqHz != null) commanderPeqBande(voie, bande, 'freq', peqFreqVersEntier(b.freqHz));
      if (part.gainDb != null) commanderPeqBande(voie, bande, 'gain', peqGainVersEntier(b.gainDb));
      if (part.q != null) commanderPeqBande(voie, bande, 'q', peqQVersEntier(b.q));
      return next;
    });
  }
}

function Ligne({ k, moins, plus }: { k: string; moins: () => void; plus: () => void }) {
  return (
    <View style={styles.ligne}>
      <Bouton label="−" variant="ghost" compact onPress={moins} />
      <Text style={styles.val}>{k}</Text>
      <Bouton label="+" variant="ghost" compact onPress={plus} />
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  card: {
    backgroundColor: at.card,
    borderWidth: 1,
    borderColor: at.border,
    borderRadius: at.radius,
    padding: 12,
    gap: 8,
  },
  titreBande: { color: at.accent, fontWeight: '800', fontSize: 16 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  val: { color: at.text, flex: 1, fontWeight: '700', fontVariant: ['tabular-nums'], textAlign: 'center' },
});
