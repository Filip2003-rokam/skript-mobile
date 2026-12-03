import { StyleSheet, Text } from 'react-native';
import { colors, fontSize, fonts, trackingWide } from '../../constants/theme';
import { roleOptions } from '../../constants/options';
import { authErrorMessage } from '../../lib/services/authService';
import { t } from '../../lib/i18n';

export function displayName(name: string | null) {
  const trimmed = name?.trim();
  return trimmed ? trimmed : t('person.unknown');
}

export function actionError(error: unknown): string {
  if (error instanceof Error && !('code' in error)) return error.message;
  return authErrorMessage(error);
}

export function Kicker({ text }: { text: string }) {
  return <Text style={styles.kicker}>{text}</Text>;
}

// Uloga stiže kao engleski ključ iz baze („Founder“). Prikazuje se na izabranom jeziku, a „Other“ se ne piše jer ništa ne kaže.
export function roleLabel(role: string | null): string | null {
  if (!role || role === 'Other') return null;
  return roleOptions.find((option) => option.key === role)?.label ?? role;
}

export function RoleLine({ role, company, compact = false }: { role: string | null; company: string | null; compact?: boolean }) {
  const line = [roleLabel(role), company].filter(Boolean).join(' · ');
  if (!line) return null;
  return (
    <Text numberOfLines={1} style={[styles.role, compact && styles.roleCompact]}>
      {line}
    </Text>
  );
}

const styles = StyleSheet.create({
  kicker: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs11,
    color: colors.text2,
    textTransform: 'uppercase',
    letterSpacing: trackingWide,
  },
  role: {
    fontFamily: fonts.regular,
    fontSize: fontSize.fs13,
    color: colors.text2,
  },
  roleCompact: { fontSize: fontSize.fs12 },
});
