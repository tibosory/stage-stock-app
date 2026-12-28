import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../../theme/colors';
import { BottomModal, DateField, FormButtons, Input } from '../UI';
import { effacerPiece } from '../../lib/regieEcheances';
import {
  AnomalieControle,
  PieceControle,
  resumeControle,
  ControleEnAttente,
  EcheanceAffichee,
  NATURE_LABELS,
  RESULTAT_LABELS,
  ResultatControle,
  STATUT_LABELS,
  jourLocal,
  libellePeriodicite,
  nouvelIdControle,
} from '../../lib/regieEcheances.utils';
import { ComplementControle, PiecesEnAttente } from './ComplementControle';
import { EtatEcheance } from './EcheancesRegiePanel';
import type { EcheancesRegie } from './useEcheancesRegie';

export function ProgrammationRegie({
  e,
  regie,
  fmtDate,
}: {
  e: EcheanceAffichee;
  regie: EcheancesRegie;
  fmtDate: (d: string | null | undefined) => string;
}) {
  const lignes: [string, string | null][] = [
    ['Contrôle', `${e.designation} (${NATURE_LABELS[e.nature] ?? e.nature})`],
    ['Échéance', `${fmtDate(e.datePrevue)} · ${STATUT_LABELS[e.statut] ?? e.statut}`],
    ['Date limite', e.dateLimite ? fmtDate(e.dateLimite) : null],
    ['Périodicité', libellePeriodicite(e.periodicite, e.intervalleValeur) || null],
    ['Organisme', e.organisme],
    ['Salle', e.salle],
    ['Consignes', e.consignes],
  ];
  return (
    <View style={s.prog}>
      <Text style={s.progTitle}>Programmation définie dans Régie-Tech</Text>
      {lignes
        .filter(([, v]) => !!v)
        .map(([k, v]) => (
          <Text key={k} style={s.ligne}>
            <Text style={s.cle}>{k} : </Text>
            {v}
          </Text>
        ))}
      <EtatEcheance e={e} regie={regie} />
    </View>
  );
}

export function ControleRegieModal({
  echeanceId,
  regie,
  noms,
  controleur,
  editOk,
  fmtDate,
  onClose,
  onEnregistrer,
}: {
  echeanceId: string | null;
  regie: EcheancesRegie;
  noms: Map<string, string>;
  controleur: string | null;
  editOk: boolean;
  fmtDate: (d: string | null | undefined) => string;
  onClose: () => void;
  onEnregistrer: (e: EcheanceAffichee, c: ControleEnAttente) => Promise<void>;
}) {
  const e = regie.echeances.find((x) => x.echeanceId === echeanceId) ?? null;
  const [date, setDate] = useState(jourLocal());
  const [resultat, setResultat] = useState<ResultatControle | null>(null);
  const [observations, setObservations] = useState('');
  const [anomalies, setAnomalies] = useState<AnomalieControle[]>([]);
  const [pieces, setPieces] = useState<PieceControle[]>([]);
  const [saving, setSaving] = useState(false);
  const brouillon = useRef<PieceControle[]>([]);
  brouillon.current = pieces;

  useEffect(() => {
    setDate(jourLocal());
    setResultat(null);
    setObservations('');
    setAnomalies([]);
    setPieces([]);
    return () => {
      for (const p of brouillon.current) void effacerPiece(p);
      brouillon.current = [];
    };
  }, [echeanceId]);

  const enregistrer = async () => {
    if (!e) return;
    if (!resultat) {
      Alert.alert('Résultat manquant', 'Choisissez le résultat du contrôle.');
      return;
    }
    if (!date || date > jourLocal()) {
      Alert.alert('Date invalide', 'Indiquez la date à laquelle le contrôle a été réalisé.');
      return;
    }
    if (anomalies.some((a) => !a.description.trim())) {
      Alert.alert('Anomalie incomplète', 'Décrivez chaque anomalie ou retirez-la.');
      return;
    }
    if ((resultat === 'NON_CONFORME' || resultat === 'OBSERVATIONS') && !observations.trim() && !anomalies.length) {
      Alert.alert('Observations manquantes', 'Décrivez ce qui a été constaté ou ajoutez une anomalie.');
      return;
    }
    setSaving(true);
    try {
      await onEnregistrer(e, {
        controleId: nouvelIdControle(),
        echeanceId: e.echeanceId,
        materielId: e.materielId,
        dateReelle: date,
        resultat,
        observations: observations.trim() || null,
        controleur,
        anomalies: anomalies.map((a) => ({ ...a, description: a.description.trim() })),
        pieces,
      });
      brouillon.current = [];
      onClose();
    } catch (err: any) {
      Alert.alert('Erreur', err?.message ?? 'Le contrôle n’a pas pu être enregistré.');
    } finally {
      setSaving(false);
    }
  };

  const fait = e?.local ?? e?.realisation;
  return (
    <BottomModal
      visible={!!e}
      onClose={() => !saving && onClose()}
      title={e ? noms.get(e.materielId) ?? e.designation : 'Échéance'}
    >
      {e ? (
        <>
          <ProgrammationRegie e={e} regie={regie} fmtDate={fmtDate} />
          {fait ? (
            <Text style={s.ligne}>
              <Text style={s.cle}>Réalisation : </Text>
              {fmtDate(fait.dateReelle)} · {RESULTAT_LABELS[fait.resultat as ResultatControle] ?? fait.resultat}
              {e.local?.observations ? `\n${e.local.observations}` : ''}
              {e.local && resumeControle(e.local) ? `\n${resumeControle(e.local)}` : ''}
            </Text>
          ) : null}
          <PiecesEnAttente pieces={e.piecesEnAttente} regie={regie} editOk={editOk} />
          {e.local?.refus && editOk ? (
            <TouchableOpacity
              style={s.btn}
              onPress={() => void regie.abandonner(e.local!.controleId)}
            >
              <Text style={s.btnText}>Retirer ce contrôle refusé</Text>
            </TouchableOpacity>
          ) : null}
          {e.aFaire && editOk ? (
            <>
              <DateField label="Date du contrôle" value={date} onChange={setDate} maximumDate={new Date()} required />
              <Text style={s.label}>Résultat</Text>
              <View style={s.choix}>
                {(Object.keys(RESULTAT_LABELS) as ResultatControle[]).map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[s.opt, resultat === r && s.optOn]}
                    onPress={() => setResultat(r)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: resultat === r }}
                  >
                    <Text style={[s.optText, resultat === r && { color: Colors.white }]}>{RESULTAT_LABELS[r]}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Input
                label="Observations"
                value={observations}
                onChangeText={setObservations}
                multiline
                placeholder="Constats, réserves, actions à prévoir"
              />
              <ComplementControle
                anomalies={anomalies}
                onAnomalies={setAnomalies}
                pieces={pieces}
                onPieces={setPieces}
                graviteDefaut={resultat === 'NON_CONFORME' ? 'FORTE' : 'MOYENNE'}
              />
              <FormButtons onCancel={() => !saving && onClose()} onSave={() => void enregistrer()} loading={saving} />
            </>
          ) : null}
        </>
      ) : null}
    </BottomModal>
  );
}

const s = StyleSheet.create({
  prog: { backgroundColor: Colors.bgCardAlt, borderRadius: 10, padding: 12, marginBottom: 14 },
  progTitle: { color: Colors.blue, fontSize: 12, fontWeight: '800', marginBottom: 6 },
  ligne: { color: Colors.textPrimary, fontSize: 13, lineHeight: 19 },
  cle: { color: Colors.textMuted },
  label: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  choix: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  opt: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12 },
  optOn: { backgroundColor: Colors.greenBg, borderColor: Colors.green },
  optText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  btn: { alignSelf: 'flex-start', marginTop: 10, borderWidth: 1, borderColor: Colors.red, borderRadius: 8, padding: 10 },
  btnText: { color: Colors.red, fontSize: 12, fontWeight: '700' },
});
