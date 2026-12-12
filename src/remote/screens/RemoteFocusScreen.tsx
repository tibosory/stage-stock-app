import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Alert, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { projecteurVoisin } from '../adapters/stub/filterProjecteurs';
import { RemoteBarrePlayback } from '../components/RemoteBarrePlayback';
import { RemoteCouleurPad } from '../components/RemoteCouleurPad';
import { RemoteDock } from '../components/RemoteDock';
import { RemoteFader } from '../components/RemoteFader';
import { RemotePadNumerique } from '../components/RemotePadNumerique';
import { RemotePanTilt } from '../components/RemotePanTilt';
import { ConsoleKey } from '../../components/ConsoleKey';
import { BandeauSession, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import { R } from '../copy';
import { poserOrientationFocus, restaurerOrientationApp } from '../orientationFocus';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';
import type { ParametreProjecteur, RemoteStackParamList } from '../types';

const PARAM_LABEL: Record<ParametreProjecteur, string> = {
  intensite: R.intensite,
  couleur: R.couleur,
  pan: R.pan,
  tilt: R.tilt,
  zoom: R.zoom,
  focus: R.focusParam,
  iris: R.iris,
  shutter: R.shutter,
};

export default function RemoteFocusScreen() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const route = useRoute<RouteProp<RemoteStackParamList, 'RemoteFocus'>>();
  const { width, height } = useWindowDimensions();
  const paysage = width > height && width >= 640;
  const {
    catalogue,
    selectionId,
    setSelectionId,
    session,
    osc,
    commanderIntensite,
    commanderParametre,
    commanderCouleur,
    commanderPanTilt,
    commanderExtinction,
    commanderTouche,
    selectionVerrouillee,
    setSelectionVerrouillee,
  } = useRemote();
  const commandesLive = session.mode === 'eos' && osc.phase === 'pret';
  const perdu = osc.phase === 'perdu';
  const lectureSeule = perdu || (session.mode === 'eos' && !commandesLive);
  const lastStop = useRef(0);

  useEffect(() => {
    poserOrientationFocus();
    return () => restaurerOrientationApp();
  }, []);

  const id = route.params?.projecteurId ?? selectionId ?? catalogue.projecteurs[0]?.id ?? null;
  const p = useMemo(
    () => catalogue.projecteurs.find(x => x.id === id) ?? catalogue.projecteurs[0] ?? null,
    [catalogue.projecteurs, id]
  );

  useEffect(() => {
    if (p) setSelectionId(p.id);
  }, [p, setSelectionId]);

  const a = useCallback(
    (nom: ParametreProjecteur) => Boolean(p?.parametres.includes(nom)),
    [p]
  );

  const aller = useCallback(
    (delta: -1 | 1) => {
      if (selectionVerrouillee || !p) return;
      const n = projecteurVoisin(catalogue.projecteurs, p.id, delta);
      if (!n) return;
      setSelectionId(n.id);
      nav.setParams({ projecteurId: n.id });
    },
    [catalogue.projecteurs, nav, p, selectionVerrouillee, setSelectionId]
  );

  const extinction = useCallback(() => {
    const now = Date.now();
    if (now - lastStop.current < 800) return;
    lastStop.current = now;
    if (!p) return;
    if (!commandesLive) {
      Alert.alert(R.extinction, `${R.extinctionMaquette}\n\n${R.extinctionHint}`);
      return;
    }
    Alert.alert(R.extinction, `${R.extinctionConfirm}\n\n${R.extinctionHint}`, [
      { text: R.annuler, style: 'cancel' },
      { text: R.extinction, style: 'destructive', onPress: () => commanderExtinction(p.id) },
    ]);
  }, [commanderExtinction, commandesLive, p]);

  if (!p) {
    return (
      <RemoteSafe>
        <RemoteHeader title={R.focus} />
        <Text style={styles.empty}>{R.videListe}</Text>
      </RemoteSafe>
    );
  }

  const extra = p.parametres.filter(x => x !== 'intensite' && x !== 'couleur' && x !== 'pan' && x !== 'tilt');

  const extras = extra.map(param => (
    <RemoteFader
      key={param}
      label={PARAM_LABEL[param]}
      value={
        param === 'zoom'
          ? p.zoom ?? 0
          : param === 'focus'
            ? p.focusOptique ?? 0
            : param === 'iris'
              ? p.iris ?? 0
              : 0
      }
      vertical={false}
      disabled={lectureSeule}
      onChange={v => commanderParametre(p.id, param, v)}
    />
  ));

  const intensite = a('intensite') ? (
    <RemoteFader
      label={R.intensite}
      value={p.intensite}
      vertical
      gros
      disabled={lectureSeule}
      hint={commandesLive ? R.attenteRetour : lectureSeule ? R.lectureSeule : R.previewLocal}
      onChange={v => commanderIntensite(p.id, v)}
    />
  ) : (
    <Text style={styles.absent}>{R.paramAbsent}</Text>
  );

  const panTilt =
    a('pan') && a('tilt') ? (
      <RemotePanTilt
        pan={p.pan ?? 50}
        tilt={p.tilt ?? 50}
        disabled={lectureSeule}
        hint={commandesLive ? R.attenteRetour : lectureSeule ? R.lectureSeule : R.previewLocal}
        onChange={(pan, tilt) => commanderPanTilt(p.id, pan, tilt)}
      />
    ) : null;

  const couleur = a('couleur') ? (
    <RemoteCouleurPad
      hue={p.hue ?? 0}
      saturation={p.saturation ?? 0}
      disabled={lectureSeule}
      onChange={(h, s) => commanderCouleur(p.id, h, s)}
    />
  ) : null;

  return (
    <RemoteSafe>
      <RemoteHeader
        compact
        title={p.label}
        subtitle={`Ch ${p.canal} · ${p.type} · U${p.univers}/${p.adresse}${selectionVerrouillee ? ` · ${R.verrouOn}` : ''}`}
      />
      <View style={styles.statusRow}>
        <Text
          style={[
            styles.pill,
            commandesLive && styles.pillOk,
            perdu && styles.pillDanger,
          ]}
        >
          {perdu ? R.oscPerdu : commandesLive ? R.pretVoyant : session.mode === 'maquette' ? R.maquetteActive : R.lectureSeule}
        </Text>
      </View>
      <BandeauSession mode={session.mode} perdu={perdu} messagePerdu={osc.erreur} />
      <View style={[styles.deck, paysage ? styles.deckPaysage : styles.deckPortrait]}>
        {intensite}
        {paysage ? panTilt : null}
        <View style={[styles.padCol, paysage && styles.padColPaysage]}>
          <RemotePadNumerique disabled={lectureSeule} />
        </View>
        <View style={styles.toolsCol}>
          {couleur}
          {extras}
          {paysage ? null : panTilt}
        </View>
      </View>

      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        style={styles.cmdScroll}
        contentContainerStyle={styles.cmdRow}
      >
        <ConsoleKey label={R.precedent} disabled={selectionVerrouillee} onPress={() => aller(-1)} />
        <ConsoleKey label={R.suivant} disabled={selectionVerrouillee} onPress={() => aller(1)} />
        <ConsoleKey label={R.full} disabled={lectureSeule} onPress={() => commanderTouche('full')} />
        <ConsoleKey label={R.level} disabled={lectureSeule} onPress={() => commanderTouche('level')} />
        <ConsoleKey label={R.home} disabled={lectureSeule} onPress={() => commanderTouche('home')} />
        <ConsoleKey label={R.highlight} disabled={lectureSeule} onPress={() => commanderTouche('highlight')} />
        <ConsoleKey label={R.remDim} disabled={lectureSeule} onPress={() => commanderTouche('rem_dim')} />
        <ConsoleKey
          label={selectionVerrouillee ? R.verrouOn : R.verrou}
          lit={selectionVerrouillee}
          litColor={rt.info}
          onPress={() => setSelectionVerrouillee(!selectionVerrouillee)}
        />
        <ConsoleKey variant="stop" label={R.extinction} onPress={extinction} />
      </ScrollView>
      <RemoteBarrePlayback disabled={lectureSeule} />
      <RemoteDock />
    </RemoteSafe>
  );
}

const styles = StyleSheet.create({
  deck: { flex: 1, minHeight: 0, paddingHorizontal: 8, gap: 8 },
  deckPaysage: { flexDirection: 'row' },
  deckPortrait: { flexDirection: 'column' },
  padCol: { flex: 1, minHeight: 160, zIndex: 4 },
  padColPaysage: { width: 168, minWidth: 148, flexGrow: 0, flexShrink: 0, minHeight: 0 },
  toolsCol: { flex: 1, minWidth: 110, minHeight: 0, gap: 8 },
  absent: { color: rt.muted, fontSize: 14 },
  empty: { color: rt.secondary, padding: 16 },
  cmdScroll: { flexGrow: 0, flexShrink: 0, maxHeight: 48, borderTopWidth: 1, borderTopColor: rt.border, backgroundColor: rt.raised },
  cmdRow: { gap: 6, paddingHorizontal: 8, paddingVertical: 6, alignItems: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, marginBottom: 4 },
  pill: {
    color: rt.muted,
    fontSize: 12,
    fontWeight: '800',
    borderWidth: 1,
    borderColor: rt.borderStrong,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  pillOk: { color: rt.ok, borderColor: rt.ok },
  pillDanger: { color: rt.danger, borderColor: rt.danger },
});
