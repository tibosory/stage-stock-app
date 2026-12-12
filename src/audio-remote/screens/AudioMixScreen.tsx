import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { TRANCHES_PAGE } from '../adapters/yamaha-dm7/adresses';
import { haVersPercent, panVersPercent, percentVersHa, percentVersPan } from '../adapters/yamaha-dm7/fader';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList, VoieLocale } from '../types';

export default function AudioMixScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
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
    poserOrientationMix('landscape');
    return () => poserOrientationMix('portrait');
  }, []);

  const slice = useMemo(() => {
    const start = page * TRANCHES_PAGE;
    return voies.slice(start, start + TRANCHES_PAGE);
  }, [page, voies]);

  const maxPage = Math.max(0, Math.ceil(voies.length / TRANCHES_PAGE) - 1);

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

  return (
    <AudioSafe>
      <AudioHeader title={A.mix} subtitle={`${session.host} · ${page + 1}/${maxPage + 1}`} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <View style={styles.navRow}>
        <Bouton label={A.precedent} variant="ghost" compact disabled={page <= 0} onPress={() => setPage(p => p - 1)} />
        <Bouton
          label={A.suivant}
          variant="ghost"
          compact
          disabled={page >= maxPage}
          onPress={() => setPage(p => p + 1)}
        />
      </View>
      <ScrollView horizontal contentContainerStyle={styles.strips}>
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
            onPan={p => commanderPanVoie(v.n, percentVersPan(p))}
            onHa={p => commanderHaVoie(v.n, percentVersHa(p))}
            onEq={() => {
              setVoieSel(v.n);
              nav.navigate('AudioEq', { voie: v.n });
            }}
          />
        ))}
      </ScrollView>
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
  onPan,
  onHa,
  onEq,
}: {
  v: VoieLocale;
  sel: boolean;
  perdu: boolean;
  onSel: () => void;
  onFader: (n: number) => void;
  onOn: () => void;
  onCue: () => void;
  onPan: (pct: number) => void;
  onHa: (pct: number) => void;
  onEq: () => void;
}) {
  return (
    <View style={[styles.strip, sel && styles.stripSel]}>
      <View style={styles.colorBar} />
      <Text style={styles.num}>{v.n}</Text>
      <Text style={styles.nom} numberOfLines={1}>
        {v.nom}
      </Text>
      <Pressable onPress={onSel} style={[styles.chip, sel && styles.chipSel]}>
        <Text style={styles.chipTxt}>{A.sel}</Text>
      </Pressable>
      <Pressable onPress={onCue} style={[styles.chip, v.cue && styles.chipCue]}>
        <Text style={styles.chipTxt}>{A.cue}</Text>
      </Pressable>
      <Pressable onPress={onOn} style={[styles.chip, v.on ? styles.chipOn : styles.chipOff]}>
        <Text style={styles.chipTxt}>{v.on ? A.on : A.off}</Text>
      </Pressable>
      <AudioFader
        label={A.haCourt}
        value={haVersPercent(v.ha)}
        echelle="percent"
        vertical={false}
        disabled={perdu}
        onChange={onHa}
      />
      <AudioFader
        label={A.pan}
        value={panVersPercent(v.pan)}
        echelle="percent"
        vertical={false}
        disabled={perdu}
        onChange={onPan}
      />
      <AudioFader label={A.fader} value={v.fader} disabled={perdu} onChange={onFader} />
      <Pressable onPress={onEq} style={styles.chip}>
        <Text style={styles.chipTxt}>{A.eq}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  navRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  strips: { paddingHorizontal: 6, gap: 6, paddingBottom: 8, flexGrow: 1 },
  strip: {
    width: 88,
    backgroundColor: at.strip,
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    padding: 4,
    gap: 4,
    alignItems: 'center',
  },
  stripSel: { borderColor: at.selLit },
  colorBar: { height: 4, alignSelf: 'stretch', backgroundColor: at.fader, borderRadius: 1 },
  num: { color: at.fader, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  nom: { color: at.secondary, fontSize: 10, fontWeight: '700', maxWidth: 80, textAlign: 'center' },
  chip: {
    minHeight: 32,
    minWidth: 72,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: at.slot,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  chipSel: { backgroundColor: 'rgba(61,169,252,0.25)', borderColor: at.selLit },
  chipCue: { backgroundColor: at.dangerSoft, borderColor: at.cueLit },
  chipOn: { backgroundColor: 'rgba(230,194,0,0.28)', borderColor: at.onLit },
  chipOff: { backgroundColor: at.dangerSoft, borderColor: at.danger },
  chipTxt: { color: at.text, fontWeight: '800', fontSize: 11, textTransform: 'uppercase' },
});
