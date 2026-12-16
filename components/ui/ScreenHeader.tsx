import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space, trackingTight } from '../../constants/theme';
import { t } from '../../lib/i18n';
import { SkriptMark } from './SkriptMark';

export type HeaderAction = {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
};

type ScreenHeaderProps =
  | { variant: 'tab'; title: string; subtitle?: string; mark?: boolean; leading?: ReactNode; actions?: HeaderAction[]; titleActions?: ReactNode; plain?: boolean }
  | { variant: 'stack'; title: string; action?: HeaderAction };

// Kad nema istorije (obaveštenje, duboka veza), strelica vodi na početnu.
export function leaveScreen() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// Jedno zaglavlje: tab ima mark i akcije gore, naslov i akcije ekrana u drugom redu.
// plain je samo naslov, kad vrh eventa već drži EventHeader.
export function ScreenHeader(props: ScreenHeaderProps) {
  if (props.variant === 'stack') {
    return (
      <View style={styles.row}>
        <HeaderButton icon="chevron-left" label={t('common.back')} onPress={leaveScreen} />
        <Text accessibilityRole="header" numberOfLines={1} style={styles.stackTitle}>{props.title}</Text>
        {props.action ? <HeaderButton {...props.action} /> : <View style={styles.slot} />}
      </View>
    );
  }

  if (props.plain) {
    return <Text accessibilityRole="header" style={styles.tabTitle}>{props.title}</Text>;
  }

  const actions = (props.actions ?? []).slice(0, 2);
  return (
    <View style={styles.tab}>
      <View style={styles.row}>
        {props.leading ?? (props.mark ? <SkriptMark size={fontSize.fs22} /> : <View style={styles.slot} />)}
        <View style={styles.actions}>
          {actions.map((action) => (
            <HeaderButton key={`${action.icon}-${action.label}`} {...action} />
          ))}
        </View>
      </View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.tabTitle}>{props.title}</Text>
        {props.titleActions}
      </View>
      {props.subtitle ? <Text style={styles.subtitle}>{props.subtitle}</Text> : null}
    </View>
  );
}

function HeaderButton({ icon, label, onPress }: HeaderAction) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.slot, styles.button, pressed && { transform: [{ scale: pressScale }] }]}
    >
      <Feather name={icon} size={size.iconMd} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.tight },
  row: { minHeight: size.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.tight },
  titleRow: { minHeight: size.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.gap },
  actions: { flexDirection: 'row', gap: space.tight },
  // Podnaslov kao na webu /moj: „Tvoje konferencije, beleške i kontakti.“
  subtitle: { marginTop: -space.tight, fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.textMuted },
  slot: { width: size.touch, height: size.touch },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: size.border,
    borderColor: colors.hairline,
    ...shadow.soft,
  },
  tabTitle: {
    flex: 1,
    minWidth: space.none,
    fontFamily: fonts.display,
    fontSize: fontSize.fs30,
    color: colors.ink,
    letterSpacing: fontSize.fs30 * trackingTight,
  },
  stackTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.fs17,
    color: colors.ink,
  },
});
