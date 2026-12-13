import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullScreenSafeArea } from '../../components/UI';
import { effectiveTopInset } from '../../lib/deviceSafeArea';
import { goActivityHome } from '../../navigation/goActivityHome';
import { R } from '../copy';
import { rt } from '../theme';
import type { VoyantReseau } from '../types';

export function RemoteSafe({ children }: { children: ReactNode }) {
  return (
    <FullScreenSafeArea style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {children}
    </FullScreenSafeArea>
  );
}

export function RemoteHomeFab() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const top = effectiveTopInset(insets.top) + 8;
  return (
    <Pressable
      onPress={() => goActivityHome(navigation)}
      style={({ pressed }) => [styles.fab, { top, left: 12, opacity: pressed ? 0.85 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={R.accueil}
    >
      <Text style={styles.fabIcon} accessibilityElementsHidden>
        ⌂
      </Text>
    </Pressable>
  );
}

export function Voyant({ etat, label }: { etat: VoyantReseau; label: string }) {
  const color =
    etat === 'ok' ? rt.ok : etat === 'perdu' ? rt.danger : etat === 'veille' ? rt.warn : rt.muted;
  const mot =
    etat === 'ok' ? R.voyantOk : etat === 'perdu' ? R.voyantPerdu : etat === 'veille' ? R.voyantVeille : R.voyantInconnu;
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

function bandeauLigne(compact: boolean) {
  return compact ? { numberOfLines: 1 as const, ellipsizeMode: 'tail' as const } : {};
}

export function BandeauMaquette({ compact }: { compact?: boolean }) {
  return (
    <View style={[styles.bandeau, compact && styles.bandeauCompact]} accessibilityRole="alert">
      <Text style={styles.bandeauText} {...bandeauLigne(Boolean(compact))}>
        {R.maquetteBandeau}
      </Text>
    </View>
  );
}

export function BandeauEos({ compact }: { compact?: boolean }) {
  return (
    <View style={[styles.bandeau, compact && styles.bandeauCompact]} accessibilityRole="alert">
      <Text style={styles.bandeauText} {...bandeauLigne(Boolean(compact))}>
        {R.bandeauEos}
      </Text>
      {compact ? null : <Text style={[styles.bandeauText, { marginTop: 6 }]}>{R.nonValideApex}</Text>}
    </View>
  );
}

export function BandeauPerdu({ message, compact }: { message?: string | null; compact?: boolean }) {
  return (
    <View style={[styles.bandeau, styles.bandeauPerdu, compact && styles.bandeauCompact]} accessibilityRole="alert">
      <Text style={styles.bandeauText} {...bandeauLigne(Boolean(compact))}>
        {message?.trim() || R.liaisonPerdueBandeau}
      </Text>
    </View>
  );
}

export function BandeauSession({
  mode,
  perdu,
  messagePerdu,
}: {
  mode: 'idle' | 'maquette' | 'eos';
  perdu?: boolean;
  messagePerdu?: string | null;
}) {
  const { width, height } = useWindowDimensions();
  const compact = width > height || height < 520;
  if (perdu) return <BandeauPerdu message={messagePerdu} compact={compact} />;
  if (mode === 'eos') return <BandeauEos compact={compact} />;
  if (mode === 'maquette') return <BandeauMaquette compact={compact} />;
  return null;
}

export function RemoteHeader({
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
      {compact ? null : <Text style={styles.kicker}>{R.titre}</Text>}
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
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  const palette =
    variant === 'danger'
      ? { bg: rt.dangerSoft, border: rt.danger, color: rt.danger }
      : variant === 'ghost'
        ? { bg: 'transparent', border: rt.borderStrong, color: rt.text }
        : { bg: rt.accentSoft, border: rt.accent, color: rt.accent };
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={[styles.btnLabel, { color: palette.color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: rt.bg },
  fab: {
    position: 'absolute',
    zIndex: 200,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: rt.raised,
    borderWidth: 2,
    borderColor: rt.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...rt.elevation,
  },
  fabIcon: { fontSize: 22, color: rt.text, fontWeight: '700' },
  voyantRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: rt.touch },
  dot: { width: 10, height: 10, borderRadius: 5 },
  voyantText: { flex: 1 },
  voyantLabel: { color: rt.secondary, fontSize: 13, fontWeight: '600' },
  voyantEtat: { fontSize: 15, fontWeight: '700' },
  bandeau: {
    backgroundColor: rt.dangerSoft,
    borderColor: rt.danger,
    borderWidth: 1,
    borderRadius: rt.radiusSm,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 6,
    marginHorizontal: 8,
  },
  bandeauCompact: { paddingVertical: 3, marginBottom: 2 },
  bandeauPerdu: {
    borderWidth: 2,
  },
  bandeauText: { color: rt.text, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  header: { paddingLeft: 56, paddingRight: 16, paddingBottom: 8 },
  headerCompact: { paddingBottom: 4 },
  titleCompact: { fontSize: 16 },
  subCompact: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  kicker: {
    color: rt.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: { color: rt.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  sub: { color: rt.secondary, fontSize: 14, marginTop: 4, lineHeight: 20 },
  btn: {
    minHeight: rt.touch,
    borderRadius: rt.radiusSm,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnLabel: { fontSize: 16, fontWeight: '800' },
});
