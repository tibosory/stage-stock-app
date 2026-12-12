import React, { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  AccueilProChip,
  AccueilProEmpty,
  AccueilProLinkButton,
  AccueilProListRow,
  AccueilProScreenLayout,
  AccueilProSectionCard,
} from '../../components/accueilpro/AccueilProUI';
import { useLanguage } from '../../context/LanguageContext';
import { useAppAuth } from '../../context/AuthContext';
import { loadProjetPersonnel, type ProjetPersonnel } from '../../lib/accueilProProjet';
import {
  niveauEcheance,
  reunionStatutLabel,
  rolePersonneLabel,
  tachePrioriteLabel,
} from '../../lib/accueilProProjet.utils';
import { identityFullName } from '../../lib/accueilProMonPlanning.utils';
import type { ApCapiReunionRef, ApCapiTacheRef } from '../../types/accueilPro';

type Tab = 'reunions' | 'taches';

function formatWhen(r: ApCapiReunionRef): string {
  const parts = [r.dateKey, r.heure].filter(Boolean);
  try {
    const d = new Date(r.dateHeure);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    /* date_heure invalide */
  }
  return parts.join(' · ') || '—';
}

function reunionMeta(r: ApCapiReunionRef): string {
  const bits = [formatWhen(r), r.lieu, reunionStatutLabel(r.statut), r.tableauNom, r.spectacleTitre].filter(Boolean);
  return bits.join(' · ');
}

function tacheMeta(t: ApCapiTacheRef): string {
  const niv = niveauEcheance(t.dateEcheance);
  const nivLabel = niv === 'retard' ? 'En retard' : niv === 'urgent' ? 'Urgent' : niv === 'proche' ? 'Proche' : null;
  const bits = [
    t.tableauNom,
    t.listeNom,
    tachePrioriteLabel(t.priorite),
    t.dateEcheance ? `Échéance ${t.dateEcheance}` : null,
    nivLabel,
  ].filter(Boolean);
  return bits.join(' · ');
}

function tacheBorder(t: ApCapiTacheRef): string | undefined {
  const n = niveauEcheance(t.dateEcheance);
  if (n === 'retard') return '#c0392b';
  if (n === 'urgent') return '#e67e22';
  if (n === 'proche') return '#f1c40f';
  return undefined;
}

export default function AccueilProProjetScreen() {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { user } = useAppAuth();
  const [tab, setTab] = useState<Tab>('reunions');
  const [projet, setProjet] = useState<ProjetPersonnel | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setProjet(await loadProjetPersonnel(user));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }, [load]),
  );

  const openProfile = () => {
    type Nav = { getParent?: () => Nav | undefined; navigate: (n: string) => void };
    let nav: Nav = navigation;
    for (let i = 0; i < 8; i++) {
      const p = nav.getParent?.();
      if (!p) break;
      nav = p;
    }
    nav.navigate('ProfileEditor');
  };

  const matchedName =
    projet?.match?.person.nom ||
    identityFullName(projet?.identity ?? { prenom: '', nom: '', email: '', displayName: '' });

  const emptyMessage =
    projet?.reason === 'no-identity'
      ? t('accueilpro.projet.needIdentity')
      : projet?.reason === 'no-match'
        ? t('accueilpro.projet.noMatch', { name: matchedName || projet.identity.email || '—' })
        : tab === 'reunions'
          ? t('accueilpro.projet.emptyReunions')
          : t('accueilpro.projet.emptyTaches');

  const upcomingReunions = useMemo(() => {
    const now = Date.now() - 2 * 60 * 60 * 1000;
    return (projet?.reunions ?? []).filter((r) => {
      const ts = new Date(r.dateHeure).getTime();
      return Number.isNaN(ts) || ts >= now;
    });
  }, [projet]);

  const pastReunions = useMemo(() => {
    const ids = new Set(upcomingReunions.map((r) => r.id));
    return (projet?.reunions ?? []).filter((r) => !ids.has(r.id));
  }, [projet, upcomingReunions]);

  const taches = projet?.taches ?? [];

  const renderReunion = (r: ApCapiReunionRef) => {
    const roles = r.participants
      .map((p) => rolePersonneLabel(p.role))
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
    return (
      <AccueilProListRow
        key={r.id}
        title={r.titre}
        meta={[reunionMeta(r), roles].filter(Boolean).join('\n')}
        showChevron={false}
      />
    );
  };

  const renderTache = (t: ApCapiTacheRef) => (
    <AccueilProListRow
      key={t.id}
      title={t.titre}
      meta={tacheMeta(t)}
      accentColor={tacheBorder(t)}
      showChevron={false}
    />
  );

  return (
    <AccueilProScreenLayout
      backLabel={t('accueilpro.back')}
      onBack={() => navigation.goBack()}
      headerIcon={<Text style={{ fontSize: 22 }}>📌</Text>}
      headerTitle={t('accueilpro.nav.projet')}
      headerSubtitle={
        projet?.match
          ? t('accueilpro.projet.subtitleFor', { name: projet.match.person.nom })
          : t('accueilpro.projet.subtitle')
      }
      loading={loading}
    >
      {projet?.reason !== 'ok' ?
        <View style={{ marginBottom: 12 }}>
          <AccueilProLinkButton label={t('accueilpro.myPlanning.openProfile')} onPress={openProfile} />
        </View>
      : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <AccueilProChip
          label={`${t('accueilpro.projet.tabReunions')} (${upcomingReunions.length})`}
          selected={tab === 'reunions'}
          onPress={() => setTab('reunions')}
        />
        <AccueilProChip
          label={`${t('accueilpro.projet.tabTaches')} (${taches.length})`}
          selected={tab === 'taches'}
          onPress={() => setTab('taches')}
        />
      </View>

      {tab === 'reunions' ?
        !upcomingReunions.length && !pastReunions.length ?
          <AccueilProEmpty emoji="📌" message={emptyMessage} />
        : <>
            {upcomingReunions.length ?
              <AccueilProSectionCard title={t('accueilpro.projet.upcoming')}>
                {upcomingReunions.map(renderReunion)}
              </AccueilProSectionCard>
            : null}
            {pastReunions.length ?
              <AccueilProSectionCard title={t('accueilpro.projet.past')}>
                {pastReunions.map(renderReunion)}
              </AccueilProSectionCard>
            : null}
          </>
      : !taches.length ?
        <AccueilProEmpty emoji="✅" message={emptyMessage} />
      : <AccueilProSectionCard title={t('accueilpro.projet.myTasks')}>
          {taches.map(renderTache)}
        </AccueilProSectionCard>}
    </AccueilProScreenLayout>
  );
}
