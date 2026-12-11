import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { TRANCHES_PAGE } from '../adapters/yamaha-dm7/adresses';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { AudioFader } from '../components/AudioFader';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioMixScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { session, osc, voies, commanderFaderVoie, commanderOnVoie, commanderPanVoie } = useAudio();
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
          <TextWarn />
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  return (
    <AudioSafe>
      <AudioHeader title={A.mix} subtitle={`${session.host} · page ${page + 1}/${maxPage + 1}`} />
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
          <View key={v.n} style={styles.strip}>
            <Text style={styles.num}>{v.n}</Text>
            <Text style={styles.nom} numberOfLines={1}>
              {v.nom}
            </Text>
            <AudioFader
              label={A.fader}
              value={v.fader}
              disabled={perdu}
              onChange={entier => commanderFaderVoie(v.n, entier)}
            />
            <Pressable
              onPress={() => commanderOnVoie(v.n, !v.on)}
              style={[styles.onBtn, v.on ? styles.onOk : styles.onOff]}
              accessibilityRole="button"
              accessibilityLabel={v.on ? A.on : A.off}
            >
              <Text style={styles.onTxt}>{v.on ? A.on : A.off}</Text>
            </Pressable>
            <Text style={styles.nom}>{A.pan}</Text>
            <View style={styles.panRow}>
              <Bouton
                label="L"
                variant="ghost"
                compact
                disabled={perdu}
                onPress={() => commanderPanVoie(v.n, Math.max(-63, v.pan - 8))}
              />
              <Text style={styles.panVal}>{v.pan}</Text>
              <Bouton
                label="R"
                variant="ghost"
                compact
                disabled={perdu}
                onPress={() => commanderPanVoie(v.n, Math.min(63, v.pan + 8))}
              />
            </View>
            <Bouton label={A.eq} variant="ghost" compact onPress={() => nav.navigate('AudioEq', { voie: v.n })} />
          </View>
        ))}
      </ScrollView>
    </AudioSafe>
  );
}

function TextWarn() {
  return <Text style={{ color: at.warn, fontSize: 15, fontWeight: '700', padding: 16 }}>{A.sessionFermee}</Text>;
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  navRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  strips: { paddingHorizontal: 8, gap: 8, paddingBottom: 16 },
  strip: {
    width: 96,
    backgroundColor: at.card,
    borderWidth: 1,
    borderColor: at.border,
    borderRadius: at.radiusSm,
    padding: 6,
    gap: 6,
    alignItems: 'center',
  },
  num: { color: at.accent, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  nom: { color: at.secondary, fontSize: 11, fontWeight: '700', maxWidth: 84, textAlign: 'center' },
  onBtn: {
    minHeight: 44,
    minWidth: 72,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onOk: { backgroundColor: at.accentSoft, borderColor: at.accent },
  onOff: { backgroundColor: at.dangerSoft, borderColor: at.danger },
  onTxt: { color: at.text, fontWeight: '800', fontSize: 14 },
  panRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  panVal: { color: at.text, fontWeight: '800', fontVariant: ['tabular-nums'], minWidth: 28, textAlign: 'center' },
});
