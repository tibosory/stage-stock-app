import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { haVersPercent, panVersPercent, percentVersHa, percentVersPan } from '../adapters/yamaha-dm7/fader';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioCouches } from '../components/AudioCouches';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { couchesMix, dispositionMix, vuNiveauLocal } from '../lib/dispositionMix';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList, VoieLocale } from '../types';

export default function AudioMixScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { width, height } = useWindowDimensions();
  const disp = useMemo(() => dispositionMix(width, height), [width, height]);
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
    const start = page * disp.tranches;
    return voies.slice(start, start + disp.tranches);
  }, [disp.tranches, page, voies]);

  const maxPage = Math.max(0, Math.ceil(voies.length / disp.tranches) - 1);

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [maxPage, page]);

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
    <ScrollView
      style={[styles.inspector, disp.paysage ? { width: disp.inspectorW } : styles.inspectorBas]}
      contentContainerStyle={styles.inspectorInner}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.inspTitle} numberOfLines={1}>
        {selected.n} · {selected.nom}
      </Text>
      <AudioFader
        label={A.haCourt}
        value={haVersPercent(selected.ha)}
        echelle="percent"
        vertical={false}
        disabled={perdu}
        onChange={p => commanderHaVoie(selected.n, percentVersHa(p))}
      />
      <AudioFader
        label={A.pan}
        value={panVersPercent(selected.pan)}
        echelle="percent"
        vertical={false}
        disabled={perdu}
        onChange={p => commanderPanVoie(selected.n, percentVersPan(p))}
      />
      <View style={styles.keyRow}>
        <View style={styles.keyCell}>
          <ConsoleKey
            label={A.eq}
            compact={disp.compact}
            flex
            onPress={() => {
              setVoieSel(selected.n);
              nav.navigate('AudioEq', { voie: selected.n });
            }}
          />
        </View>
        <View style={styles.keyCell}>
          <ConsoleKey
            label={A.monitor}
            compact={disp.compact}
            flex
            onPress={() => nav.navigate('AudioMonitor')}
          />
        </View>
      </View>
    </ScrollView>
  ) : null;

  return (
    <AudioSafe>
      <AudioHeader compact title={A.mix} subtitle={`${session.host} · ${page + 1}/${maxPage + 1}`} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <AudioCouches
        couches={couchesMix(voies.length, disp.tranches, A.coucheCh)}
        page={page}
        onPage={setPage}
      />
      <View style={[styles.deck, !disp.paysage && styles.deckPortrait]}>
        <View style={styles.strips}>
          {slice.map(v => (
            <VoieStrip
              key={v.n}
              v={v}
              width={disp.stripW}
              sel={voieSel === v.n}
              perdu={perdu}
              compact={disp.compact}
              keysEnRangee={disp.keysEnRangee}
              keysUneRangee={disp.keysUneRangee}
              faderMinH={disp.faderMinH}
              onSel={() => setVoieSel(v.n)}
              onFader={entier => commanderFaderVoie(v.n, entier)}
              onOn={() => commanderOnVoie(v.n, !v.on)}
              onCue={() => commanderCueVoie(v.n, !v.cue)}
            />
          ))}
        </View>
        {inspector}
      </View>
      <AudioDock />
    </AudioSafe>
  );
}

function VoieStrip({
  v,
  width,
  sel,
  perdu,
  compact,
  keysEnRangee,
  keysUneRangee,
  faderMinH,
  onSel,
  onFader,
  onOn,
  onCue,
}: {
  v: VoieLocale;
  width: number;
  sel: boolean;
  perdu: boolean;
  compact: boolean;
  keysEnRangee: boolean;
  keysUneRangee: boolean;
  faderMinH: number;
  onSel: () => void;
  onFader: (n: number) => void;
  onOn: () => void;
  onCue: () => void;
}) {
  const selBtn = (
    <ConsoleKey
      compact
      flex={keysEnRangee}
      label={A.sel}
      lit={sel}
      litColor={at.selLit}
      onPress={onSel}
    />
  );
  const cueBtn = (
    <ConsoleKey
      compact
      flex={keysEnRangee}
      label={A.cue}
      lit={v.cue}
      litColor={at.cueLit}
      onPress={onCue}
    />
  );
  const onBtn = (
    <ConsoleKey
      compact
      flex={keysUneRangee || keysEnRangee}
      label={v.on ? A.on : A.off}
      lit={v.on}
      litColor={at.onLit}
      variant={v.on ? 'go' : 'stop'}
      onPress={onOn}
    />
  );
  return (
    <View style={[styles.strip, { width }, sel && styles.stripSel]}>
      <View style={[styles.colorBar, { backgroundColor: sel ? at.selLit : at.faderFill }]} />
      {keysUneRangee ? (
        <View style={styles.keyRow}>
          <View style={styles.keyCell}>{selBtn}</View>
          <View style={styles.keyCell}>{cueBtn}</View>
          <View style={styles.keyCell}>{onBtn}</View>
        </View>
      ) : keysEnRangee ? (
        <>
          <View style={styles.keyRow}>
            <View style={styles.keyCell}>{selBtn}</View>
            <View style={styles.keyCell}>{cueBtn}</View>
          </View>
          {onBtn}
        </>
      ) : (
        <>
          {selBtn}
          {cueBtn}
          {onBtn}
        </>
      )}
      <View style={[styles.faderRow, { minHeight: faderMinH }]}>
        <AudioFader
          label={A.fader}
          value={v.fader}
          vu={vuNiveauLocal(v.fader, v.on)}
          gros
          disabled={perdu}
          onChange={onFader}
        />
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
  faderRow: { flex: 1, minHeight: 96, flexDirection: 'row', alignItems: 'stretch', gap: 4 },
  deck: { flex: 1, minHeight: 0, flexDirection: 'row' },
  deckPortrait: { flexDirection: 'column' },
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
    overflow: 'visible',
  },
  stripSel: { borderColor: at.selLit },
  colorBar: { height: 4, alignSelf: 'stretch', borderRadius: 1 },
  keyRow: { flexDirection: 'row', gap: 4, alignSelf: 'stretch', flexGrow: 0, flexShrink: 0 },
  keyCell: { flex: 1, minWidth: 0 },
  num: {
    color: at.text,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    flexGrow: 0,
    flexShrink: 0,
  },
  nom: {
    color: at.secondary,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    flexGrow: 0,
    flexShrink: 0,
  },
  inspector: {
    flexShrink: 0,
    flexGrow: 0,
    borderLeftWidth: 1,
    borderLeftColor: at.slot,
    backgroundColor: at.strip,
  },
  inspectorInner: { paddingHorizontal: 10, paddingVertical: 8, gap: 10 },
  inspectorBas: {
    width: '100%',
    maxHeight: 108,
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: at.slot,
  },
  inspTitle: { color: at.text, fontWeight: '800', fontSize: 13 },
});
