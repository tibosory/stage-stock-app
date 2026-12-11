import React, { useCallback, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { EventTeamSmsComposer } from '../../components/accueilpro/EventTeamSmsComposer';
import { AccueilProContactCard } from '../../components/accueilpro/AccueilProContactCard';
import {
  AccueilProChip,
  AccueilProFormCard,
  AccueilProLinkButton,
  AccueilProPrimaryButton,
  AccueilProScreenLayout,
  apStyles,
} from '../../components/accueilpro/AccueilProUI';
import { Spacing } from '../../theme/spacing';
import { useLanguage } from '../../context/LanguageContext';
import {
  findApRoomInspection,
  getApEvent,
  listApEventPersonnel,
  resolveSpacesForEvent,
} from '../../db/accueilProDb';
import { contactFieldLabelsFromT, eventPersonnelContactLines } from '../../lib/accueilProContactDisplay';
import { getApCapiDossierRefBySpectacleRefId } from '../../db/capiAccueilProRefDb';
import {
  AccueilProCapiBriefPanel,
  AccueilProCapiDossierPanel,
  AccueilProCapiMaterielPanel,
  AccueilProCapiTechniquePanel,
} from '../../components/accueilpro/AccueilProCapiDossierPanel';
import type {
  ApCapiDossierRef,
  ApEvent,
  ApEventPersonnel,
  ApInspectionKind,
  ApRoomInspection,
  ApSpace,
} from '../../types/accueilPro';
import { parsePhotosJson } from '../../modules/accueilpro/constants/inspectionChecklist';

type EventTabId = 'brief' | 'equipe' | 'compagnie' | 'technique' | 'materiel' | 'edl';

export default function AccueilProEventDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useLanguage();
  const eventId = route.params?.id as string;
  const [tab, setTab] = useState<EventTabId>('brief');
  const [event, setEvent] = useState<ApEvent | null>(null);
  const [spaces, setSpaces] = useState<ApSpace[]>([]);
  const [team, setTeam] = useState<ApEventPersonnel[]>([]);
  const [capiDossier, setCapiDossier] = useState<ApCapiDossierRef | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [smsOpen, setSmsOpen] = useState(false);

  const contactFieldLabels = useMemo(() => contactFieldLabelsFromT(t), [t]);
  const smsLabels = useMemo(
    () => ({
      title: t('accueilpro.eventTeam.smsTitle'),
      hint: t('accueilpro.eventTeam.smsHint'),
      fieldMessage: t('accueilpro.eventTeam.smsFieldMessage'),
      placeholder: t('accueilpro.eventTeam.smsPlaceholder'),
      recipients: t('accueilpro.eventTeam.smsRecipients'),
      withoutPhone: t('accueilpro.eventTeam.smsWithoutPhone'),
      send: t('accueilpro.eventTeam.smsSend'),
      cancel: t('accueilpro.cancel'),
      errEmpty: t('accueilpro.eventTeam.smsErrEmpty'),
      noPhones: t('accueilpro.eventTeam.smsNoPhones'),
      unavailable: t('accueilpro.eventTeam.smsUnavailable'),
      quickBreak: t('accueilpro.eventTeam.smsQuickBreak'),
      quickStart: t('accueilpro.eventTeam.smsQuickStart'),
    }),
    [t]
  );

  const load = useCallback(async () => {
    try {
      const ev = await getApEvent(eventId);
      setEvent(ev);
      if (ev) {
        const [sp, tp, dossier] = await Promise.all([
          resolveSpacesForEvent(ev),
          listApEventPersonnel(eventId),
          ev.capi_spectacle_ref_id
            ? getApCapiDossierRefBySpectacleRefId(ev.capi_spectacle_ref_id)
            : Promise.resolve(null),
        ]);
        setSpaces(sp);
        setTeam(tp);
        setCapiDossier(dossier);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const tabs: { id: EventTabId; label: string }[] = [
    { id: 'brief', label: t('accueilpro.eventTab.brief') },
    { id: 'equipe', label: t('accueilpro.eventTab.team') },
    { id: 'compagnie', label: t('accueilpro.eventTab.compagnie') },
    { id: 'technique', label: t('accueilpro.eventTab.technique') },
    { id: 'materiel', label: t('accueilpro.eventTab.materiel') },
    { id: 'edl', label: t('accueilpro.eventTab.edl') },
  ];

  return (
    <AccueilProScreenLayout
      backLabel={t('accueilpro.back')}
      onBack={() => navigation.goBack()}
      headerIcon={<Text style={{ fontSize: 22 }}>📅</Text>}
      headerTitle={event?.name ?? t('accueilpro.events.title')}
      headerRightLabel={event && !event.capi_spectacle_ref_id ? t('accueilpro.edit') : undefined}
      onHeaderRight={
        event && !event.capi_spectacle_ref_id
          ? () => navigation.navigate('AccueilProEventEdit', { id: event.id })
          : undefined
      }
      loading={loading || !event}
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
    >
      {event ?
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 }}>
            {tabs.map(item => (
              <AccueilProChip
                key={item.id}
                label={item.label}
                selected={tab === item.id}
                onPress={() => setTab(item.id)}
              />
            ))}
          </View>

          {tab === 'brief' ?
            <>
              <AccueilProCapiBriefPanel dossier={capiDossier} />
              <AccueilProLinkButton
                label={t('accueilpro.feuille.openEvent')}
                onPress={() => navigation.navigate('AccueilProFeuilleRouteEvent', { eventId: event.id })}
              />
              {event.capi_spectacle_ref_id ? (
                <AccueilProLinkButton
                  label={t('accueilpro.eventTab.documents')}
                  onPress={() =>
                    navigation.navigate('AccueilProCapiDocuments', {
                      spectacleRefId: event.capi_spectacle_ref_id,
                      eventName: event.name,
                    })
                  }
                />
              ) : null}
            </>
          : null}

          {tab === 'equipe' ?
            <>
              {team.length > 0 ?
                <AccueilProPrimaryButton
                  label={t('accueilpro.eventTeam.smsAll')}
                  onPress={() => setSmsOpen(true)}
                  style={{ marginBottom: Spacing.md }}
                />
              : null}
              {team.length === 0 ?
                <Text style={apStyles.empty}>{t('accueilpro.eventTeam.empty')}</Text>
              : team.map(m => (
                  <AccueilProContactCard
                    key={m.id}
                    displayName={m.name.trim()}
                    badge={m.id.startsWith('capi-eq:') ? t('accueilpro.eventTab.planned') : null}
                    lines={eventPersonnelContactLines(m, contactFieldLabels)}
                    phone={m.phone}
                    email={m.email}
                    emailSubject={`Accueil · ${m.name}`}
                  />
                ))
              }
            </>
          : null}

          {tab === 'compagnie' ?
            <AccueilProCapiDossierPanel dossier={capiDossier} />
          : null}

          {tab === 'technique' ?
            <AccueilProCapiTechniquePanel dossier={capiDossier} />
          : null}

          {tab === 'materiel' ?
            <AccueilProCapiMaterielPanel dossier={capiDossier} />
          : null}

          {tab === 'edl' ?
            <>
              <AccueilProLinkButton
                label={t('accueilpro.edlCompare.open')}
                onPress={() => navigation.navigate('AccueilProEventInspectionCompare', { eventId })}
              />
              <View style={apStyles.sectionHeader}>
                <Text style={apStyles.sectionTitle}>{t('accueilpro.inspection.section')}</Text>
              </View>
              {spaces.length === 0 ?
                <Text style={apStyles.empty}>{t('accueilpro.spaces.empty')}</Text>
              : spaces.map(sp => (
                <AccueilProFormCard key={sp.id} style={{ marginBottom: Spacing.sm }}>
                  <Text style={apStyles.rowTitle}>{sp.name}</Text>
                  <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm }}>
                    <InspectionBtn
                      eventId={eventId}
                      spaceId={sp.id}
                      type="entrée"
                      label={t('accueilpro.inspection.entry')}
                      navigation={navigation}
                    />
                    <InspectionBtn
                      eventId={eventId}
                      spaceId={sp.id}
                      type="sortie"
                      label={t('accueilpro.inspection.exit')}
                      navigation={navigation}
                    />
                  </View>
                </AccueilProFormCard>
              ))}
            </>
          : null}
        </>
      : null}

      <EventTeamSmsComposer
        visible={smsOpen}
        team={team}
        eventName={event?.name}
        labels={smsLabels}
        errTitle={t('accueilpro.orgs.errTitle')}
        onClose={() => setSmsOpen(false)}
      />
    </AccueilProScreenLayout>
  );
}

function InspectionBtn({
  eventId,
  spaceId,
  type,
  label,
  navigation,
}: {
  eventId: string;
  spaceId: string;
  type: ApInspectionKind;
  label: string;
  navigation: { navigate: (a: string, b: object) => void };
}) {
  const [done, setDone] = React.useState(false);
  const [photoCount, setPhotoCount] = React.useState(0);
  React.useEffect(() => {
    void findApRoomInspection(eventId, spaceId, type).then((i: ApRoomInspection | null) => {
      setDone(i?.status === 'terminé');
      setPhotoCount(i ? parsePhotosJson(i.photos).length : 0);
    });
  }, [eventId, spaceId, type]);

  return (
    <TouchableOpacity
      style={[apStyles.inspBtn, done && apStyles.inspDone]}
      onPress={() => navigation.navigate('AccueilProInspectionEdit', { eventId, spaceId, type })}
    >
      <Text style={apStyles.inspText}>
        {label}
        {done ? ' ✓' : ''}
        {photoCount > 0 ? ` · ${photoCount} 📷` : ''}
      </Text>
    </TouchableOpacity>
  );
}
