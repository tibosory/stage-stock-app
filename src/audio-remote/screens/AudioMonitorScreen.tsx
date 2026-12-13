import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { poserOrientationMix } from '../adapters/nativeUdp';
import { MIX_MAX, TRANCHES_PAGE } from '../adapters/yamaha-dm7/adresses';
import { FADER_INF } from '../adapters/yamaha-dm7/fader';
import { AudioDock } from '../components/AudioDock';
import { AudioFader } from '../components/AudioFader';
import { AudioHeader, AudioSafe, BandeauSession, Bouton } from '../components/AudioChrome';
import { A } from '../copy';
import { dispositionBus } from '../lib/dispositionMix';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioMonitorScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { width, height } = useWindowDimensions();
  const {
    session,
    osc,
    voies,
    mixs,
    busMonitor,
    setBusMonitor,
    commanderDepart,
    commanderDepartOn,
    commanderDepartPre,
    commanderFaderMix,
    commanderOnMix,
  } = useAudio();
  const [page, setPage] = useState(0);
  const [departs, setDeparts] = useState<Record<string, number>>({});
  const [ons, setOns] = useState<Record<string, boolean>>({});
  const [pres, setPres] = useState<Record<string, boolean>>({});
  const [grilleW, setGrilleW] = useState(width);

  useEffect(() => {
    poserOrientationMix('sensor');
    return () => poserOrientationMix('portrait');
  }, []);

  const slice = useMemo(() => {
    const start = page * TRANCHES_PAGE;
    return voies.slice(start, start + TRANCHES_PAGE);
  }, [page, voies]);
  const maxPage = Math.max(0, Math.ceil(voies.length / TRANCHES_PAGE) - 1);
  const bus = mixs.find(m => m.n === busMonitor) ?? mixs[0];
  const paysage = width > height;
  const grilleH = Math.round(Math.min(paysage ? height * 0.34 : height * 0.3, 240));
  const grille = dispositionBus(grilleW, grilleH, MIX_MAX);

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

  return (
    <AudioSafe>
      <AudioHeader compact={paysage} title={A.monitor} subtitle={`${session.host} · Mix ${busMonitor}`} />
      <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
      <Text style={styles.hint}>{A.busRetour}</Text>
      <View
        style={[styles.grilleWrap, { height: grilleH }]}
        onLayout={e => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - grilleW) > 2) setGrilleW(w);
        }}
      >
        {Array.from({ length: MIX_MAX }, (_, i) => i + 1).map(n => (
          <Pressable
            key={n}
            onPress={() => setBusMonitor(n)}
            style={[
              styles.busChip,
              { width: grille.cote, height: grille.cote },
              n === busMonitor && styles.busChipOn,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Mix ${n}`}
            accessibilityState={{ selected: n === busMonitor }}
          >
            <Text style={[styles.busTxt, grille.cote < 36 && styles.busTxtSm]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      {bus ? (
        <View style={styles.busMaster}>
          <AudioFader
            label={`${A.niveauBus} ${bus.n}`}
            value={bus.fader}
            vertical={false}
            gros
            onChange={v => commanderFaderMix(bus.n, v)}
          />
          <Bouton
            label={bus.on ? A.on : A.off}
            variant={bus.on ? 'primary' : 'danger'}
            compact
            onPress={() => commanderOnMix(bus.n, !bus.on)}
          />
        </View>
      ) : null}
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
      <ScrollView style={styles.listScroll} contentContainerStyle={styles.list}>
        {slice.map(v => {
          const k = key(v.n);
          const niv = departs[k] ?? FADER_INF;
          const on = ons[k] ?? true;
          const pre = pres[k] ?? false;
          return (
            <View key={v.n} style={styles.row}>
              <View style={styles.rowHead}>
                <Text style={styles.num}>{v.n}</Text>
                <Text style={styles.nom} numberOfLines={1}>
                  {v.nom}
                </Text>
                <Pressable
                  onPress={() => {
                    const next = !on;
                    setOns(s => ({ ...s, [k]: next }));
                    commanderDepartOn(v.n, busMonitor, next);
                  }}
                  style={[styles.onBtn, on ? styles.onOk : styles.onOff]}
                >
                  <Text style={styles.onTxt}>{on ? A.on : A.off}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    const next = !pre;
                    setPres(s => ({ ...s, [k]: next }));
                    commanderDepartPre(v.n, busMonitor, next);
                  }}
                  style={[styles.preBtn, pre && styles.preOn]}
                >
                  <Text style={styles.onTxt}>{pre ? A.pre : A.post}</Text>
                </Pressable>
              </View>
              <AudioFader
                label={A.departs}
                value={niv}
                vertical={false}
                gros
                onChange={entier => {
                  setDeparts(s => ({ ...s, [k]: entier }));
                  commanderDepart(v.n, busMonitor, entier);
                }}
              />
            </View>
          );
        })}
      </ScrollView>
      <AudioDock />
    </AudioSafe>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: at.warn, fontSize: 15, fontWeight: '700' },
  hint: { color: at.secondary, fontSize: 13, fontWeight: '700', paddingHorizontal: 16, marginBottom: 6 },
  grilleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    marginBottom: 8,
    overflow: 'hidden',
  },
  busChip: {
    borderRadius: 4,
    borderWidth: 1,
    borderColor: at.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busChipOn: { backgroundColor: at.accentSoft, borderColor: at.accent },
  busTxt: { color: at.text, fontWeight: '800', fontVariant: ['tabular-nums'] },
  busTxtSm: { fontSize: 11 },
  busMaster: { paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  navRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  listScroll: { flex: 1, minHeight: 0 },
  list: { paddingHorizontal: 12, paddingBottom: 16, gap: 12 },
  row: {
    backgroundColor: at.card,
    borderWidth: 1,
    borderColor: at.border,
    borderRadius: at.radiusSm,
    padding: 10,
    gap: 8,
  },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  num: { color: at.accent, fontSize: 18, fontWeight: '800', width: 28, fontVariant: ['tabular-nums'] },
  nom: { color: at.text, fontWeight: '700', flex: 1 },
  onBtn: {
    minHeight: 44,
    minWidth: 52,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onOk: { backgroundColor: at.accentSoft, borderColor: at.accent },
  onOff: { backgroundColor: at.dangerSoft, borderColor: at.danger },
  preBtn: {
    minHeight: 44,
    minWidth: 56,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: at.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preOn: { borderColor: at.info },
  onTxt: { color: at.text, fontWeight: '800', fontSize: 13 },
});
