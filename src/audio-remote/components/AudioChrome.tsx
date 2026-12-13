import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullScreenSafeArea } from '../../components/UI';
import { effectiveTopInset } from '../../lib/deviceSafeArea';
import { goActivityHome } from '../../navigation/goActivityHome';
import { A } from '../copy';
import { at } from '../theme';
import type { VoyantReseau } from '../lib/reseau';

export function AudioSafe({ children }: { children: ReactNode }) {
  return (
    <FullScreenSafeArea style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {children}
    </FullScreenSafeArea>
  );
}

export function AudioHomeFab() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const top = effectiveTopInset(insets.top) + 8;
  return (
    <Pressable
      onPress={() => goActivityHome(navigation)}
      style={({ pressed }) => [styles.fab, { top, left: 12, opacity: pressed ? 0.85 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={A.accueil}
    >
      <Text style={styles.fabIcon} accessibilityElementsHidden>
        ⌂
      </Text>
    </Pressable>
  );
}

export function Voyant({ etat, label }: { etat: VoyantReseau; label: string }) {
  const color =
    etat === 'ok' ? at.ok : etat === 'perdu' ? at.danger : etat === 'veille' ? at.warn : at.muted;
  const mot =
    etat === 'ok' ? A.voyantOk : etat === 'perdu' ? A.voyantPerdu : etat === 'veille' ? A.voyantVeille : A.voyantInconnu;
  return (
    <View style={styles.voyantRow} accessibilityLabel={`${label} : ${mot}`}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={styles.voyantText}>
        <Text style={styles.voyantLabel}>{label}</Text>
        <Text style={[styles.voyantEtat, { color }]}>{mot}</Text>
      </View>
    </View>
  );
}

export function BandeauSession({
  mode,
  perdu,
  messagePerdu,
}: {
  mode: 'idle' | 'maquette' | 'dm7';
  perdu?: boolean;
  messagePerdu?: string | null;
}) {
  const { width, height } = useWindowDimensions();
  const compact = width > height || height < 520;
  const ligne = compact
    ? { numberOfLines: 1 as const, ellipsizeMode: 'tail' as const }
    : {};
  if (perdu) {
    return (
      <View style={[styles.bandeau, styles.bandeauPerdu, compact && styles.bandeauCompact]} accessibilityRole="alert">
        <Text style={styles.bandeauText} {...ligne}>
          {messagePerdu?.trim() || A.liaisonPerdue}
        </Text>
      </View>
    );
  }
  if (mode === 'dm7') {
    return (
      <View style={[styles.bandeau, compact && styles.bandeauCompact]} accessibilityRole="alert">
        <Text style={styles.bandeauText} {...ligne}>
          {compact ? A.attenteRetour : A.bandeauDm7}
        </Text>
      </View>
    );
  }
  if (mode === 'maquette') {
    return (
      <View style={[styles.bandeau, compact && styles.bandeauCompact]} accessibilityRole="alert">
        <Text style={styles.bandeauText} {...ligne}>
          {A.maquetteBandeau}
        </Text>
      </View>
    );
  }
  return null;
}

export function AudioHeader({
  title,
  subtitle,
  compact,
}: {
  title: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <View style={[styles.header, compact && styles.headerCompact]}>
      {compact ? null : <Text style={styles.kicker}>{A.titre}</Text>}
      <Text style={[styles.title, compact && styles.titleCompact]} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={[styles.sub, compact && styles.subCompact]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Bouton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  compact,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  compact?: boolean;
}) {
  const palette =
    variant === 'danger'
      ? { bg: at.dangerSoft, border: at.danger, color: at.danger }
      : variant === 'ghost'
        ? { bg: 'transparent', border: at.borderStrong, color: at.text }
        : { bg: at.accentSoft, border: at.accent, color: at.accent };
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.btn,
        compact && styles.btnCompact,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={[styles.btnLabel, { color: palette.color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: at.bg },
  fab: {
    position: 'absolute',
    zIndex: 200,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: at.raised,
    borderWidth: 2,
    borderColor: at.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...at.elevation,
  },
  fabIcon: { fontSize: 22, color: at.text, fontWeight: '700' },
  voyantRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: at.touch },
  dot: { width: 10, height: 10, borderRadius: 5 },
  voyantText: { flex: 1 },
  voyantLabel: { color: at.secondary, fontSize: 13, fontWeight: '600' },
  voyantEtat: { fontSize: 15, fontWeight: '700' },
  bandeau: {
    backgroundColor: at.dangerSoft,
    borderColor: at.danger,
    borderWidth: 1,
    borderRadius: at.radiusSm,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 6,
    marginHorizontal: 8,
  },
  bandeauCompact: { paddingVertical: 3, marginBottom: 2 },
  bandeauPerdu: { borderWidth: 2 },
  bandeauText: { color: at.text, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  header: { paddingLeft: 56, paddingRight: 16, paddingBottom: 8 },
  headerCompact: { paddingBottom: 4 },
  titleCompact: { fontSize: 16 },
  subCompact: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  kicker: {
    color: at.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: { color: at.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  sub: { color: at.secondary, fontSize: 14, marginTop: 4, lineHeight: 20 },
  btn: {
    minHeight: at.touch,
    borderRadius: at.radiusSm,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCompact: { minHeight: 44, paddingHorizontal: 10 },
  btnLabel: { fontSize: 16, fontWeight: '800' },
});
