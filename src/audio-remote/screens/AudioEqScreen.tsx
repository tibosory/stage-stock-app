import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { peqFreqVersEntier, peqGainVersEntier, peqQVersEntier } from '../adapters/yamaha-dm7/fader';
import { AudioDock } from '../components/AudioDock';
import { AudioPeqGraphique, AudioPeqMeta } from '../components/AudioPeqGraphique';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { bornerQ, peqDefaut, type BandePeq } from '../lib/peqCourbe';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioEqScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const route = useRoute<RouteProp<AudioStackParamList, 'AudioEq'>>();
  const { session, osc, voieSel, setVoieSel, commanderPeqOn, commanderPeqBande, commanderPeqShelf, commanderPeqBypass } =
    useAudio();
  const voie = route.params?.voie ?? voieSel ?? 1;
  const [on, setOn] = useState(true);
  const [lo, setLo] = useState(false);
  const [hi, setHi] = useState(false);
  const [bypass, setBypass] = useState([false, false, false, false]);
  const [bandes, setBandes] = useState<BandePeq[]>(() => peqDefaut());
  const [active, setActive] = useState(0);
  const perdu = osc.phase === 'perdu';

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

  const b = bandes[active] ?? bandes[0]!;

  function patch(i: number, part: Partial<BandePeq>) {
    setBandes(list => {
      const next = list.map((x, idx) => (idx === i ? { ...x, ...part } : x));
      const nb = next[i]!;
      const bande = i + 1;
      if (part.freqHz != null) commanderPeqBande(voie, bande, 'freq', peqFreqVersEntier(nb.freqHz));
      if (part.gainDb != null) commanderPeqBande(voie, bande, 'gain', peqGainVersEntier(nb.gainDb));
      if (part.q != null) commanderPeqBande(voie, bande, 'q', peqQVersEntier(nb.q));
      return next;
    });
  }

  return (
    <AudioSafe>
      <AudioHeader title={titre} subtitle={session.host} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={styles.row}>
          <Bouton
            label={on ? `${A.peqOn} ${A.on}` : `${A.peqOn} ${A.off}`}
            variant={on ? 'primary' : 'danger'}
            compact
            onPress={() => {
              const next = !on;
              setOn(next);
              commanderPeqOn(voie, next);
            }}
          />
          <Bouton
            label={A.shelfLo}
            variant={lo ? 'primary' : 'ghost'}
            compact
            onPress={() => {
              const next = !lo;
              setLo(next);
              commanderPeqShelf(voie, 'lo', next);
            }}
          />
          <Bouton
            label={A.shelfHi}
            variant={hi ? 'primary' : 'ghost'}
            compact
            onPress={() => {
              const next = !hi;
              setHi(next);
              commanderPeqShelf(voie, 'hi', next);
            }}
          />
        </View>
        <AudioPeqGraphique
          bandes={bandes}
          bandeActive={active}
          onSelectBande={setActive}
          disabled={perdu || !on}
          onChangeBande={patch}
        />
        <AudioPeqMeta bande={b} />
        <View style={styles.row}>
          {bandes.map((_, i) => (
            <Bouton
              key={i}
              label={`${A.bande} ${i + 1}`}
              variant={i === active ? 'primary' : 'ghost'}
              compact
              onPress={() => setActive(i)}
            />
          ))}
        </View>
        <View style={styles.row}>
          <Bouton
            label="Q −"
            variant="ghost"
            compact
            onPress={() => patch(active, { q: bornerQ(b.q / 1.25) })}
          />
          <Bouton
            label="Q +"
            variant="ghost"
            compact
            onPress={() => patch(active, { q: bornerQ(b.q * 1.25) })}
          />
          <Bouton
            label={bypass[active] ? `${A.bypass} ${A.on}` : A.bypass}
            variant={bypass[active] ? 'danger' : 'ghost'}
            compact
            onPress={() => {
              const next = !bypass[active];
              setBypass(list => list.map((x, i) => (i === active ? next : x)));
              commanderPeqBypass(voie, active + 1, next);
            }}
          />
        </View>
        <View style={styles.row}>
          <Bouton
            label={A.precedent}
            variant="ghost"
            compact
            disabled={voie <= 1}
            onPress={() => {
              const n = voie - 1;
              setVoieSel(n);
              nav.setParams({ voie: n });
            }}
          />
          <Bouton
            label={A.suivant}
            variant="ghost"
            compact
            onPress={() => {
              const n = voie + 1;
              setVoieSel(n);
              nav.setParams({ voie: n });
            }}
          />
        </View>
      </ScrollView>
      <AudioDock />
    </AudioSafe>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 12, paddingBottom: 24, gap: 10 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
