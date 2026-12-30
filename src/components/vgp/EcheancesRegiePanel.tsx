import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../../theme/colors';
import { Card } from '../UI';
import {
  EcheanceAffichee,
  NATURE_LABELS,
  RESULTAT_LABELS,
  ResultatControle,
  STATUT_LABELS,
  controlesOrphelins,
  etatEcheance,
  libelleSync,
  piecesOrphelines,
  controlesSpontanesEnAttente,
} from '../../lib/regieEcheances.utils';
import { PiecesEnAttente } from './ComplementControle';
import type { EcheancesRegie } from './useEcheancesRegie';

const APERCU = 5;
const TONS = { ok: Colors.green, attente: Colors.yellow, erreur: Colors.red };

export function EtatEcheance({ e, regie }: { e: EcheanceAffichee; regie: EcheancesRegie }) {
  const etat = etatEcheance(e, regie.etat);
  return <Text style={[s.etat, { color: TONS[etat.ton] }]}>{etat.libelle}</Text>;
}

export function EcheancesRegiePanel({
  regie,
  noms,
  fmtDate,
  onOuvrir,
  editOk,
}: {
  editOk: boolean;
  regie: EcheancesRegie;
  noms: Map<string, string>;
  fmtDate: (d: string | null | undefined) => string;
  onOuvrir: (e: EcheanceAffichee) => void;
}) {
  const [tout, setTout] = useState(false);
  const [historique, setHistorique] = useState(false);
  const { etat, cache, echeances } = regie;
  if (etat === 'non_relie') return null;

  const enAttente = cache.attente.filter((c) => !c.refus).length;
  const piecesAttente = cache.pieces.filter((p) => !p.refus).length;
  const orphelins = controlesOrphelins(cache);
  const piecesSeules = piecesOrphelines(cache);
  const enCours = (e: EcheanceAffichee) => e.aFaire || !!e.local || e.piecesEnAttente.length > 0;
  const aFaire = echeances.filter(enCours);
  const passees = echeances.filter((e) => !enCours(e)).reverse();
  const visibles = historique ? passees : aFaire;
  const couleur = etat === 'a_jour' ? Colors.green : etat === 'refuse' ? Colors.red : etat === 'en_cours' ? Colors.blue : Colors.yellow;

  return (
    <View style={s.wrap}>
      <View style={s.head}>
        <Text style={s.title}>ÉCHÉANCES RÉGIE-TECH</Text>
        <Text style={s.count}>{aFaire.length}</Text>
      </View>
      <View style={s.syncRow}>
        {etat === 'en_cours' ? <ActivityIndicator size="small" color={couleur} /> : <View style={[s.dot, { backgroundColor: couleur }]} />}
        <Text style={[s.sync, { color: couleur }]}>{libelleSync(etat, cache.recuLe, enAttente, piecesAttente)}</Text>
        <TouchableOpacity
          style={s.btn}
          onPress={() => void regie.synchroniser()}
          disabled={etat === 'en_cours'}
          accessibilityRole="button"
        >
          <Text style={s.btnText}>Synchroniser</Text>
        </TouchableOpacity>
      </View>

      {orphelins.map((c) => (
        <Card key={c.controleId}>
          <Text style={s.name}>{noms.get(c.materielId) ?? 'Matériel'}</Text>
          <Text style={s.sub}>Contrôle du {fmtDate(c.dateReelle)}</Text>
          <Text style={[s.etat, { color: c.refus ? Colors.red : Colors.yellow }]}>
            {c.refus ? `Refusé par Régie-Tech : ${c.refus}` : 'Contrôle en attente d’envoi'}
          </Text>
          {c.refus ? (
            <TouchableOpacity style={[s.btn, s.btnAlone]} onPress={() => void regie.abandonner(c.controleId)}>
              <Text style={s.btnText}>Retirer ce contrôle</Text>
            </TouchableOpacity>
          ) : null}
        </Card>
      ))}

      {controlesSpontanesEnAttente(cache).map((c) => (
        <Card key={c.controleId}>
          <Text style={s.name}>{noms.get(c.materielId) ?? 'Matériel'}</Text>
          <Text style={s.sub}>Contrôle spontané du {fmtDate(c.dateReelle)}</Text>
          <Text style={[s.etat, { color: c.refus ? Colors.red : Colors.yellow }]}>
            {c.refus ? `Refusé par Régie-Tech : ${c.refus}` : 'Contrôle en attente d’envoi'}
          </Text>
          {c.refus ? (
            <TouchableOpacity style={[s.btn, s.btnAlone]} onPress={() => void regie.abandonner(c.controleId)}>
              <Text style={s.btnText}>Retirer ce contrôle</Text>
            </TouchableOpacity>
          ) : null}
        </Card>
      ))}

      {cache.spontanes.slice(0, 5).map((c) => (
        <Card key={c.controleId}>
          <Text style={s.name}>{noms.get(c.materielId) ?? 'Matériel'}</Text>
          <Text style={s.sub}>
            Contrôle spontané du {fmtDate(c.dateReelle)} · {NATURE_LABELS[c.nature] ?? c.nature} ·{' '}
            {RESULTAT_LABELS[c.resultat as ResultatControle] ?? c.resultat}
          </Text>
          <Text style={[s.etat, { color: Colors.green }]}>Signalé à Régie-Tech</Text>
          {c.proposition ? (
            <Text style={s.sub}>Date proposée : {fmtDate(c.proposition)} · en attente de validation</Text>
          ) : null}
        </Card>
      ))}

      {piecesSeules.length ? (
        <Card>
          <Text style={s.name}>Pièces de contrôle à envoyer</Text>
          <PiecesEnAttente pieces={piecesSeules} regie={regie} editOk={editOk} />
        </Card>
      ) : null}

      {passees.length ? (
        <View style={s.tabs}>
          {[
            { h: false, l: `À faire (${aFaire.length})` },
            { h: true, l: `Réalisées ou annulées (${passees.length})` },
          ].map((o) => (
            <TouchableOpacity
              key={o.l}
              style={[s.tab, historique === o.h && s.tabOn]}
              onPress={() => {
                setHistorique(o.h);
                setTout(false);
              }}
            >
              <Text style={[s.tabText, historique === o.h && s.tabTextOn]}>{o.l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {!visibles.length && etat !== 'en_cours' ? (
        <Text style={s.empty}>
          {historique
            ? 'Aucune échéance réalisée ou annulée récemment.'
            : 'Aucune échéance Régie-Tech à réaliser. Les contrôles programmés dans Régie-Tech pour un matériel apparaîtront ici.'}
        </Text>
      ) : null}

      {(tout ? visibles : visibles.slice(0, APERCU)).map((e) => {
        const fait = e.local ?? e.realisation;
        return (
          <Card key={e.echeanceId} onPress={() => onOuvrir(e)}>
            <View style={s.row}>
              <Text style={s.name}>{noms.get(e.materielId) ?? e.designation}</Text>
              <View style={[s.pill, e.nature === 'EPI' && s.pillEpi]}>
                <Text style={[s.pillText, e.nature === 'EPI' && { color: Colors.yellow }]}>
                  {NATURE_LABELS[e.nature] ?? e.nature}
                </Text>
              </View>
            </View>
            <Text style={s.sub}>
              {e.designation}
              {e.salle ? ` · ${e.salle}` : ''}
            </Text>
            {fait ? (
              <Text style={s.due}>
                Contrôlé le {fmtDate(fait.dateReelle)} · {RESULTAT_LABELS[fait.resultat as ResultatControle] ?? fait.resultat}
              </Text>
            ) : (
              <Text style={[s.due, e.enRetard && { color: Colors.red }]}>
                {fmtDate(e.datePrevue)} · {STATUT_LABELS[e.statut] ?? e.statut}
              </Text>
            )}
            <EtatEcheance e={e} regie={regie} />
          </Card>
        );
      })}

      {visibles.length > APERCU ? (
        <TouchableOpacity style={[s.btn, s.btnAlone]} onPress={() => setTout(!tout)}>
          <Text style={s.btnText}>{tout ? 'Réduire la liste' : `Voir les ${visibles.length} échéances`}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginBottom: 8 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { color: Colors.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  count: { color: Colors.green, fontSize: 12, fontWeight: '700' },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sync: { flex: 1, fontSize: 12, fontWeight: '600' },
  btn: { borderWidth: 1, borderColor: Colors.border, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  btnAlone: { alignSelf: 'flex-start', marginTop: 8 },
  btnText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  tab: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: Colors.bgCardAlt },
  tabOn: { backgroundColor: Colors.greenBg },
  tabText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  tabTextOn: { color: Colors.white },
  empty: { color: Colors.textMuted, fontSize: 12, lineHeight: 17, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { color: Colors.white, fontSize: 15, fontWeight: '600' },
  pill: { backgroundColor: Colors.blueBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  pillEpi: { backgroundColor: 'rgba(234, 179, 8, 0.25)' },
  pillText: { color: Colors.blue, fontSize: 10, fontWeight: '800' },
  sub: { color: Colors.textSecondary, fontSize: 12, marginTop: 4 },
  due: { color: Colors.textPrimary, fontSize: 13, marginTop: 6, fontWeight: '600' },
  etat: { fontSize: 12, marginTop: 4, fontWeight: '600' },
});
