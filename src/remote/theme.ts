import { accent, border, elevation, radius, status, surface, text, touch } from '../theme/tokens';
import { Spacing } from '../theme/spacing';

export const rt = {
  bg: surface.base,
  raised: surface.raised,
  card: surface.card,
  input: surface.input,
  text: text.primary,
  muted: text.muted,
  secondary: text.secondary,
  accent: accent.primary,
  accentSoft: accent.primarySoft,
  danger: accent.danger,
  dangerSoft: accent.dangerSurface,
  warn: accent.warn,
  info: accent.info,
  border: border.hairline,
  borderStrong: border.strong,
  ok: status.ok,
  radius: radius.card,
  radiusSm: radius.sm,
  elevation: elevation.card,
  touch: touch.minTarget,
  touchLg: 56,
  gap: Spacing.md,
  pad: Spacing.lg,
} as const;
