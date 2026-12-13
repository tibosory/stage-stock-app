import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { haVersPercent, panVersPercent, percentVersHa, percentVersPan } from '../adapters/yamaha-dm7/fader';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioVuMeter } from '../components/AudioVuMeter';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { tranchesParPage, vuNiveauLocal } from '../lib/mixLayout';
import { at } from '../theme';
import type { AudioStackParamList, VoieLocale } from '../types';

export default function AudioMixScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { width, height } = useWindowDimensions();
  const paysage = width > height;
  const parPage = tranchesParPage(paysage);
  const {
    session,
    osc,
    voies,
    voieSel,
    setVoieSel,
    commanderFaderVoie,
    commanderOnVoie,
    commanderPanVoie,
    commanderHaVoie,
    commanderCueVoie,
  } = useAudio();
  const [page, setPage] = useState(0);
  const perdu = osc.phase === 'perdu';

  useEffect(() => {
    poserOrientationMix('sensor');
    return () => poserOrientationMix('portrait');
  }, []);

  const slice = useMemo(() => {
    const start = page * parPage;
    return voies.slice(start, start + parPage);
  }, [page, parPage, voies]);

  const maxPage = Math.max(0, Math.ceil(voies.length / parPage) - 1);

  useEffect(() => {
    setPage(p => Math.min(p, maxPage));
  }, [maxPage]);

  if (session.mode === 'idle') {
    return (
      <AudioSafe>
        <AudioHeader title={A.mix} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{A.sessionFermee}</Text>
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  const selected = voies.find(v => v.n === voieSel) ?? slice[0] ?? null;

  const inspector = selected ? (
    <View style={[styles.inspector, paysage ? styles.inspectorPaysage : styles.inspectorPortrait]}>
      <Text style={styles.inspTitle} numberOfLines={1}>
        {selected.n} · {selected.nom}
      </Text>
      <AudioFader
        label={A.haCourt}
        value={haVersPercent(selected.ha)}
        echelle="percent"
        vertical={false}
        gros
        disabled={perdu}
        onChange={p => commanderHaVoie(selected.n, percentVersHa(p))}
      />
      <AudioFader
        label={A.pan}
        value={panVersPercent(selected.pan)}
        echelle="percent"
        vertical={false}
        gros
        disabled={perdu}
        onChange={p => commanderPanVoie(selected.n, percentVersPan(p))}
      />
      <ConsoleKey
        gros
        label={A.eq}
        onPress={() => {
          setVoieSel(selected.n);
          nav.navigate('AudioEq', { voie: selected.n });
        }}
      />
    </View>
  ) : null;

  return (
    <AudioSafe>
      <AudioHeader compact title={A.mix} subtitle={`${session.host} · ${page + 1}/${maxPage + 1}`} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <View style={styles.navRow}>
        <ConsoleKey gros flex label={A.precedent} disabled={page <= 0} onPress={() => setPage(p => p - 1)} />
        <ConsoleKey gros flex label={A.suivant} disabled={page >= maxPage} onPress={() => setPage(p => p + 1)} />
      </View>
      <View style={[styles.deck, paysage ? styles.deckPaysage : styles.deckPortrait]}>
        <ScrollView
          horizontal
          style={styles.stripScroll}
          contentContainerStyle={styles.strips}
        >
          {slice.map(v => (
            <VoieStrip
              key={v.n}
              v={v}
              sel={voieSel === v.n}
              perdu={perdu}
              onSel={() => setVoieSel(v.n)}
              onFader={entier => commanderFaderVoie(v.n, entier)}
              onOn={() => commanderOnVoie(v.n, !v.on)}
              onCue={() => commanderCueVoie(v.n, !v.cue)}
            />
          ))}
        </ScrollView>
        {inspector}
      </View>
      <AudioDock />
    </AudioSafe>
  );
}

function VoieStrip({
  v,
  sel,
  perdu,
  onSel,
  onFader,
  onOn,
  onCue,
}: {
  v: VoieLocale;
  sel: boolean;
  perdu: boolean;
  onSel: () => void;
  onFader: (n: number) => void;
  onOn: () => void;
  onCue: () => void;
}) {
  return (
    <View style={[styles.strip, sel && styles.stripSel]}>
      <View style={[styles.colorBar, { backgroundColor: sel ? at.selLit : at.faderFill }]} />
      <ConsoleKey gros label={A.sel} lit={sel} litColor={at.selLit} onPress={onSel} />
      <ConsoleKey gros label={A.cue} lit={v.cue} litColor={at.cueLit} onPress={onCue} />
      <ConsoleKey
        gros
        label={v.on ? A.on : A.off}
        lit={v.on}
        litColor={at.onLit}
        variant={v.on ? 'go' : 'stop'}
        onPress={onOn}
      />
      <View style={styles.faderRow}>
        <AudioVuMeter niveau={vuNiveauLocal(v.fader, v.on)} />
        <AudioFader label={A.fader} value={v.fader} disabled={perdu} onChange={onFader} />
      </View>
      <Text style={styles.num}>{v.n}</Text>
      <Text style={styles.nom} numberOfLines={1}>
        {v.nom}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  navRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, marginBottom: 6 },
  deck: { flex: 1, minHeight: 0 },
  deckPaysage: { flexDirection: 'row' },
  deckPortrait: { flexDirection: 'column' },
  stripScroll: { flex: 1, minHeight: 0 },
  strips: {
    paddingHorizontal: 6,
    gap: 8,
    paddingBottom: 8,
    flexGrow: 1,
    alignItems: 'stretch',
  },
  strip: {
    width: 108,
    alignSelf: 'stretch',
    backgroundColor: at.strip,
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 6,
    alignItems: 'stretch',
  },
  stripSel: { borderColor: at.selLit },
  colorBar: { height: 4, alignSelf: 'stretch', borderRadius: 1 },
  faderRow: { flex: 1, minHeight: 160, flexDirection: 'row', alignItems: 'stretch', gap: 4 },
  num: { color: at.text, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center' },
  nom: { color: at.secondary, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  inspector: {
    gap: 10,
    backgroundColor: at.strip,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  inspectorPaysage: {
    width: 200,
    flexShrink: 0,
    borderLeftWidth: 1,
    borderLeftColor: at.slot,
  },
  inspectorPortrait: {
    borderTopWidth: 1,
    borderTopColor: at.slot,
    flexGrow: 0,
  },
  inspTitle: { color: at.text, fontWeight: '800', fontSize: 15 },
});
