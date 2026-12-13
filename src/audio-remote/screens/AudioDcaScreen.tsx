import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioVuMeter } from '../components/AudioVuMeter';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { couchesMix, dispositionMix, vuNiveauLocal } from '../lib/dispositionMix';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList, DcaLocal } from '../types';

export default function AudioDcaScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { width, height } = useWindowDimensions();
  const disp = useMemo(() => dispositionMix(width, height), [width, height]);
  const { session, osc, dcas, commanderFaderDca, commanderOnDca } = useAudio();
  const [page, setPage] = useState(0);
  const perdu = osc.phase === 'perdu';

  useEffect(() => {
    poserOrientationMix('sensor');
    return () => poserOrientationMix('portrait');
  }, []);

  const slice = useMemo(() => {
    const start = page * disp.tranches;
    return dcas.slice(start, start + disp.tranches);
  }, [dcas, disp.tranches, page]);

  const maxPage = Math.max(0, Math.ceil(dcas.length / disp.tranches) - 1);

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [maxPage, page]);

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
      <AudioHeader compact title={A.dca} subtitle={`${session.host} · ${page + 1}/${maxPage + 1}`} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        style={styles.couchesScroll}
        contentContainerStyle={styles.couches}
        accessibilityLabel={A.couches}
      >
        {couchesMix(dcas.length, disp.tranches).map(c => (
          <Pressable
            key={c.page}
            onPress={() => setPage(c.page)}
            style={[styles.couche, page === c.page && styles.coucheOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: page === c.page }}
            accessibilityLabel={`${A.couches} ${c.libelle}`}
          >
            <Text style={[styles.coucheTxt, page === c.page && styles.coucheTxtOn]}>{c.libelle}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.strips}>
        {slice.map(d => (
          <DcaStrip
            key={d.n}
            d={d}
            width={disp.stripW}
            perdu={perdu}
            compact={disp.compact}
            onFader={v => commanderFaderDca(d.n, v)}
            onOn={() => commanderOnDca(d.n, !d.on)}
          />
        ))}
      </View>
      <AudioDock />
    </AudioSafe>
  );
}

function DcaStrip({
  d,
  width,
  perdu,
  compact,
  onFader,
  onOn,
}: {
  d: DcaLocal;
  width: number;
  perdu: boolean;
  compact: boolean;
  onFader: (n: number) => void;
  onOn: () => void;
}) {
  return (
    <View style={[styles.strip, { width }]}>
      <View style={[styles.colorBar, { backgroundColor: d.on ? at.faderFill : at.slot }]} />
      <ConsoleKey
        compact={compact}
        label={d.on ? A.on : A.off}
        lit={d.on}
        litColor={at.onLit}
        variant={d.on ? 'go' : 'stop'}
        onPress={onOn}
      />
      <View style={styles.faderRow}>
        <AudioVuMeter niveau={vuNiveauLocal(d.fader, d.on)} />
        <AudioFader label={A.fader} value={d.fader} disabled={perdu} onChange={onFader} />
      </View>
      <Text style={styles.num}>{d.n}</Text>
      <Text style={styles.nom} numberOfLines={1}>
        {d.nom}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  couchesScroll: { flexGrow: 0, flexShrink: 0, maxHeight: 44 },
  couches: { gap: 6, paddingHorizontal: 10, paddingVertical: 4, alignItems: 'center' },
  couche: {
    minHeight: 36,
    minWidth: 56,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: at.slot,
    backgroundColor: at.strip,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coucheOn: { borderColor: at.selLit, backgroundColor: '#1a2430' },
  coucheTxt: { color: at.secondary, fontWeight: '800', fontSize: 13, fontVariant: ['tabular-nums'] },
  coucheTxtOn: { color: at.text },
  faderRow: { flex: 1, minHeight: 120, flexDirection: 'row', alignItems: 'stretch', gap: 4 },
  strips: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'stretch',
    paddingHorizontal: 6,
    paddingBottom: 4,
    gap: 6,
  },
  strip: {
    flexGrow: 0,
    flexShrink: 0,
    height: '100%',
    backgroundColor: at.strip,
    borderWidth: 1,
    borderColor: at.slot,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 4,
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  colorBar: { height: 4, alignSelf: 'stretch', borderRadius: 1 },
  num: {
    color: at.text,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  nom: { color: at.secondary, fontSize: 10, fontWeight: '700', textAlign: 'center' },
});
