import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { FullScreenSafeArea } from '../../components/UI';
import { goActivityHome } from '../../navigation/goActivityHome';
import { V } from '../copy';
import { at } from '../theme';

export function VideoSafe({ children }: { children: ReactNode }) {
  return <FullScreenSafeArea style={styles.safe}>{children}</FullScreenSafeArea>;
}

export function VideoHomeFab() {
  const navigation = useNavigation();
  return (
    <Pressable
      onPress={() => goActivityHome(navigation)}
      style={styles.fab}
      accessibilityRole="button"
      accessibilityLabel={V.accueil}
    >
      <Text style={styles.fabIcon}>⌂</Text>
    </Pressable>
  );
}

export function VideoHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
    </View>
  );
}

export function Bouton({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'danger' | 'ghost';
  disabled?: boolean;
}) {
  const pal =
    variant === 'danger'
      ? { bg: at.dangerSoft, border: at.danger, color: at.danger }
      : variant === 'ghost'
        ? { bg: 'transparent', border: at.border, color: at.text }
        : { bg: at.accentSoft, border: at.accent, color: at.accent };
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.btn, { backgroundColor: pal.bg, borderColor: pal.border, opacity: disabled ? 0.4 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.btnTxt, { color: pal.color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: at.bg },
  fab: {
    position: 'absolute',
    zIndex: 200,
    top: 12,
    left: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: at.strip,
    borderWidth: 2,
    borderColor: at.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: { color: at.text, fontSize: 22, fontWeight: '700' },
  header: { paddingLeft: 56, paddingRight: 16, paddingBottom: 8 },
  title: { color: at.text, fontSize: 20, fontWeight: '800' },
  sub: { color: at.secondary, fontSize: 13, marginTop: 4 },
  btn: { minHeight: 48, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  btnTxt: { fontWeight: '800', fontSize: 15 },
});
