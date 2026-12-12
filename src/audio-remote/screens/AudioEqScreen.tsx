import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { peqFreqVersEntier, peqGainVersEntier, peqQVersEntier } from '../adapters/yamaha-dm7/fader';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioDock } from '../components/AudioDock';
import { AudioPeqGraphique, AudioPeqMeta } from '../components/AudioPeqGraphique';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import {
  bornerFreq,
  bornerGain,
  bornerOrdre,
  bornerQ,
  etatPeqDefaut,
  ORDRES_COUPE,
  penteDbParOct,
  type BandePeq,
  type PeqCible,
  type PeqEtat,
} from '../lib/peqCourbe';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioEqScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const route = useRoute<RouteProp<AudioStackParamList, 'AudioEq'>>();
  const { session, osc, voieSel, setVoieSel, commanderPeqOn, commanderPeqBande, commanderPeqShelf, commanderPeqBypass } =
    useAudio();
  const voie = route.params?.voie ?? voieSel ?? 1;
  const [on, setOn] = useState(true);
  const [etat, setEtat] = useState<PeqEtat>(() => etatPeqDefaut());
  const [cible, setCible] = useState<PeqCible>({ kind: 'bande', index: 1 });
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

  function patchBande(i: number, part: Partial<BandePeq>) {
    setEtat(prev => {
      const bandes = prev.bandes.map((x, idx) => (idx === i ? { ...x, ...part } : x));
      const nb = bandes[i]!;
      const bande = i + 1;
      if (part.freqHz != null) commanderPeqBande(voie, bande, 'freq', peqFreqVersEntier(nb.freqHz));
      if (part.gainDb != null) commanderPeqBande(voie, bande, 'gain', peqGainVersEntier(nb.gainDb));
      if (part.q != null) commanderPeqBande(voie, bande, 'q', peqQVersEntier(nb.q));
      return { ...prev, bandes };
    });
  }

  function patchCoupe(kind: 'hpf' | 'lpf', freqHz: number, activer?: boolean) {
    setEtat(prev => ({
      ...prev,
      [kind]: {
        ...prev[kind],
        freqHz: bornerFreq(freqHz),
        on: activer === undefined ? prev[kind].on : activer,
      },
    }));
  }

  const bande = cible.kind === 'bande' ? etat.bandes[cible.index] : null;

  return (
    <AudioSafe>
      <AudioHeader compact title={titre} subtitle={session.host} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.hint}>{A.eqHint}</Text>
        <View style={styles.row}>
          <ConsoleKey
            flex
            label={`${A.peqOn} ${on ? A.on : A.off}`}
            lit={on}
            litColor={at.onLit}
            variant={on ? 'go' : 'stop'}
            onPress={() => {
              const next = !on;
              setOn(next);
              commanderPeqOn(voie, next);
            }}
          />
          <ConsoleKey
            flex
            label={A.coupeBas}
            lit={etat.hpf.on}
            litColor={at.onLit}
            onPress={() => {
              const next = !etat.hpf.on;
              setEtat(e => ({ ...e, hpf: { ...e.hpf, on: next } }));
              setCible({ kind: 'hpf' });
            }}
          />
          <ConsoleKey
            flex
            label={A.coupeHaut}
            lit={etat.lpf.on}
            litColor={at.selLit}
            onPress={() => {
              const next = !etat.lpf.on;
              setEtat(e => ({ ...e, lpf: { ...e.lpf, on: next } }));
              setCible({ kind: 'lpf' });
            }}
          />
        </View>
        <View style={styles.row}>
          <ConsoleKey
            flex
            label={A.shelfLo}
            lit={etat.shelfLo}
            litColor={at.onLit}
            onPress={() => {
              const next = !etat.shelfLo;
              setEtat(e => ({ ...e, shelfLo: next }));
              commanderPeqShelf(voie, 'lo', next);
              setCible({ kind: 'bande', index: 0 });
            }}
          />
          <ConsoleKey
            flex
            label={A.shelfHi}
            lit={etat.shelfHi}
            litColor={at.selLit}
            onPress={() => {
              const next = !etat.shelfHi;
              setEtat(e => ({ ...e, shelfHi: next }));
              commanderPeqShelf(voie, 'hi', next);
              setCible({ kind: 'bande', index: etat.bandes.length - 1 });
            }}
          />
        </View>
        <AudioPeqGraphique
          etat={etat}
          cible={cible}
          onSelect={setCible}
          disabled={perdu || !on}
          onChangeBande={patchBande}
          onChangeCoupe={patchCoupe}
        />
        <AudioPeqMeta etat={etat} cible={cible} />
        <View style={styles.row}>
          {etat.bandes.map((_, i) => (
            <ConsoleKey
              key={i}
              flex
              label={`${A.bande} ${i + 1}`}
              lit={cible.kind === 'bande' && cible.index === i}
              litColor={at.selLit}
              onPress={() => setCible({ kind: 'bande', index: i })}
            />
          ))}
        </View>
        {cible.kind === 'hpf' || cible.kind === 'lpf' ? (
          <View style={styles.row}>
            {ORDRES_COUPE.map(o => (
              <ConsoleKey
                key={o}
                flex
                label={`${penteDbParOct(o)} dB`}
                lit={etat[cible.kind].ordre === o}
                litColor={at.onLit}
                onPress={() =>
                  setEtat(e => ({
                    ...e,
                    [cible.kind]: { ...e[cible.kind], ordre: bornerOrdre(o), on: true },
                  }))
                }
              />
            ))}
          </View>
        ) : (
          <View style={styles.row}>
            <ConsoleKey
              flex
              label="Q −"
              onPress={() => bande && patchBande(cible.index, { q: bornerQ(bande.q / 1.25) })}
            />
            <ConsoleKey
              flex
              label="Q +"
              onPress={() => bande && patchBande(cible.index, { q: bornerQ(bande.q * 1.25) })}
            />
            <ConsoleKey
              flex
              label={etat.bypass[cible.index] ? `${A.bypass} ${A.on}` : A.bypass}
              lit={etat.bypass[cible.index]}
              litColor={at.cueLit}
              variant={etat.bypass[cible.index] ? 'stop' : 'neutral'}
              onPress={() => {
                const next = !etat.bypass[cible.index];
                setEtat(e => ({ ...e, bypass: e.bypass.map((x, i) => (i === cible.index ? next : x)) }));
                commanderPeqBypass(voie, cible.index + 1, next);
              }}
            />
          </View>
        )}
        <View style={styles.row}>
          <ConsoleKey
            flex
            label="Freq −"
            onPress={() => {
              if (cible.kind === 'hpf' || cible.kind === 'lpf') {
                patchCoupe(cible.kind, etat[cible.kind].freqHz / 1.15, true);
              } else if (bande) {
                patchBande(cible.index, { freqHz: bornerFreq(bande.freqHz / 1.15) });
              }
            }}
          />
          <ConsoleKey
            flex
            label="Freq +"
            onPress={() => {
              if (cible.kind === 'hpf' || cible.kind === 'lpf') {
                patchCoupe(cible.kind, etat[cible.kind].freqHz * 1.15, true);
              } else if (bande) {
                patchBande(cible.index, { freqHz: bornerFreq(bande.freqHz * 1.15) });
              }
            }}
          />
          {cible.kind === 'bande' ? (
            <>
              <ConsoleKey
                flex
                label="Gain −"
                onPress={() => bande && patchBande(cible.index, { gainDb: bornerGain(bande.gainDb - 0.5) })}
              />
              <ConsoleKey
                flex
                label="Gain +"
                onPress={() => bande && patchBande(cible.index, { gainDb: bornerGain(bande.gainDb + 0.5) })}
              />
            </>
          ) : null}
        </View>
        <View style={styles.row}>
          <ConsoleKey
            flex
            label={A.precedent}
            disabled={voie <= 1}
            onPress={() => {
              const n = voie - 1;
              setVoieSel(n);
              nav.setParams({ voie: n });
            }}
          />
          <ConsoleKey
            flex
            label={A.suivant}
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
  hint: { color: at.secondary, fontSize: 12, lineHeight: 16, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
