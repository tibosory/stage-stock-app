import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../theme/colors';
import { BottomModal } from '../UI';
import {
  ControleHistoriqueRegie,
  NATURE_LABELS,
  RESULTAT_LABELS,
  ResultatControle,
  historiqueDuMateriel,
} from '../../lib/regieEcheances.utils';

export function HistoriqueControlesModal({
  materielId,
  programmeId,
  titre,
  historique,
  fmtDate,
  onClose,
}: {
  materielId: string | null;
  programmeId?: string | null;
  titre: string;
  historique: ControleHistoriqueRegie[];
  fmtDate: (d: string | null | undefined) => string;
  onClose: () => void;
}) {
  const lignes = materielId ? historiqueDuMateriel(historique, materielId, programmeId) : [];
  return (
    <BottomModal visible={!!materielId} onClose={onClose} title={titre}>
      <Text style={s.titre}>Historique des contrôles</Text>
      {programmeId ? (
        <Text style={s.aide}>Contrôles de ce programme, et contrôles spontanés du même matériel.</Text>
      ) : (
        <Text style={s.aide}>Contrôles déjà réalisés pour ce matériel, du plus récent au plus ancien.</Text>
      )}
      {lignes.length === 0 ? (
        <Text style={s.vide}>Aucun contrôle enregistré pour ce matériel.</Text>
      ) : (
        lignes.map((c) => (
          <View key={c.controleId} style={s.ligne}>
            <Text style={s.date}>
              {fmtDate(c.dateReelle)} · {RESULTAT_LABELS[c.resultat as ResultatControle] ?? c.resultat}
            </Text>
            <Text style={s.detail}>
              {c.spontane ? 'Contrôle spontané' : c.programme ?? NATURE_LABELS[c.nature] ?? c.nature}
              {c.datePrevue ? ` · échéance du ${fmtDate(c.datePrevue)}` : ''}
            </Text>
            {c.controleur ? <Text style={s.detail}>Contrôleur : {c.controleur}</Text> : null}
            {c.observations ? <Text style={s.obs}>{c.observations}</Text> : null}
          </View>
        ))
      )}
    </BottomModal>
  );
}

const s = StyleSheet.create({
  titre: { color: Colors.white, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  aide: { color: Colors.textMuted, fontSize: 12, lineHeight: 16, marginBottom: 12 },
  vide: { color: Colors.textMuted, fontSize: 14, paddingVertical: 12 },
  ligne: { borderTopWidth: 1, borderTopColor: Colors.border, paddingVertical: 10 },
  date: { color: Colors.white, fontSize: 14, fontWeight: '700' },
  detail: { color: Colors.textSecondary, fontSize: 12, marginTop: 3 },
  obs: { color: Colors.textPrimary, fontSize: 13, marginTop: 4, lineHeight: 18 },
});
