import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenHeader } from '../../components/UI';
import { Colors } from '../../theme/colors';
import { useLanguage } from '../../context/LanguageContext';
import { goActivityHome } from '../../navigation/goActivityHome';

export function HubHeader({
  icon,
  title,
  subtitle,
}: {
  icon: string;
  title: string;
  subtitle: string;
}) {
  const navigation = useNavigation();
  const { t } = useLanguage();

  const back = () => {
    const nav = navigation as { canGoBack?: () => boolean; goBack: () => void };
    if (nav.canGoBack?.()) nav.goBack();
    else goActivityHome(navigation);
  };

  return (
    <>
      <TouchableOpacity
        onPress={back}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel={t('home.hub.back')}
      >
        <Text style={styles.backText}>← {t('home.hub.back')}</Text>
      </TouchableOpacity>
      <ScreenHeader icon={<Text style={styles.icon}>{icon}</Text>} title={title} subtitle={subtitle} />
    </>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 4 },
  backText: { color: Colors.green, fontWeight: '800', fontSize: 15 },
  icon: { fontSize: 22 },
});
