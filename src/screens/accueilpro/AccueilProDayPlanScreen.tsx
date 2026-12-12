import React, { useCallback, useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  AccueilProEmpty,
  AccueilProLinkButton,
  AccueilProPrimaryButton,
  AccueilProScreenLayout,
  AccueilProSectionCard,
  AccueilProColors,
} from '../../components/accueilpro/AccueilProUI';
import { useLanguage } from '../../context/LanguageContext';
import { useAppAuth } from '../../context/AuthContext';
import { getApDayNote, saveApDayNote } from '../../db/accueilProDb';
import { formatDayPlanTimeRange } from '../../lib/accueilProDayPlanHelpers';
import { loadMonPlanningForDate, type MonPlanningDay } from '../../lib/accueilProMonPlanning';
import { loadProjetPersonnel, reunionsDuJour } from '../../lib/accueilProProjet';
import { reunionStatutLabel } from '../../lib/accueilProProjet.utils';
import type { ApCapiReunionRef } from '../../types/accueilPro';
import { shiftIsoDate } from '../../lib/accueilProFeuilleHelpers';
import { identityFullName } from '../../lib/accueilProMonPlanning.utils';
import { todayIsoDate } from './accueilProScreenCommon';

export default function AccueilProDayPlanScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useLanguage();
  const { user } = useAppAuth();
  const initialDate = (route.params?.date as string | undefined) ?? todayIsoDate();
  const [date, setDate] = useState(initialDate);
  const [day, setDay] = useState<MonPlanningDay | null>(null);
  const [reunions, setReunions] = useState<ApCapiReunionRef[]>([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);

  const load = useCallback(async () => {
    const [mine, dayNote, projet] = await Promise.all([
      loadMonPlanningForDate(date, user),
      getApDayNote(date),
      loadProjetPersonnel(user),
    ]);
    setDay(mine);
    setNote(dayNote?.note ?? '');
    setReunions(reunionsDuJour(projet, date));
  }, [date, user]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }, [load])
  );

  const dateLabel = useMemo(() => {
    try {
      return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return date;
    }
  }, [date]);

  const onSaveNote = async () => {
    setSavingNote(true);
    try {
      await saveApDayNote(date, note);
    } finally {
      setSavingNote(false);
    }
  };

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

  const matchedName = day?.match?.person.nom || identityFullName(day?.identity ?? { prenom: '', nom: '', email: '', displayName: '' });
  const emptyMessage =
    day?.reason === 'no-identity'
      ? t('accueilpro.myPlanning.needIdentity')
      : day?.reason === 'no-match'
        ? t('accueilpro.myPlanning.noMatch', { name: matchedName || day.identity.email || '—' })
        : t('accueilpro.myPlanning.emptyDay');

  return (
    <AccueilProScreenLayout
      backLabel={t('accueilpro.back')}
      onBack={() => navigation.goBack()}
      headerIcon={<Text style={{ fontSize: 22 }}>🗓</Text>}
      headerTitle={t('accueilpro.nav.myPlanning')}
      headerSubtitle={
        day?.match ? t('accueilpro.myPlanning.subtitleFor', { name: day.match.person.nom }) : t('accueilpro.myPlanning.subtitle')
      }
      loading={loading}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <TouchableOpacity onPress={() => setDate(d => shiftIsoDate(d, -1))} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ fontSize: 22, paddingHorizontal: 8 }}>‹</Text>
        </TouchableOpacity>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          style={{
            flex: 1,
            backgroundColor: '#fff',
            borderRadius: 8,
            borderWidth: 1,
            borderColor: AccueilProColors.borderSubtle,
            padding: 12,
          }}
        />
        <TouchableOpacity onPress={() => setDate(d => shiftIsoDate(d, 1))} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ fontSize: 22, paddingHorizontal: 8 }}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={{ backgroundColor: AccueilProColors.navy, borderRadius: 14, padding: 16, marginBottom: 16 }}>
        <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, textTransform: 'uppercase' }}>
          {t('accueilpro.feuille.dayOf')}
        </Text>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700', textTransform: 'capitalize', marginTop: 4 }}>
          {dateLabel}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginTop: 8 }}>
          {day?.match
            ? t('accueilpro.myPlanning.bannerMatch', { name: day.match.person.nom })
            : t('accueilpro.myPlanning.bannerHint')}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <AccueilProLinkButton label={t('accueilpro.nav.planning')} onPress={() => navigation.navigate('AccueilProPlanning')} />
        <AccueilProLinkButton label={t('accueilpro.nav.projet')} onPress={() => navigation.navigate('AccueilProProjet')} />
        {day?.reason !== 'ok' ?
          <AccueilProLinkButton label={t('accueilpro.myPlanning.openProfile')} onPress={openProfile} />
        : null}
      </View>

      {reunions.length ?
        <AccueilProSectionCard title={t('accueilpro.projet.daySection')}>
          {reunions.map((r, index) => (
            <View
              key={r.id}
              style={{
                paddingVertical: 12,
                borderBottomWidth: index === reunions.length - 1 ? 0 : 1,
                borderBottomColor: AccueilProColors.borderSubtle,
              }}
            >
              <Text style={{ fontWeight: '800', color: AccueilProColors.gold, fontSize: 16, marginBottom: 6 }}>
                {r.heure ?? '—'}
                {r.dureeMinutes ? ` · ${r.dureeMinutes} min` : ''}
              </Text>
              <Text style={{ fontWeight: '700', fontSize: 15, marginBottom: 4 }}>{r.titre}</Text>
              <Text style={{ fontSize: 13, color: AccueilProColors.textSecondary }}>
                {[r.lieu, reunionStatutLabel(r.statut), r.tableauNom].filter(Boolean).join(' · ')}
              </Text>
            </View>
          ))}
        </AccueilProSectionCard>
      : null}

      {!day?.slots.length ?
        <AccueilProEmpty emoji="🗓" message={emptyMessage} />
      : <AccueilProSectionCard title={t('accueilpro.myPlanning.schedule')}>
          {day.slots.map((slot, index) => (
            <View
              key={`${slot.spectacleRefId}-${slot.dateKey}-${slot.debut}-${index}`}
              style={{
                paddingVertical: 12,
                borderBottomWidth: index === day.slots.length - 1 ? 0 : 1,
                borderBottomColor: AccueilProColors.borderSubtle,
              }}
            >
              <Text style={{ fontWeight: '800', color: AccueilProColors.gold, fontSize: 16, marginBottom: 6 }}>
                {formatDayPlanTimeRange({ time_start: slot.debut, time_end: slot.fin })}
              </Text>
              <Text style={{ fontWeight: '700', fontSize: 15, marginBottom: 4 }}>{slot.titre}</Text>
              {slot.poste ?
                <Text style={{ fontSize: 13, color: AccueilProColors.textSecondary, marginBottom: 4 }}>{slot.poste}</Text>
              : null}
              <Text style={{ fontSize: 13 }}>
                {slot.spectacleTitre}
                {slot.salleNom ? ` · ${slot.salleNom}` : ''}
              </Text>
            </View>
          ))}
        </AccueilProSectionCard>}

      <AccueilProSectionCard title={t('accueilpro.feuille.notes')}>
        <TextInput
          value={note}
          onChangeText={setNote}
          onBlur={() => void onSaveNote()}
          multiline
          numberOfLines={4}
          placeholder={t('accueilpro.feuille.notesPlaceholder')}
          style={{
            backgroundColor: AccueilProColors.cream,
            borderRadius: 8,
            padding: 12,
            minHeight: 90,
            textAlignVertical: 'top',
          }}
        />
        <View style={{ marginTop: 10 }}>
          <AccueilProPrimaryButton label={t('accueilpro.save')} onPress={() => void onSaveNote()} loading={savingNote} />
        </View>
      </AccueilProSectionCard>
    </AccueilProScreenLayout>
  );
}
