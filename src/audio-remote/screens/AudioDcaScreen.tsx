import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioCouches } from '../components/AudioCouches';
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
      <AudioCouches
        couches={couchesMix(dcas.length, disp.tranches, A.coucheDca)}
        page={page}
        onPage={setPage}
      />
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
  faderRow: { flex: 1, minHeight: 96, flexDirection: 'row', alignItems: 'stretch', gap: 4 },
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
    flex: 1,
    minHeight: 0,
    alignSelf: 'stretch',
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
