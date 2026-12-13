import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabScreenSafeArea } from '../components/UI';
import { Colors, Shadow } from '../theme/colors';
import { Typography } from '../theme/typography';
import { useLanguage } from '../context/LanguageContext';
import { HubHeader } from './home/HubHeader';

export default function HubOutilsScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useLanguage();
  const cardW = width - 32;
  const bottomPad = Platform.OS === 'android' ? Math.max(insets.bottom, 24) + 24 : Math.max(insets.bottom, 12) + 24;

  return (
    <TabScreenSafeArea style={s.safe}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <HubHeader icon="🎛️" title={t('home.hub.outilsTitle')} subtitle={t('home.hub.outilsLead')} />

        <TouchableOpacity
          style={[s.tool, { width: cardW }]}
          onPress={() => navigation.navigate('WorkspaceRemote' as never)}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={t('home.remoteHero.a11y')}
        >
          <Text style={s.toolTitle}>{t('home.tile.remote')}</Text>
          <Text style={s.toolSub}>{t('home.remoteHero.sub')}</Text>
          <Text style={s.toolCta}>{t('home.remoteHero.cta')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.tool, s.toolAudio, { width: cardW }]}
          onPress={() => navigation.navigate('WorkspaceAudioRemote' as never)}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={t('home.audioRemoteHero.a11y')}
        >
          <Text style={s.toolTitle}>{t('home.tile.audioRemote')}</Text>
          <Text style={s.toolSub}>{t('home.audioRemoteHero.sub')}</Text>
          <Text style={[s.toolCta, s.toolCtaAudio]}>{t('home.audioRemoteHero.cta')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.tool, s.toolVideo, { width: cardW }]}
          onPress={() => navigation.navigate('WorkspaceVideoRemote' as never)}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={t('home.videoRemoteHero.a11y')}
        >
          <Text style={s.toolTitle}>{t('home.tile.videoRemote')}</Text>
          <Text style={s.toolSub}>{t('home.videoRemoteHero.sub')}</Text>
          <Text style={[s.toolCta, s.toolCtaVideo]}>{t('home.videoRemoteHero.cta')}</Text>
        </TouchableOpacity>

        <View style={[s.row, { width: cardW }]}>
          <TouchableOpacity
            style={s.half}
            onPress={() => navigation.navigate('ConduiteList' as never)}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel={t('home.conduite.a11y')}
          >
            <Text style={s.halfTitle}>{t('home.conduite.title')}</Text>
            <Text style={s.halfSub}>{t('home.conduite.sub')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.half}
            onPress={() => navigation.navigate('MiseTechniqueList' as never)}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel={t('home.mise.a11y')}
          >
            <Text style={s.halfTitle}>{t('home.mise.title')}</Text>
            <Text style={s.halfSub}>{t('home.mise.sub')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </TabScreenSafeArea>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  tool: {
    alignSelf: 'center',
    marginBottom: 14,
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.green,
    minHeight: 112,
    justifyContent: 'center',
    ...Shadow.card,
  },
  toolAudio: { borderColor: Colors.blue },
  toolVideo: { borderColor: Colors.yellow },
  toolTitle: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  toolSub: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: 8,
  },
  toolCta: { color: Colors.green, fontSize: 15, fontWeight: '800' },
  toolCtaAudio: { color: Colors.blue },
  toolCtaVideo: { color: Colors.yellow },
  row: { flexDirection: 'row', gap: 12, alignSelf: 'center' },
  half: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.green,
    borderRadius: 16,
    padding: 16,
    minHeight: 96,
    justifyContent: 'center',
    ...Shadow.card,
  },
  halfTitle: { ...Typography.sectionTitle, color: Colors.green },
  halfSub: { ...Typography.caption, marginTop: 4 },
});
