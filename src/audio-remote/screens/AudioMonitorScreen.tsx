import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { MIX_MAX } from '../adapters/yamaha-dm7/adresses';
import { FADER_INF, panVersPercent, percentVersPan } from '../adapters/yamaha-dm7/fader';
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
import type { AudioStackParamList, VoieLocale } from '../types';

export default function AudioMonitorScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { width, height } = useWindowDimensions();
  const disp = useMemo(() => dispositionMix(width, height), [width, height]);
  const {
    session,
    osc,
    voies,
    mixs,
    busMonitor,
    setBusMonitor,
    voieSel,
    setVoieSel,
    commanderDepart,
    commanderDepartOn,
    commanderDepartPre,
    commanderDepartPan,
    commanderFaderMix,
    commanderOnMix,
  } = useAudio();
  const [page, setPage] = useState(0);
  const [departs, setDeparts] = useState<Record<string, number>>({});
  const [ons, setOns] = useState<Record<string, boolean>>({});
  const [pres, setPres] = useState<Record<string, boolean>>({});
  const [pans, setPans] = useState<Record<string, number>>({});
  const [pageMix, setPageMix] = useState(0);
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

  const bus = mixs.find(m => m.n === busMonitor) ?? mixs[0];
  const paysage = disp.paysage;
  const mixCouches = couchesMix(MIX_MAX, 8, A.coucheMix);
  const mixSlice = mixs.slice(pageMix * 8, pageMix * 8 + 8);

  if (session.mode === 'idle') {
    return (
      <AudioSafe>
        <AudioHeader title={A.monitor} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{A.sessionFermee}</Text>
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  const key = (voie: number) => `${voie}:${busMonitor}`;
  const selected = voies.find(v => v.n === voieSel) ?? slice[0] ?? null;
  const selK = selected ? key(selected.n) : '';

  const inspector = selected && bus ? (
    <ScrollView
      style={[styles.inspector, paysage ? { width: disp.inspectorW } : styles.inspectorBas]}
      contentContainerStyle={styles.inspectorInner}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.inspTitle} numberOfLines={1}>
        MIX {bus.n} · {selected.n} {selected.nom}
      </Text>
      <AudioFader
        label={`${A.niveauBus} ${bus.n}`}
        value={bus.fader}
        vertical={false}
        disabled={perdu}
        onChange={v => commanderFaderMix(bus.n, v)}
      />
      <AudioFader
        label={A.panMix}
        value={panVersPercent(pans[selK] ?? 0)}
        echelle="percent"
        vertical={false}
        disabled={perdu}
        onChange={p => {
          const pan = percentVersPan(p);
          setPans(s => ({ ...s, [selK]: pan }));
          commanderDepartPan(selected.n, busMonitor, pan);
        }}
      />
      <View style={styles.keyRow}>
        <View style={styles.keyCell}>
          <ConsoleKey
            compact={disp.compact}
            flex
            label={bus.on ? A.on : A.off}
            lit={bus.on}
            litColor={at.onLit}
            variant={bus.on ? 'go' : 'stop'}
            onPress={() => commanderOnMix(bus.n, !bus.on)}
          />
        </View>
        <View style={styles.keyCell}>
          <ConsoleKey
            compact={disp.compact}
            flex
            label={A.eq}
            onPress={() => {
              setVoieSel(selected.n);
              nav.navigate('AudioEq', { voie: selected.n });
            }}
          />
        </View>
      </View>
    </ScrollView>
  ) : null;

  return (
    <AudioSafe>
      <AudioHeader compact title={A.monitor} subtitle={`${session.host} · MIX ${busMonitor}`} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      {disp.compact ? null : <Text style={styles.hint}>{A.sendsOnFader}</Text>}
      <AudioCouches
        couches={mixCouches}
        page={pageMix}
        onPage={n => {
          setPageMix(n);
          setBusMonitor(n * 8 + 1);
        }}
      />
      <View style={styles.mixKeys}>
        {mixSlice.map(m => (
          <Pressable
            key={m.n}
            onPress={() => setBusMonitor(m.n)}
            style={[styles.mixKey, m.n === busMonitor && styles.mixKeyOn]}
            accessibilityRole="button"
            accessibilityLabel={`Mix ${m.n}`}
            accessibilityState={{ selected: m.n === busMonitor }}
          >
            <Text style={[styles.mixKeyTxt, m.n === busMonitor && styles.mixKeyTxtOn]}>{m.n}</Text>
          </Pressable>
        ))}
      </View>
      <AudioCouches
        couches={couchesMix(voies.length, disp.tranches, A.coucheCh)}
        page={page}
        onPage={setPage}
      />
      <View style={[styles.deck, !paysage && styles.deckPortrait]}>
        <View style={styles.strips}>
          {slice.map(v => {
            const k = key(v.n);
            const niv = departs[k] ?? FADER_INF;
            const on = ons[k] ?? true;
            const pre = pres[k] ?? false;
            return (
              <SendStrip
                key={v.n}
                v={v}
                width={disp.stripW}
                sel={voieSel === v.n}
                perdu={perdu}
                compact={disp.compact}
                keysEnRangee={disp.keysEnRangee}
                keysUneRangee={disp.keysUneRangee}
                faderMinH={disp.faderMinH}
                niveau={niv}
                on={on}
                pre={pre}
                onSel={() => setVoieSel(v.n)}
                onFader={entier => {
                  setDeparts(s => ({ ...s, [k]: entier }));
                  commanderDepart(v.n, busMonitor, entier);
                }}
                onOn={() => {
                  const next = !on;
                  setOns(s => ({ ...s, [k]: next }));
                  commanderDepartOn(v.n, busMonitor, next);
                }}
                onPre={() => {
                  const next = !pre;
                  setPres(s => ({ ...s, [k]: next }));
                  commanderDepartPre(v.n, busMonitor, next);
                }}
              />
            );
          })}
        </View>
        {inspector}
      </View>
      <AudioDock />
    </AudioSafe>
  );
}

function SendStrip({
  v,
  width,
  sel,
  perdu,
  compact,
  keysEnRangee,
  keysUneRangee,
  faderMinH,
  niveau,
  on,
  pre,
  onSel,
  onFader,
  onOn,
  onPre,
}: {
  v: VoieLocale;
  width: number;
  sel: boolean;
  perdu: boolean;
  compact: boolean;
  keysEnRangee: boolean;
  keysUneRangee: boolean;
  faderMinH: number;
  niveau: number;
  on: boolean;
  pre: boolean;
  onSel: () => void;
  onFader: (n: number) => void;
  onOn: () => void;
  onPre: () => void;
}) {
  const selBtn = (
    <ConsoleKey compact={compact} flex={keysEnRangee} label={A.sel} lit={sel} litColor={at.selLit} onPress={onSel} />
  );
  const preBtn = (
    <ConsoleKey
      compact={compact}
      flex={keysEnRangee}
      label={pre ? A.pre : A.post}
      lit={pre}
      litColor={at.info}
      onPress={onPre}
    />
  );
  const onBtn = (
    <ConsoleKey
      compact={compact}
      flex={keysUneRangee || keysEnRangee}
      label={on ? A.on : A.off}
      lit={on}
      litColor={at.onLit}
      variant={on ? 'go' : 'stop'}
      onPress={onOn}
    />
  );
  return (
    <View style={[styles.strip, { width }, sel && styles.stripSel]}>
      <View style={[styles.colorBar, { backgroundColor: sel ? at.selLit : at.faderFill }]} />
      {keysUneRangee ? (
        <View style={styles.keyRow}>
          <View style={styles.keyCell}>{selBtn}</View>
          <View style={styles.keyCell}>{preBtn}</View>
          <View style={styles.keyCell}>{onBtn}</View>
        </View>
      ) : keysEnRangee ? (
        <>
          <View style={styles.keyRow}>
            <View style={styles.keyCell}>{selBtn}</View>
            <View style={styles.keyCell}>{preBtn}</View>
          </View>
          {onBtn}
        </>
      ) : (
        <>
          {selBtn}
          {preBtn}
          {onBtn}
        </>
      )}
      <View style={[styles.faderRow, { minHeight: faderMinH }]}>
        <AudioVuMeter niveau={vuNiveauLocal(niveau, on)} />
        <AudioFader label={A.departs} value={niveau} disabled={perdu} onChange={onFader} />
      </View>
      <Text style={styles.num}>{v.n}</Text>
      {!compact ? (
        <Text style={styles.nom} numberOfLines={1}>
          {v.nom}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  hint: { color: at.secondary, fontSize: 12, fontWeight: '700', paddingHorizontal: 12, marginBottom: 4 },
  mixKeys: {
    flexDirection: 'row',
    flexGrow: 0,
    flexShrink: 0,
    gap: 4,
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  mixKey: {
    flex: 1,
    minHeight: 36,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: at.slot,
    backgroundColor: at.strip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mixKeyOn: { backgroundColor: at.accentSoft, borderColor: at.accent },
  mixKeyTxt: { color: at.secondary, fontWeight: '800', fontVariant: ['tabular-nums'] },
  mixKeyTxtOn: { color: at.text },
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
  stripSel: { borderColor: at.selLit },
  colorBar: { height: 4, alignSelf: 'stretch', borderRadius: 1 },
  keyRow: { flexDirection: 'row', gap: 4, alignSelf: 'stretch' },
  keyCell: { flex: 1, minWidth: 0 },
  faderRow: { flex: 1, minHeight: 96, flexDirection: 'row', alignItems: 'stretch', gap: 4 },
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
    flexGrow: 0,
    borderLeftWidth: 1,
    borderLeftColor: at.slot,
    backgroundColor: at.strip,
  },
  inspectorInner: { paddingHorizontal: 10, paddingVertical: 8, gap: 8 },
  inspectorBas: {
    width: '100%',
    maxHeight: 132,
    borderLeftWidth: 0,
    borderTopWidth: 1,
    borderTopColor: at.slot,
  },
  inspTitle: { color: at.text, fontWeight: '800', fontSize: 13 },
});
