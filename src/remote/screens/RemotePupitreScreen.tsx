import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { ConsoleKey } from '../../components/ConsoleKey';
import { RemoteBarrePlayback } from '../components/RemoteBarrePlayback';
import { RemoteCanalInfo } from '../components/RemoteCanalInfo';
import { RemoteDock } from '../components/RemoteDock';
import { RemotePadNumerique } from '../components/RemotePadNumerique';
import { BandeauSession, Bouton, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';
import type { ToucheEos } from '../adapters/eos/commandesEos';
import type { RemoteStackParamList } from '../types';

type ToucheUi = { nom: ToucheEos; label: string; variant?: 'neutral' | 'go' | 'stop' | 'enter' };

const RANG_SELECT: ToucheUi[] = [
  { nom: 'thru', label: R.thru },
  { nom: 'at', label: R.at },
  { nom: 'plus', label: R.plus },
  { nom: 'minus', label: R.minus },
];

const RANG_CIBLES: ToucheUi[] = [
  { nom: 'cue', label: R.cue },
  { nom: 'group', label: R.group },
  { nom: 'macro', label: R.macro },
  { nom: 'sub', label: R.sub },
  { nom: 'preset', label: R.preset },
];

const RANG_PAL: ToucheUi[] = [
  { nom: 'intensity_palette', label: R.palInt },
  { nom: 'focus_palette', label: R.palFocus },
  { nom: 'color_palette', label: R.palCouleur },
  { nom: 'beam_palette', label: R.palFaisceau },
];

const RANG_NIVEAU: ToucheUi[] = [
  { nom: 'full', label: R.full },
  { nom: 'out', label: R.out },
  { nom: 'level', label: R.level },
  { nom: 'home', label: R.home },
  { nom: 'highlight', label: R.highlight },
  { nom: 'rem_dim', label: R.remDim },
];

const RANG_MODE: ToucheUi[] = [
  { nom: 'live', label: R.live },
  { nom: 'blind', label: R.blind },
  { nom: 'undo', label: R.undo },
  { nom: 'record', label: R.record },
  { nom: 'update', label: R.update },
];

const RANG_TEMPS: ToucheUi[] = [
  { nom: 'sneak', label: R.sneak },
  { nom: 'plus_percent', label: R.plusPct },
  { nom: 'minus_percent', label: R.minusPct },
  { nom: 'time', label: R.time },
  { nom: 'wait', label: R.wait },
  { nom: 'go_to_cue', label: R.goToCue },
];

const RANG_EDIT: ToucheUi[] = [
  { nom: 'select_last', label: R.selectLast },
  { nom: 'label', label: R.labelKey },
  { nom: 'copy_to', label: R.copyTo },
  { nom: 'delete', label: R.deleteKey },
  { nom: 'part', label: R.part },
  { nom: 'park', label: R.park },
];

const RANG_REGIE: ToucheUi[] = [
  { nom: 'flash', label: R.flash },
  { nom: 'chan_check', label: R.chanCheck },
  { nom: 'offset', label: R.offset },
  { nom: 'address', label: R.address },
  { nom: 'mark', label: R.mark },
  { nom: 'capture', label: R.capture },
  { nom: 'query', label: R.query },
  { nom: 'effect', label: R.effect },
  { nom: 'assert', label: R.assert },
  { nom: 'block', label: R.block },
  { nom: 'shift', label: R.shift },
  { nom: 'more_softkeys', label: R.moreSoft },
];

const SOFT: ToucheUi[] = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({
  nom: `softkey_${n}` as ToucheEos,
  label: `S${n}`,
}));

export default function RemotePupitreScreen() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const { width, height } = useWindowDimensions();
  const paysage = width > height;
  const compact = paysage || height < 520;
  const {
    session,
    osc,
    catalogue,
    selectionId,
    selectionVerrouillee,
    commanderTouche,
    ligneCommande,
  } = useRemote();
  const live = session.mode === 'eos' && osc.phase === 'pret';
  const perdu = osc.phase === 'perdu';
  const mute = perdu || (session.mode === 'eos' && !live);

  const p = useMemo(
    () => catalogue.projecteurs.find(x => x.id === selectionId) ?? catalogue.projecteurs[0] ?? null,
    [catalogue.projecteurs, selectionId]
  );

  if (session.mode === 'idle') {
    return (
      <RemoteSafe>
        <RemoteHeader title={R.pupitre} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{R.sessionFermee}</Text>
          <Bouton label={R.sousTitre} onPress={() => nav.replace('RemoteConnexion')} />
        </View>
      </RemoteSafe>
    );
  }

  const rang = (keys: ToucheUi[]) => (
    <View style={styles.rang}>
      {keys.map(k => (
        <ConsoleKey
          key={k.nom}
          flex
          compact
          label={k.label}
          variant={k.variant}
          disabled={mute}
          onPress={() => commanderTouche(k.nom)}
        />
      ))}
    </View>
  );

  return (
    <RemoteSafe>
      <RemoteHeader compact title={R.pupitre} subtitle={session.host} />
      <BandeauSession mode={session.mode} perdu={perdu} messagePerdu={osc.erreur} />
      {p ? <RemoteCanalInfo p={p} verrou={selectionVerrouillee} /> : null}
      <View style={styles.cmdBox} accessibilityLabel={R.ligneCommande}>
        <Text style={styles.cmdLabel}>{R.ligneCommande}</Text>
        <Text style={styles.cmd} numberOfLines={2}>
          {ligneCommande.trim() || (live ? R.ligneVide : R.maquetteActive)}
        </Text>
      </View>
      {paysage ? null : rang(RANG_SELECT)}
      <View style={[styles.body, paysage && styles.bodyPaysage]}>
        <View style={[styles.padWrap, paysage && styles.padWrapPaysage]}>
          <RemotePadNumerique compact={compact} disabled={mute} />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={styles.scrollFlex}
          contentContainerStyle={styles.scroll}
        >
          {paysage ? rang(RANG_SELECT) : null}
          {rang(RANG_CIBLES)}
          {rang(RANG_PAL)}
          {rang(RANG_NIVEAU)}
          {rang(RANG_MODE)}
          {rang(RANG_TEMPS)}
          {rang(RANG_EDIT)}
          {rang(SOFT)}
          {rang(RANG_REGIE)}
        </ScrollView>
      </View>
      <RemoteBarrePlayback disabled={mute} compact={compact} />
      <RemoteDock />
    </RemoteSafe>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  warn: { color: rt.warn, fontSize: 15, fontWeight: '700' },
  hint: { color: rt.muted, fontSize: 11, paddingHorizontal: 12, marginBottom: 4 },
  cmdBox: {
    marginHorizontal: 8,
    marginBottom: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#050608',
    borderWidth: 1,
    borderColor: rt.borderStrong,
    borderRadius: 4,
    minHeight: 44,
    flexGrow: 0,
    flexShrink: 0,
  },
  cmdLabel: {
    color: rt.secondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cmd: {
    color: rt.ok,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  body: { flex: 1, minHeight: 0, flexDirection: 'column' },
  bodyPaysage: { flexDirection: 'row' },
  padWrap: {
    flex: 1.8,
    minHeight: 220,
    minWidth: 0,
    paddingHorizontal: 8,
    marginBottom: 6,
    zIndex: 2,
    elevation: 4,
    overflow: 'hidden',
  },
  padWrapPaysage: { flex: 1.2, minHeight: 0, marginBottom: 0 },
  scrollFlex: { flex: 0.9, minHeight: 72, minWidth: 0, zIndex: 0 },
  scroll: { paddingHorizontal: 8, paddingBottom: 8, gap: 6 },
  rang: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 8, paddingBottom: 4 },
});
