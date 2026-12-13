import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { haVersPercent, panVersPercent, percentVersHa, percentVersPan } from '../adapters/yamaha-dm7/fader';
import { ConsoleKey } from '../../components/ConsoleKey';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioVuMeter } from '../components/AudioVuMeter';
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
    <View style={[styles.inspector, disp.paysage ? { width: disp.inspectorW } : styles.inspectorBas]}>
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
      <ConsoleKey
        label={A.eq}
        compact={disp.compact}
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
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        style={styles.couchesScroll}
        contentContainerStyle={styles.couches}
        accessibilityLabel={A.couches}
      >
        {couchesMix(voies.length, disp.tranches).map(c => (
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
  onSel: () => void;
  onFader: (n: number) => void;
  onOn: () => void;
  onCue: () => void;
}) {
  const selBtn = (
    <ConsoleKey
      compact={compact}
      flex={keysEnRangee}
      label={A.sel}
      lit={sel}
      litColor={at.selLit}
      onPress={onSel}
    />
  );
  const cueBtn = (
    <ConsoleKey
      compact={compact}
      flex={keysEnRangee}
      label={A.cue}
      lit={v.cue}
      litColor={at.cueLit}
      onPress={onCue}
    />
  );
  const onBtn = (
    <ConsoleKey
      compact={compact}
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
      {keysEnRangee ? (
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
  stripSel: { borderColor: at.selLit },
  colorBar: { height: 4, alignSelf: 'stretch', borderRadius: 1 },
  keyRow: { flexDirection: 'row', gap: 4, alignSelf: 'stretch' },
  keyCell: { flex: 1, minWidth: 0 },
  num: {
    color: at.text,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  nom: { color: at.secondary, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  inspector: {
    flexShrink: 0,
    borderLeftWidth: 1,
    borderLeftColor: at.slot,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
    backgroundColor: at.strip,
  },
  inspectorBas: {
    width: '100%',
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: at.slot,
    maxHeight: 168,
  },
  inspTitle: { color: at.text, fontWeight: '800', fontSize: 13 },
});
