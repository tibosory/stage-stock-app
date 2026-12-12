import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { TabScreenSafeArea } from '../components/UI';
import { Colors, Shadow } from '../theme/colors';
import { useLanguage } from '../context/LanguageContext';
import { HubHeader } from './home/HubHeader';
import { STAFF_STOCK_TILES } from './home/staffTiles';

const PRIDE_ALL_GRADIENT = ['#E40303', '#FF8C00', '#FFD000', '#008026', '#004DFF', '#750787', '#FF6B9D'] as const;

export default function HubStockScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useLanguage();
  const gap = 10;
  const tileW = (width - 16 * 2 - gap) / 2;
  const bottomPad = Platform.OS === 'android' ? Math.max(insets.bottom, 24) + 24 : Math.max(insets.bottom, 12) + 24;
  const tiles = useMemo(
    () => STAFF_STOCK_TILES.map(d => ({ ...d, label: t(d.labelKey) })),
    [t]
  );

  return (
    <TabScreenSafeArea style={s.safe}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <HubHeader icon="📦" title={t('home.hub.stockTitle')} subtitle={t('home.hub.stockLead')} />

        <TouchableOpacity
          style={[s.tourHero, { width: width - 32 }]}
          onPress={() => navigation.navigate('TourList' as never)}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={t('home.tourHero.a11y')}
        >
          <Text style={s.tourHeroEmoji}>🎪</Text>
          <Text style={s.tourHeroTitle}>{t('home.tourHero.title')}</Text>
          <Text style={s.tourHeroSub}>{t('home.tourHero.sub')}</Text>
          <Text style={s.tourHeroCta}>{t('home.tourHero.cta')}</Text>
        </TouchableOpacity>

        <View style={[s.grid, { width: width - 32 }]}>
          {tiles.map(tile => (
            <TouchableOpacity
              key={tile.key}
              style={[
                s.tile,
                {
                  width: tileW,
                  backgroundColor: tile.tint,
                  borderColor: tile.accent,
                },
              ]}
              onPress={() => navigation.navigate(tile.route as never)}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel={t('home.tile.openA11y').replace('{{label}}', tile.label)}
            >
              <View style={[s.tileAccentDot, { backgroundColor: tile.accent }]} />
              <Text style={[s.tileText, { color: tile.accent }]}>{tile.label}</Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            onPress={() => navigation.navigate('FullApp' as never)}
            style={[s.tile, s.tileAll, { width: '100%' }]}
            activeOpacity={0.9}
          >
            <LinearGradient colors={[...PRIDE_ALL_GRADIENT]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.tileAllGrad}>
              <Text style={s.tileText}>{t('home.tileAll')}</Text>
              <Text style={s.tileAllHint}>{t('home.tileAllHint')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </TabScreenSafeArea>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  tourHero: {
    alignSelf: 'center',
    marginBottom: 16,
    paddingVertical: 22,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#0F766E',
    borderWidth: 2,
    borderColor: 'rgba(52, 211, 153, 0.55)',
    alignItems: 'center',
    minHeight: 132,
    justifyContent: 'center',
  },
  tourHeroEmoji: { fontSize: 40, marginBottom: 6 },
  tourHeroTitle: {
    color: '#ECFDF5',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  tourHeroSub: {
    color: 'rgba(236, 253, 245, 0.92)',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 10,
  },
  tourHeroCta: { color: '#6EE7B7', fontSize: 16, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'stretch', alignSelf: 'center' },
  tile: {
    minHeight: 108,
    borderRadius: 22,
    padding: 14,
    justifyContent: 'center',
    borderWidth: 2,
    ...Shadow.card,
  },
  tileAll: { width: '100%', padding: 0, overflow: 'hidden', borderColor: 'rgba(255,255,255,0.2)' },
  tileAllGrad: { flex: 1, minHeight: 88, padding: 14, justifyContent: 'center', alignItems: 'center' },
  tileAccentDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    alignSelf: 'center',
    marginBottom: 8,
  },
  tileText: { fontSize: 17, fontWeight: '900', textAlign: 'center' },
  tileAllHint: { color: 'rgba(255,255,255,0.95)', fontSize: 12, marginTop: 4, fontWeight: '600' },
});
