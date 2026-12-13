import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Alert, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { projecteurVoisin } from '../adapters/stub/filterProjecteurs';
import { RemoteBarrePlayback } from '../components/RemoteBarrePlayback';
import { RemoteCanalInfo } from '../components/RemoteCanalInfo';
import { RemoteCouleurPad } from '../components/RemoteCouleurPad';
import { RemoteDock } from '../components/RemoteDock';
import { RemoteFader } from '../components/RemoteFader';
import { RemotePadNumerique } from '../components/RemotePadNumerique';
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
  const paysage = width > height;
  const tablette = paysage && height >= 500;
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
    const id = p.id;
    Alert.alert(R.extinction, `${R.extinctionConfirm}\n\n${R.extinctionHint}`, [
      { text: R.annuler, style: 'cancel' },
      { text: R.extinction, style: 'destructive', onPress: () => commanderExtinction(id) },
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
      gros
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

  const couleur = a('couleur') ? (
    <RemoteCouleurPad
      hue={p.hue ?? 0}
      saturation={p.saturation ?? 0}
      disabled={lectureSeule}
      onChange={(h, s) => commanderCouleur(p.id, h, s)}
    />
  ) : null;

  const encodersPouces =
    a('pan') && a('tilt') ? (
      <View style={styles.pouces}>
        <RemoteFader
          label={R.panPouce}
          value={p.pan ?? 50}
          vertical
          gros
          disabled={lectureSeule}
          onChange={v => commanderPanTilt(p.id, v, p.tilt ?? 50)}
        />
        <View style={styles.poucesMilieu}>
          {couleur}
          {extras}
        </View>
        <RemoteFader
          label={R.tiltPouce}
          value={p.tilt ?? 50}
          vertical
          gros
          disabled={lectureSeule}
          onChange={v => commanderPanTilt(p.id, p.pan ?? 50, v)}
        />
      </View>
    ) : (
      <View style={styles.poucesMilieu}>
        {couleur}
        {extras}
      </View>
    );

  const toucheGros = tablette;
  const touchesFocus = (
    <View style={tablette ? styles.touchesCol : styles.touches}>
      <ConsoleKey gros={toucheGros} flex label={R.precedent} disabled={selectionVerrouillee} onPress={() => aller(-1)} />
      <ConsoleKey gros={toucheGros} flex label={R.suivant} disabled={selectionVerrouillee} onPress={() => aller(1)} />
      <ConsoleKey gros={toucheGros} flex label={R.full} disabled={lectureSeule} onPress={() => commanderTouche('full')} />
      <ConsoleKey gros={toucheGros} flex label={R.level} disabled={lectureSeule} onPress={() => commanderTouche('level')} />
      <ConsoleKey gros={toucheGros} flex label={R.home} disabled={lectureSeule} onPress={() => commanderTouche('home')} />
      <ConsoleKey gros={toucheGros} flex label={R.highlight} disabled={lectureSeule} onPress={() => commanderTouche('highlight')} />
      <ConsoleKey gros={toucheGros} flex label={R.remDim} disabled={lectureSeule} onPress={() => commanderTouche('rem_dim')} />
      <ConsoleKey
        gros={toucheGros}
        flex
        label={selectionVerrouillee ? R.verrouOn : R.verrou}
        lit={selectionVerrouillee}
        litColor={rt.info}
        onPress={() => setSelectionVerrouillee(!selectionVerrouillee)}
      />
      <ConsoleKey gros={toucheGros} flex variant="stop" label={R.extinction} onPress={extinction} />
    </View>
  );

  return (
    <RemoteSafe>
      <RemoteHeader compact title={R.focus} />
      <BandeauSession mode={session.mode} perdu={perdu} messagePerdu={osc.erreur} />
      <RemoteCanalInfo p={p} verrou={selectionVerrouillee} />
      <View style={styles.statusRow}>
        <Text
          style={[styles.pill, commandesLive && styles.pillOk, perdu && styles.pillDanger]}
        >
          {perdu
            ? R.oscPerdu
            : commandesLive
              ? R.pretVoyant
              : session.mode === 'maquette'
                ? R.maquetteActive
                : R.lectureSeule}
        </Text>
      </View>

      {paysage ? (
        <View style={styles.deckPaysage}>
          <View style={styles.intCol}>{intensite}</View>
          <View style={styles.padCol}>
            <RemotePadNumerique disabled={lectureSeule} />
            <View style={styles.plusRow}>
              <ConsoleKey gros flex label={R.minus} disabled={lectureSeule} onPress={() => commanderTouche('minus')} />
              <ConsoleKey gros flex label={R.plus} disabled={lectureSeule} onPress={() => commanderTouche('plus')} />
            </View>
          </View>
          {tablette ? <View style={styles.keysCol}>{touchesFocus}</View> : null}
        </View>
      ) : (
        <View style={styles.deckPortrait}>
          <View style={styles.padCol}>
            <RemotePadNumerique disabled={lectureSeule} />
            <View style={styles.plusRow}>
              <ConsoleKey gros flex label={R.minus} disabled={lectureSeule} onPress={() => commanderTouche('minus')} />
              <ConsoleKey gros flex label={R.plus} disabled={lectureSeule} onPress={() => commanderTouche('plus')} />
            </View>
          </View>
          {a('intensite') ? (
            <RemoteFader
              label={R.intensite}
              value={p.intensite}
              vertical={false}
              gros
              disabled={lectureSeule}
              onChange={v => commanderIntensite(p.id, v)}
            />
          ) : (
            <Text style={styles.absent}>{R.paramAbsent}</Text>
          )}
        </View>
      )}
      {tablette ? null : <View style={styles.touchesSousPad}>{touchesFocus}</View>}

      {a('pan') && a('tilt')
        ? encodersPouces
        : couleur || extra.length > 0
          ? (
            <View style={styles.poucesMilieuSeul}>
              {couleur}
              {extras}
            </View>
            )
          : null}
      <RemoteBarrePlayback disabled={lectureSeule} />
      <RemoteDock />
    </RemoteSafe>
  );
}

const styles = StyleSheet.create({
  deckPaysage: { flex: 1.4, minHeight: 0, flexDirection: 'row', paddingHorizontal: 8, gap: 8 },
  deckPortrait: { flex: 1.6, minHeight: 0, flexDirection: 'column', paddingHorizontal: 8, gap: 8 },
  intCol: { width: 88, flexShrink: 0, minHeight: 0 },
  padCol: { flex: 1.8, minWidth: 220, minHeight: 240 },
  keysCol: { width: 152, flexShrink: 0, minHeight: 0 },
  touches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  touchesCol: { flex: 1, flexDirection: 'column', gap: 6 },
  touchesSousPad: { flexGrow: 0, paddingHorizontal: 8, paddingBottom: 4 },
  plusRow: { flexDirection: 'row', gap: 8, flexGrow: 0, minHeight: 52 },
  pouces: {
    flex: 0.9,
    minHeight: 140,
    flexDirection: 'row',
    paddingHorizontal: 8,
    gap: 8,
  },
  poucesMilieu: { flex: 1, minWidth: 0, minHeight: 0, gap: 8, justifyContent: 'center' },
  poucesMilieuSeul: { paddingHorizontal: 8, gap: 8, maxHeight: 160 },
  touchesPhonePaysage: { flexGrow: 0 },
  absent: { color: rt.muted, fontSize: 14 },
  empty: { color: rt.secondary, padding: 16 },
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
