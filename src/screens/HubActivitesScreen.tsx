import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { TabScreenSafeArea } from '../components/UI';
import { AccueilProColors, Colors, Shadow } from '../theme/colors';
import { useLanguage } from '../context/LanguageContext';
import { HubHeader } from './home/HubHeader';

const ACCUEIL_PRO_GRADIENT = [AccueilProColors.navy, '#243556', '#2F4268'] as const;

export default function HubActivitesScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useLanguage();
  const bottomPad = Platform.OS === 'android' ? Math.max(insets.bottom, 24) + 24 : Math.max(insets.bottom, 12) + 24;

  return (
    <TabScreenSafeArea style={s.safe}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <HubHeader icon="🏛️" title={t('home.hub.activitesTitle')} subtitle={t('home.hub.activitesLead')} />

        <TouchableOpacity
          style={[s.apHero, { width: width - 32 }]}
          onPress={() => navigation.navigate('WorkspaceAccueilPro' as never)}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={t('home.accueilProHero.a11y')}
        >
          <LinearGradient
            colors={[...ACCUEIL_PRO_GRADIENT]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.apHeroGrad}
          >
            <View style={s.apHeroBadge}>
              <Text style={s.apHeroBadgeText}>{t('home.accueilProHero.badge')}</Text>
            </View>
            <Text style={s.apHeroEmoji}>🏛️</Text>
            <Text style={s.apHeroTitle}>{t('home.tile.accueilPro')}</Text>
            <Text style={s.apHeroSub}>{t('home.accueilProHero.sub')}</Text>
            <Text style={s.apHeroCta}>{t('home.accueilProHero.cta')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </TabScreenSafeArea>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  apHero: {
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 16,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: AccueilProColors.gold,
    ...Shadow.card,
  },
  apHeroGrad: {
    paddingVertical: 22,
    paddingHorizontal: 20,
    alignItems: 'center',
    minHeight: 148,
    justifyContent: 'center',
  },
  apHeroBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(200, 151, 58, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(200, 151, 58, 0.55)',
  },
  apHeroBadgeText: {
    color: AccueilProColors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  apHeroEmoji: { fontSize: 38, marginBottom: 6 },
  apHeroTitle: {
    color: AccueilProColors.cream,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0.3,
    marginBottom: 6,
  },
  apHeroSub: {
    color: 'rgba(247, 244, 238, 0.88)',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 10,
    paddingHorizontal: 8,
  },
  apHeroCta: { color: AccueilProColors.gold, fontSize: 16, fontWeight: '800' },
});
