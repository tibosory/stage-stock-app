import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioCouches } from '../components/AudioCouches';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioTranche } from '../components/AudioTranche';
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
            faderMinH={disp.faderMinH}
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
  faderMinH,
  onFader,
  onOn,
}: {
  d: DcaLocal;
  width: number;
  perdu: boolean;
  compact: boolean;
  faderMinH: number;
  onFader: (n: number) => void;
  onOn: () => void;
}) {
  return (
    <AudioTranche
      width={width}
      hauteur={faderMinH}
      n={d.n}
      nom={d.nom}
      keys={
        <ConsoleKey
          compact={compact}
          flex
          label={d.on ? A.on : A.off}
          lit={d.on}
          litColor={at.onLit}
          variant={d.on ? 'go' : 'stop'}
          onPress={onOn}
        />
      }
    >
      <AudioFader
        nu
        gros
        label={A.fader}
        value={d.fader}
        vu={vuNiveauLocal(d.fader, d.on)}
        disabled={perdu}
        onChange={onFader}
      />
    </AudioTranche>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  strips: {
    flex: 1,
    minHeight: 180,
    minWidth: 0,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'stretch',
    paddingHorizontal: 6,
    paddingBottom: 4,
    gap: 4,
  },
});
