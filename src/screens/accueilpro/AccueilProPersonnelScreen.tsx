import React, { useCallback, useMemo, useState } from 'react';
import { Text, FlatList, RefreshControl, View, TextInput } from 'react-native';
import { Spacing } from '../../theme/spacing';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { AccueilProContactCard } from '../../components/accueilpro/AccueilProContactCard';
import {
  AccueilProChip,
  AccueilProEmpty,
  AccueilProScreenLayout,
  AccueilProColors,
  apStyles,
} from '../../components/accueilpro/AccueilProUI';
import { useLanguage } from '../../context/LanguageContext';
import { listApCapiContactRefs } from '../../db/capiAccueilProRefDb';
import { listApPersonnel } from '../../db/accueilProDb';
import { contactFieldLabelsFromT, personnelContactLines } from '../../lib/accueilProContactDisplay';
import {
  ANNUAIRE_FILTERS,
  capiPersonnelId,
  contactMatchesAnnuaireFilter,
  contactMatchesAnnuaireSearch,
  type AnnuaireFilter,
} from '../../lib/accueilProAnnuaire.utils';
import {
  isPersonnelPermanent,
  partitionPersonnelForDirectory,
  personnelDisplayName,
} from '../../lib/accueilProPersonnelHelpers';
import type { ApCapiContactRef, ApPersonnel, ApPersonnelKind } from '../../types/accueilPro';

function annuaireFilterLabel(filter: AnnuaireFilter, t: (k: string) => string): string {
  if (filter === 'tous') return t('accueilpro.annuaire.filterAll');
  if (filter === 'PERMANENT') return t('accueilpro.annuaire.filterPermanent');
  if (filter === 'INTERMITTENT') return t('accueilpro.annuaire.filterIntermittent');
  if (filter === 'COMPAGNIE') return t('accueilpro.annuaire.filterCompany');
  if (filter === 'prestataire') return t('accueilpro.annuaire.filterVendor');
  if (filter === 'contact_utile') return t('accueilpro.annuaire.filterUseful');
  return t('accueilpro.annuaire.filterOther');
}

function contactBadge(ref: ApCapiContactRef, t: (k: string) => string): string | null {
  if (ref.kind === 'prestataire') return t('accueilpro.annuaire.filterVendor');
  if (ref.kind === 'contact_utile') return t('accueilpro.annuaire.filterUseful');
  const st = (ref.statut ?? '').toUpperCase();
  if (st === 'PERMANENT') return t('accueilpro.annuaire.filterPermanent');
  if (st === 'INTERMITTENT') return t('accueilpro.annuaire.filterIntermittent');
  if (st === 'COMPAGNIE') return t('accueilpro.annuaire.filterCompany');
  if (st === 'VACATAIRE') return t('accueilpro.annuaire.statutVacataire');
  if (st === 'INTERIM') return t('accueilpro.annuaire.statutInterim');
  if (st === 'EXTERNE') return t('accueilpro.annuaire.statutExterne');
  if (st === 'STAGIAIRE') return t('accueilpro.annuaire.statutStagiaire');
  return null;
}

export default function AccueilProPersonnelScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useLanguage();
  const kindParam = route.params?.kind as ApPersonnelKind | 'association' | undefined;
  const filterKind: ApPersonnelKind | undefined =
    kindParam === 'association' ? 'organisation' : kindParam;
  const venueId = route.params?.venueId as string | undefined;
  const organizationId = route.params?.organizationId as string | undefined;
  const isDirectory = !filterKind && !venueId && !organizationId;

  const [rows, setRows] = useState<ApPersonnel[]>([]);
  const [contacts, setContacts] = useState<ApCapiContactRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AnnuaireFilter>('tous');

  const load = useCallback(async () => {
    if (isDirectory) {
      setContacts(await listApCapiContactRefs());
      return;
    }
    const list = await listApPersonnel({ kind: filterKind, venueId, organizationId });
    const { permanent, others } = partitionPersonnelForDirectory(list);
    setRows([...permanent, ...others]);
  }, [filterKind, venueId, organizationId, isDirectory]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const title =
    isDirectory ? t('accueilpro.nav.directory')
    : filterKind === 'lieu' ? t('accueilpro.personnel.venueTitle')
    : filterKind === 'organisation' ? t('accueilpro.personnel.orgTitle')
    : t('accueilpro.nav.directory');
  const fieldLabels = useMemo(() => contactFieldLabelsFromT(t), [t]);

  const filteredContacts = useMemo(() => {
    return contacts.filter(
      c => contactMatchesAnnuaireFilter(c, filter) && contactMatchesAnnuaireSearch(c, search),
    );
  }, [contacts, filter, search]);

  if (isDirectory) {
    return (
      <AccueilProScreenLayout
        backLabel={t('accueilpro.back')}
        onBack={() => navigation.goBack()}
        headerIcon={<Text style={{ fontSize: 22 }}>📒</Text>}
        headerTitle={title}
        headerSubtitle={t('accueilpro.annuaire.subtitle', { n: String(filteredContacts.length) })}
        loading={loading}
        scroll={false}
      >
        <View style={{ paddingHorizontal: 16, paddingBottom: 8, backgroundColor: AccueilProColors.cream }}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('accueilpro.annuaire.search')}
            placeholderTextColor={AccueilProColors.textMuted}
            style={{
              backgroundColor: '#fff',
              borderRadius: 8,
              borderWidth: 1,
              borderColor: AccueilProColors.borderSubtle,
              paddingHorizontal: 12,
              paddingVertical: 10,
              marginBottom: 8,
            }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {ANNUAIRE_FILTERS.map(k => (
              <AccueilProChip
                key={k}
                label={annuaireFilterLabel(k, t)}
                selected={filter === k}
                onPress={() => setFilter(k)}
              />
            ))}
          </View>
        </View>
        <FlatList
          data={filteredContacts}
          keyExtractor={i => i.id}
          contentContainerStyle={[apStyles.list, { paddingBottom: 48 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void onRefresh()}
              tintColor={AccueilProColors.primary}
            />
          }
          ListEmptyComponent={<AccueilProEmpty message={t('accueilpro.annuaire.empty')} />}
          renderItem={({ item }) => {
            const badge = contactBadge(item, t);
            const permanent = (item.statut ?? '').toUpperCase() === 'PERMANENT';
            return (
              <AccueilProContactCard
                displayName={item.nom}
                badge={badge}
                lines={[
                  ...(item.role?.trim() ? [{ label: fieldLabels.role, value: item.role.trim() }] : []),
                  ...(item.organisation?.trim() ? [{ label: fieldLabels.venue, value: item.organisation.trim() }] : []),
                  ...(item.telephone?.trim() ? [{ label: fieldLabels.phone, value: item.telephone.trim() }] : []),
                  ...(item.email?.trim() ? [{ label: fieldLabels.email, value: item.email.trim() }] : []),
                ]}
                phone={item.telephone}
                email={item.email}
                variant={permanent ? 'permanentStaff' : 'default'}
                onPress={() =>
                  navigation.navigate('AccueilProPersonnelEdit', {
                    id: capiPersonnelId(item),
                    kind: item.kind === 'personnel' ? 'lieu' : 'externe',
                  })
                }
              />
            );
          }}
        />
      </AccueilProScreenLayout>
    );
  }

  return (
    <AccueilProScreenLayout
      backLabel={t('accueilpro.back')}
      onBack={() => navigation.goBack()}
      headerIcon={<Text style={{ fontSize: 22 }}>👤</Text>}
      headerTitle={title}
      headerRightLabel={t('accueilpro.orgs.add')}
      onHeaderRight={() =>
        navigation.navigate('AccueilProPersonnelEdit', {
        kind:
          filterKind === 'organisation' ? 'association'
          : filterKind === 'externe' ? 'externe'
          : 'lieu',
          venueId,
          organizationId,
        })
      }
      loading={loading}
      scroll={false}
    >
      <FlatList
        data={rows}
        keyExtractor={i => i.id}
        contentContainerStyle={[apStyles.list, { paddingBottom: 48 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={AccueilProColors.primary}
          />
        }
        ListEmptyComponent={<AccueilProEmpty message={t('accueilpro.personnel.empty')} />}
        ListHeaderComponent={
          rows.some(isPersonnelPermanent) ?
            <Text style={[apStyles.hint, { marginBottom: Spacing.sm }]}>{t('accueilpro.personnel.permanentHint')}</Text>
          : null
        }
        renderItem={({ item, index }) => {
          const permanent = isPersonnelPermanent(item);
          const showOthersHeader =
            index > 0 && permanent !== isPersonnelPermanent(rows[index - 1]!) && !permanent;
          return (
            <View>
              {showOthersHeader ?
                <Text style={[apStyles.sectionTitle, { marginTop: Spacing.md, marginBottom: Spacing.xs }]}>
                  {t('accueilpro.contacts.sectionOthers')}
                </Text>
              : index === 0 && permanent ?
                <Text style={[apStyles.sectionTitle, { marginBottom: Spacing.xs, color: AccueilProColors.gold }]}>
                  {t('accueilpro.contacts.sectionPermanent')}
                </Text>
              : null}
              <AccueilProContactCard
                displayName={personnelDisplayName(item)}
                badge={permanent ? t('accueilpro.contacts.permanentBadge') : null}
                lines={personnelContactLines(item, fieldLabels)}
                phone={item.phone}
                email={item.email}
                photoUri={item.photo_uri}
                variant={permanent ? 'permanentStaff' : 'default'}
                onPress={() =>
                  navigation.navigate('AccueilProPersonnelEdit', {
                    id: item.id,
                    kind: item.kind === 'organisation' ? 'association' : item.kind,
                    venueId: item.venue_id,
                    organizationId: item.organization_id,
                  })
                }
              />
            </View>
          );
        }}
      />
    </AccueilProScreenLayout>
  );
}
