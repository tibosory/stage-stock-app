// src/screens/AlertesScreen.tsx
import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, SectionList, RefreshControl, TouchableOpacity, Alert, Linking, TextInput, Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, parseISO, isValid } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { getAlertesEmail } from '../db/metadataDb';
import {
  getConsommablesAlerte,
  getMaterielsPourMaintenanceAlertes,
  getMaterielsPourVgpAlertes,
} from '../db/inventoryDb';
import { getPrets } from '../db/loanDb';
import { loadMailRecipientAlerteIds, loadNotificationPrefs } from '../lib/notificationPrefs';
import { loadUserProfile, formatMailSignature } from '../lib/userProfileStorage';
import { Consommable, Pret, Materiel } from '../types';
import { BottomModal, BtnPrimary, BtnSecondary, Card, TabScreenSafeArea } from '../components/UI';
import { vgpProchaineEcheanceIso, isVgpEnRetard, isVgpEpi } from '../lib/vgp';
import { maybeSendAutoAlertEmailsIfNeeded } from '../lib/autoAlertEmails';
import { listCapiRetroNotifications, type CapiRetroNotification } from '../db/capiRetroNotificationDb';
import {
  capiRetroNiveauColor,
  niveauLabel,
  rescheduleCapiRetroReminders,
} from '../lib/capiRetroNotifications';
import { useAppAuth } from '../context/AuthContext';
import { loadProjetPersonnel } from '../lib/accueilProProjet';
import { niveauEcheance } from '../lib/accueilProProjet.utils';
import { rescheduleCapiProjetReminders } from '../lib/capiProjetNotifications';
import {
  filterProjetNotificationsForPerson,
  listCapiProjetNotifications,
} from '../db/capiProjetNotificationDb';
import {
  openConsoFicheFromAlerte,
  openMaterielFicheFromAlerte,
  openPretFicheFromAlerte,
} from '../navigation/openFicheFromAlerte';
import { useLanguage } from '../context/LanguageContext';

type AlerteRow =
  | { type: 'pret'; data: Pret }
  | { type: 'conso'; data: Consommable }
  | { type: 'maint'; data: Materiel }
  | { type: 'vgp'; data: Materiel }
  | { type: 'capi_retro'; data: CapiRetroNotification }
  | { type: 'capi_projet'; data: { id: string; title: string; sub: string; niveau: string } };

type AlerteSection = { title: string; data: AlerteRow[] };
type AchatDraft = { id: string; selected: boolean; quantity: string };

function formatDateCourt(raw: string | undefined): string {
  if (!raw) return '';
  const d = raw.includes('T') ? parseISO(raw) : parseISO(`${raw}T12:00:00`);
  if (!isValid(d)) return raw;
  return format(d, 'd MMM yyyy', { locale: fr });
}

function formatQtyUnit(qty: number, unitRaw: string | undefined): string {
  const unit = (unitRaw ?? '').trim().toLowerCase();
  if (!unit) return String(qty);
  if (unit === 'kg' || unit === 'm' || unit === 'mètre') {
    return `${qty} ${unit}`;
  }
  const irregularPluralMap: Record<string, string> = {
    pièce: 'pièces',
    boite: 'boites',
    boîte: 'boîtes',
    rouleau: 'rouleaux',
    feuille: 'feuilles',
    litre: 'litres',
    paquet: 'paquets',
    mètre: 'mètres',
  };
  if (qty <= 1) return `${qty} ${unit}`;
  return `${qty} ${irregularPluralMap[unit] ?? `${unit}s`}`;
}

export default function AlertesScreen() {
  const { t } = useLanguage();
  const { user } = useAppAuth();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [consoBas, setConsoBas] = useState<Consommable[]>([]);
  const [pretsRetard, setPretsRetard] = useState<Pret[]>([]);
  const [maint, setMaint] = useState<Materiel[]>([]);
  const [vgp, setVgp] = useState<Materiel[]>([]);
  const [capiRetro, setCapiRetro] = useState<CapiRetroNotification[]>([]);
  const [capiProjet, setCapiProjet] = useState<Array<{ id: string; title: string; sub: string; niveau: string }>>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [destEmail, setDestEmail] = useState('');
  const [achatDrafts, setAchatDrafts] = useState<AchatDraft[]>([]);
  const [mailSeuilEnabled, setMailSeuilEnabled] = useState(true);

  const load = useCallback(async () => {
    const [conso, prets, matMaint, vgpList, capiRows, prefs, projet, projetNotifs] = await Promise.all([
      getConsommablesAlerte(),
      getPrets(),
      getMaterielsPourMaintenanceAlertes(30),
      getMaterielsPourVgpAlertes(30),
      listCapiRetroNotifications(),
      loadNotificationPrefs(),
      loadProjetPersonnel(user),
      listCapiProjetNotifications(),
    ]);
    setMailSeuilEnabled(prefs.mailSuggestionSeuil);
    setConsoBas(conso);
    setMaint(matMaint);
    setVgp(vgpList);
    setCapiRetro(capiRows);
    const projetRows: Array<{ id: string; title: string; sub: string; niveau: string }> = [];
    const now = Date.now();
    const horizon = now + 36 * 60 * 60 * 1000;
    for (const r of projet.reunions) {
      const ts = new Date(r.dateHeure).getTime();
      if (Number.isNaN(ts) || ts < now - 60 * 60 * 1000 || ts > horizon) continue;
      projetRows.push({
        id: `reu:${r.id}`,
        title: r.titre,
        sub: [r.heure, r.lieu, r.tableauNom].filter(Boolean).join(' · '),
        niveau: 'proche',
      });
    }
    for (const t of projet.taches) {
      const niv = niveauEcheance(t.dateEcheance);
      if (!niv) continue;
      projetRows.push({
        id: `tache:${t.id}`,
        title: t.titre,
        sub: [t.tableauNom, t.dateEcheance ? `Échéance ${t.dateEcheance}` : null].filter(Boolean).join(' · '),
        niveau: niv,
      });
    }
    const filtered = filterProjetNotificationsForPerson(
      projetNotifs,
      new Set(projet.taches.map((x) => x.capiRef)),
      new Set(projet.taches.map((x) => x.tableauNom)),
    );
    for (const n of filtered) {
      projetRows.push({
        id: `notif:${n.id}`,
        title: n.carteTitre || n.tableauNom || t('alerts.capiProjetTask'),
        sub: n.texte,
        niveau: n.niveau === 'commentaire' ? 'proche' : n.niveau,
      });
    }
    setCapiProjet(projetRows);
    const today = new Date().toISOString().split('T')[0];
    setPretsRetard(
      prets.filter(
        p =>
          (p.statut === 'en cours' || p.statut === 'en retard') &&
          p.retour_prevu &&
          p.retour_prevu < today
      )
    );
  }, [user, t]);

  useFocusEffect(
    useCallback(() => {
      load();
      void maybeSendAutoAlertEmailsIfNeeded();
      void rescheduleCapiRetroReminders();
      void rescheduleCapiProjetReminders();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const recommendedQty = useCallback((c: Consommable) => {
    const target = Math.max(c.seuil_minimum * 2, c.seuil_minimum + 1);
    return Math.max(1, Math.ceil(target - c.stock_actuel));
  }, []);

  const openOrderModal = useCallback(async () => {
    const [recipIds, alertList] = await Promise.all([loadMailRecipientAlerteIds(), getAlertesEmail()]);
    const pick = recipIds.length ? alertList.filter(a => recipIds.includes(a.id)) : alertList;
    const emails = pick.map(a => a.email.trim()).filter(Boolean);
    setDestEmail(emails.join(', '));
    const rows: AchatDraft[] = consoBas.map(c => ({
      id: c.id,
      selected: true,
      quantity: String(recommendedQty(c)),
    }));
    setAchatDrafts(rows);
    setOrderModalOpen(true);
  }, [consoBas, recommendedQty]);

  const updateDraft = useCallback((id: string, patch: Partial<AchatDraft>) => {
    setAchatDrafts(prev => prev.map(r => (r.id === id ? { ...r, ...patch } : r)));
  }, []);

  const composePurchaseMail = useCallback(async () => {
    const selected = consoBas
      .map(c => {
        const draft = achatDrafts.find(r => r.id === c.id);
        const qty = Math.max(0, Number(draft?.quantity ?? 0) || 0);
        return { conso: c, selected: !!draft?.selected, qty };
      })
      .filter(row => row.selected && row.qty > 0);

    if (selected.length === 0) {
      Alert.alert(t('alerts.noLine'), t('alerts.noLineBody'));
      return;
    }

    const profile = await loadUserProfile();
    const sig = formatMailSignature(profile);
    const placeholderSig =
      '[Votre nom]\n[Votre fonction]\n[Votre entreprise]\n[Vos coordonnées]';
    const bulletLines = selected.map(({ conso, qty }) => {
      const ref = conso.reference?.trim() ? ` — ref. ${conso.reference.trim()}` : '';
      return `- ${conso.nom}${ref} — ${formatQtyUnit(qty, conso.unite)}`;
    });

    const subject = '[CATRACK Pro] Demande de devis — fournitures';
    const body = [
      'Bonjour,',
      '',
      'Je souhaiterais avoir un devis pour l’achat des fournitures suivantes :',
      '',
      ...bulletLines,
      '',
      'Je vous serais reconnaissant(e) de bien vouloir m’indiquer les prix, les délais de livraison ainsi que les éventuelles conditions commerciales associées.',
      '',
      'Je vous remercie par avance pour votre retour.',
      '',
      'Cordialement,',
      '',
      sig.trim() ? sig : placeholderSig,
    ].join('\n');

    const to = destEmail.trim();
    if (!to) {
      Alert.alert(t('alerts.recipient'), t('alerts.recipientBody'));
      return;
    }
    const url = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const ok = await Linking.canOpenURL(url);
    if (!ok) {
      Alert.alert(t('alerts.noMailClient'), t('alerts.noMailClientBody'));
      return;
    }
    await Linking.openURL(url);
    setOrderModalOpen(false);
  }, [achatDrafts, consoBas, destEmail]);

  const vgpEpi = useMemo(() => vgp.filter(isVgpEpi), [vgp]);
  const vgpAutres = useMemo(() => vgp.filter(m => !isVgpEpi(m)), [vgp]);
  const openMaterielForEdit = useCallback(
    (materielId: string) => {
      openMaterielFicheFromAlerte(navigation, materielId, 'stock');
    },
    [navigation]
  );
  const openPretForEdit = useCallback(
    (pretId: string) => {
      openPretFicheFromAlerte(navigation, pretId);
    },
    [navigation]
  );
  const openConsoForEdit = useCallback(
    (consoId: string) => {
      openConsoFicheFromAlerte(navigation, consoId);
    },
    [navigation]
  );

  const total = capiRetro.length + capiProjet.length + consoBas.length + pretsRetard.length + maint.length + vgp.length;
  const bottomSafePad =
    Platform.OS === 'android' ? Math.max(insets.bottom, 64) : Math.max(insets.bottom, 16);

  const sections = useMemo(() => {
    const out: AlerteSection[] = [];
    if (capiRetro.length) {
      out.push({
        title: t('alerts.capiRetroSection'),
        data: capiRetro.map((n) => ({ type: 'capi_retro' as const, data: n })),
      });
    }
    if (capiProjet.length) {
      out.push({
        title: t('alerts.capiProjetSection'),
        data: capiProjet.map((n) => ({ type: 'capi_projet' as const, data: n })),
      });
    }
    if (pretsRetard.length) {
      out.push({
        title: 'PRÊTS EN RETARD',
        data: pretsRetard.map(p => ({ type: 'pret' as const, data: p })),
      });
    }
    if (consoBas.length) {
      out.push({
        title: 'STOCKS CONSOMMABLES FAIBLES',
        data: consoBas.map(c => ({ type: 'conso' as const, data: c })),
      });
    }
    if (maint.length) {
      out.push({
        title: 'MAINTENANCE / VALIDITÉ (30 J)',
        data: maint.map(m => ({ type: 'maint' as const, data: m })),
      });
    }
    if (vgpEpi.length) {
      out.push({
        title: 'VGP — EPI (30 J)',
        data: vgpEpi.map(m => ({ type: 'vgp' as const, data: m })),
      });
    }
    if (vgpAutres.length) {
      out.push({
        title: 'VGP — AUTRES ÉQUIPEMENTS (30 J)',
        data: vgpAutres.map(m => ({ type: 'vgp' as const, data: m })),
      });
    }
    return out;
  }, [capiRetro, capiProjet, pretsRetard, consoBas, maint, vgpEpi, vgpAutres, t]);

  return (
    <TabScreenSafeArea style={s.container}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 }}>
        <View style={s.header}>
          <Text style={{ fontSize: 22, color: Colors.green }}>🔔</Text>
          <Text style={s.title}>{t('alerts.title')}</Text>
          {total > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{total}</Text>
            </View>
          )}
        </View>
        {consoBas.length > 0 && mailSeuilEnabled && (
          <TouchableOpacity style={s.purchaseBtn} onPress={() => void openOrderModal()} activeOpacity={0.8}>
            <Text style={s.purchaseBtnText}>{t('alerts.preparePurchase')} ({consoBas.length})</Text>
          </TouchableOpacity>
        )}
      </View>

      {total === 0 ? (
        <View style={[s.empty, { paddingHorizontal: 20 }]}>
          <Text style={{ fontSize: 48 }}>✅</Text>
          <Text style={{ color: Colors.textMuted, marginTop: 12, fontSize: 16 }}>{t('alerts.none')}</Text>
          <Text style={{ color: Colors.textMuted, marginTop: 4, fontSize: 13 }}>
            {t('alerts.noneHint')}
          </Text>
        </View>
      ) : (
        <SectionList<AlerteRow, AlerteSection>
          sections={sections}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 + bottomSafePad }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.green} />}
          keyExtractor={(item: AlerteRow) => `${item.type}-${item.data.id}`}
          renderSectionHeader={({ section }: { section: AlerteSection }) => {
            const isCapi = section.title === t('alerts.capiRetroSection');
            const isProjet = section.title === t('alerts.capiProjetSection');
            const icon = isProjet ? '📌 '
              : isCapi ? '📋 '
              : section.title.startsWith('PRÊTS') ? '⚠️ '
              : section.title.startsWith('MAINT') ? '🔧 '
              : section.title.startsWith('VGP') ? '📅 '
              : '📦 ';
            const showCount = isCapi || isProjet || section.title.startsWith('STOCKS') || section.title.startsWith('MAINT') || section.title.startsWith('VGP');
            return (
              <Text style={s.sectionLabel}>
                {icon}{section.title}{showCount ? ` (${section.data.length})` : ''}
              </Text>
            );
          }}
          renderItem={({ item }: { item: AlerteRow }) => {
            if (item.type === 'capi_projet') {
              const n = item.data;
              const border = capiRetroNiveauColor(n.niveau);
              return (
                <Card style={[s.alertCard, { borderColor: border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 20 }}>📌</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.alertName}>{n.title}</Text>
                      {n.sub ? <Text style={s.alertSub}>{n.sub}</Text> : null}
                      <Text style={s.alertSub}>{niveauLabel(n.niveau)}</Text>
                    </View>
                  </View>
                </Card>
              );
            }
            if (item.type === 'capi_retro') {
              const n = item.data;
              const border = capiRetroNiveauColor(n.niveau);
              return (
                <Card style={[s.alertCard, { borderColor: border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 20 }}>📋</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.alertName}>{n.spectacleTitre || t('alerts.capiRetroSpectacle')}</Text>
                      <Text style={s.alertSub}>{n.actionLibelle}</Text>
                      <Text style={s.alertSub}>
                        {niveauLabel(n.niveau)}
                        {n.dateEcheance ? ` · ${formatDateCourt(n.dateEcheance)}` : ''}
                        {n.joursRestants != null && n.joursRestants < 0
                          ? ` · retard ${-n.joursRestants} j`
                          : n.joursRestants != null
                            ? ` · J-${n.joursRestants}`
                            : ''}
                        {n.pole ? ` · ${n.pole}` : ''}
                      </Text>
                    </View>
                  </View>
                </Card>
              );
            }
            if (item.type === 'vgp') {
              const m = item.data;
              const proch = vgpProchaineEcheanceIso(m);
              const retard = isVgpEnRetard(m);
              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openMaterielFicheFromAlerte(navigation, m.id, 'vgp')}
                >
                  <Card style={[s.alertCard, { borderColor: retard ? Colors.red : Colors.yellow }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ fontSize: 20 }}>📅</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={s.alertName}>
                          {m.nom}
                          {isVgpEpi(m) ? ' · EPI' : ''}
                        </Text>
                        <Text style={s.alertSub}>
                          {m.vgp_libelle ? `${m.vgp_libelle} · ` : ''}
                          {proch ? `Échéance : ${formatDateCourt(proch)}` : 'À compléter ou visite à planifier'}
                          {m.vgp_periodicite_jours ? ` · tous les ${m.vgp_periodicite_jours} j` : ''}
                        </Text>
                      </View>
                      {retard && (
                        <View style={[s.pill, { backgroundColor: Colors.red }]}>
                          <Text style={s.pillText}>Due</Text>
                        </View>
                      )}
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            }
            if (item.type === 'maint') {
              const m = item.data;
              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openMaterielForEdit(m.id)}
                >
                  <Card style={[s.alertCard, { borderColor: Colors.yellow }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ fontSize: 20 }}>🔧</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={s.alertName}>{m.nom}</Text>
                        <Text style={s.alertSub}>
                          {m.prochain_controle ? `Dernière maintenance : ${formatDateCourt(m.prochain_controle)}` : 'Maintenance jamais horodatée'}
                          {m.intervalle_controle_jours ? ` · Tous les ${m.intervalle_controle_jours} j` : ''}
                          {m.maintenance_todo ? ` · À faire : ${m.maintenance_todo}` : ''}
                        </Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            }
            if (item.type === 'pret') {
              const pret = item.data;
              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openPretForEdit(pret.id)}
                >
                  <Card style={s.alertCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={{ fontSize: 20 }}>⚠️</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={s.alertName}>{pret.emprunteur}</Text>
                        <Text style={s.alertSub}>
                          Retour prévu : {formatDateCourt(pret.retour_prevu)}
                          {pret.organisation ? ` · ${pret.organisation}` : ''}
                        </Text>
                      </View>
                      <View style={[s.pill, { backgroundColor: Colors.red }]}>
                        <Text style={s.pillText}>En retard</Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            }

            const conso = item.data;
            const isEmpty = conso.stock_actuel === 0;
            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => openConsoForEdit(conso.id)}
              >
                <Card style={s.alertCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 20 }}>⚠️</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.alertName}>{conso.nom}</Text>
                      <Text style={s.alertSub}>{conso.reference ?? ' '}</Text>
                    </View>
                    <View style={[s.pill, { backgroundColor: isEmpty ? Colors.red : Colors.yellow }]}>
                      <Text style={s.pillText}>{conso.stock_actuel} / {conso.seuil_minimum}</Text>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          }}
        />
      )}
      <BottomModal
        visible={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        title={t('alerts.purchaseModal')}
      >
        <Text style={s.modalHint}>
          {t('alerts.modalHint')}
        </Text>
        <Text style={s.modalLabel}>{t('alerts.recipientOptional')}</Text>
        <TextInput
          style={s.mailInput}
          value={destEmail}
          onChangeText={setDestEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder={t('alerts.mailPlaceholder')}
          placeholderTextColor={Colors.textMuted}
        />
        <View style={s.bulkRow}>
          <TouchableOpacity
            style={s.bulkBtn}
            onPress={() => setAchatDrafts(prev => prev.map(r => ({ ...r, selected: true })))}
          >
            <Text style={s.bulkBtnText}>{t('common.selectAll')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.bulkBtn}
            onPress={() => setAchatDrafts(prev => prev.map(r => ({ ...r, selected: false })))}
          >
            <Text style={s.bulkBtnText}>{t('common.unselectAll')}</Text>
          </TouchableOpacity>
        </View>
        {consoBas.map(c => {
          const draft = achatDrafts.find(r => r.id === c.id);
          const selected = !!draft?.selected;
          return (
            <View key={c.id} style={[s.lineRow, selected && s.lineRowActive]}>
              <TouchableOpacity
                style={s.checkbox}
                onPress={() => updateDraft(c.id, { selected: !selected })}
              >
                <Text style={s.checkboxText}>{selected ? '✓' : ''}</Text>
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={s.lineTitle}>{c.nom}</Text>
                <Text style={s.lineSub}>
                  {t('alerts.stockThreshold', { stock: c.stock_actuel, threshold: c.seuil_minimum })}
                  {c.fournisseur ? ` · ${c.fournisseur}` : ''}
                </Text>
              </View>
              <TextInput
                style={s.qtyInput}
                value={draft?.quantity ?? String(recommendedQty(c))}
                keyboardType="number-pad"
                onChangeText={(t) => updateDraft(c.id, { quantity: t.replace(/[^0-9]/g, '') })}
              />
            </View>
          );
        })}
        <View style={{ flexDirection: 'row', marginTop: 16 }}>
          <BtnSecondary label={t('common.cancel')} onPress={() => setOrderModalOpen(false)} />
          <BtnPrimary label={t('alerts.openMail')} onPress={composePurchaseMail} />
        </View>
      </BottomModal>
    </TabScreenSafeArea>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  title: { color: Colors.white, fontSize: 22, fontWeight: '800' },
  purchaseBtn: {
    backgroundColor: Colors.bgElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  purchaseBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  badge: {
    backgroundColor: Colors.red, borderRadius: 12,
    minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
  },
  badgeText: { color: Colors.white, fontSize: 12, fontWeight: '800' },
  sectionLabel: {
    color: Colors.textMuted, fontSize: 11, fontWeight: '700',
    letterSpacing: 1, marginBottom: 10,
  },
  alertCard: { borderWidth: 1, borderColor: Colors.red },
  alertName: { color: Colors.white, fontSize: 15, fontWeight: '600' },
  alertSub: { color: Colors.textSecondary, fontSize: 12, marginTop: 2 },
  pill: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { color: Colors.white, fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 48 },
  modalHint: { color: Colors.textSecondary, marginBottom: 10, fontSize: 13 },
  modalLabel: { color: Colors.textPrimary, marginBottom: 6, fontWeight: '600' },
  mailInput: {
    backgroundColor: Colors.bgInput,
    borderWidth: 1,
    borderColor: Colors.bgInputBorder,
    borderRadius: 10,
    color: Colors.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  bulkRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  bulkBtn: {
    flex: 1,
    backgroundColor: Colors.bgInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  bulkBtnText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  lineRowActive: { backgroundColor: Colors.bgCardAlt },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxText: { color: Colors.white, fontWeight: '700' },
  lineTitle: { color: Colors.white, fontWeight: '600' },
  lineSub: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  qtyInput: {
    width: 64,
    backgroundColor: Colors.bgInput,
    borderWidth: 1,
    borderColor: Colors.bgInputBorder,
    borderRadius: 8,
    color: Colors.white,
    textAlign: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    fontWeight: '700',
  },
});
