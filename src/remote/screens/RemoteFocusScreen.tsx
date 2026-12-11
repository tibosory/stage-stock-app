import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Alert, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { projecteurVoisin } from '../adapters/stub/filterProjecteurs';
import { RemoteFader } from '../components/RemoteFader';
import { RemotePanTilt } from '../components/RemotePanTilt';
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

  return (
    <RemoteSafe>
      <RemoteHeader
        title={p.label}
        subtitle={`Ch ${p.canal} · ${p.type} · U${p.univers}/${p.adresse}${selectionVerrouillee ? ` · ${R.verrouOn}` : ''}`}
      />
      <View style={styles.body}>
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
        <View style={paysage ? styles.row : styles.col}>
          {a('intensite') ? (
            <RemoteFader
              label={R.intensite}
              value={p.intensite}
              vertical={paysage}
              gros
              disabled={lectureSeule}
              hint={commandesLive ? R.attenteRetour : lectureSeule ? R.lectureSeule : R.previewLocal}
              onChange={v => commanderIntensite(p.id, v)}
            />
          ) : (
            <Text style={styles.absent}>{R.paramAbsent}</Text>
          )}
          {a('pan') && a('tilt') ? (
            <RemotePanTilt
              pan={p.pan ?? 50}
              tilt={p.tilt ?? 50}
              disabled={lectureSeule}
              hint={commandesLive ? R.attenteRetour : lectureSeule ? R.lectureSeule : R.previewLocal}
              onChange={(pan, tilt) => commanderPanTilt(p.id, pan, tilt)}
            />
          ) : null}
          <View style={styles.side}>
            {a('couleur') ? (
              <View style={styles.colorBlock}>
                <Text style={styles.sideTitle}>{R.couleur}</Text>
                <View
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: `hsl(${p.hue ?? 0}, ${p.saturation ?? 0}%, 45%)`,
                    },
                  ]}
                />
                <RemoteFader
                  label={R.teinte}
                  value={Math.round(((p.hue ?? 0) / 360) * 100)}
                  vertical={false}
                  gros
                  disabled={lectureSeule}
                  hint={commandesLive ? R.attenteRetour : R.previewLocal}
                  onChange={v => commanderCouleur(p.id, v * 3.6, p.saturation ?? 0)}
                />
                <RemoteFader
                  label={R.saturation}
                  value={p.saturation ?? 0}
                  vertical={false}
                  gros
                  disabled={lectureSeule}
                  onChange={v => commanderCouleur(p.id, p.hue ?? 0, v)}
                />
              </View>
            ) : null}
            {extra.map(param => (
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
                hint={commandesLive ? R.attenteRetour : lectureSeule ? R.lectureSeule : R.previewLocal}
                onChange={v => commanderParametre(p.id, param, v)}
              />
            ))}
          </View>
        </View>
      </View>

      <View style={styles.bar}>
        <BarBtn label={R.precedent} disabled={selectionVerrouillee} onPress={() => aller(-1)} />
        <BarBtn label={R.suivant} disabled={selectionVerrouillee} onPress={() => aller(1)} />
        <BarBtn label={R.groupes} onPress={() => nav.navigate('RemoteGroupes')} />
        <BarBtn
          label={selectionVerrouillee ? R.verrouOn : R.verrou}
          onPress={() => setSelectionVerrouillee(!selectionVerrouillee)}
          active={selectionVerrouillee}
        />
        <BarBtn label={R.liste} onPress={() => nav.navigate('RemoteProjecteurs')} />
        <BarBtn label={R.extinction} danger onPress={extinction} />
      </View>
    </RemoteSafe>
  );
}

function BarBtn({
  label,
  onPress,
  disabled,
  danger,
  active,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.barBtn,
        danger && styles.barDanger,
        active && styles.barActive,
        { opacity: disabled ? 0.35 : pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={[styles.barTxt, danger && styles.barDangerTxt]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingHorizontal: 16, gap: 8 },
  row: { flex: 1, flexDirection: 'row', gap: 12 },
  col: { flex: 1, gap: 12 },
  side: { flex: 1, gap: 10, minWidth: 140 },
  sideTitle: { color: rt.secondary, fontSize: 13, fontWeight: '700' },
  colorBlock: { gap: 8 },
  swatch: { height: 56, borderRadius: 8, borderWidth: 1, borderColor: rt.borderStrong },
  hint: { color: rt.muted, fontSize: 11 },
  absent: { color: rt.muted, fontSize: 14 },
  empty: { color: rt.secondary, padding: 16 },
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: rt.border,
    backgroundColor: rt.raised,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  pill: {
    color: rt.muted,
    fontSize: 13,
    fontWeight: '800',
    borderWidth: 2,
    borderColor: rt.borderStrong,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  pillOk: { color: rt.ok, borderColor: rt.ok },
  pillDanger: { color: rt.danger, borderColor: rt.danger },
  barBtn: {
    minHeight: rt.touchLg,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: rt.borderStrong,
    justifyContent: 'center',
    flexGrow: 1,
  },
  barActive: { borderColor: rt.warn, backgroundColor: 'rgba(251,191,36,0.12)' },
  barDanger: { borderColor: rt.danger, backgroundColor: rt.dangerSoft },
  barTxt: { color: rt.text, fontWeight: '800', fontSize: 14, textAlign: 'center' },
  barDangerTxt: { color: rt.danger },
});
