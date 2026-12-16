import { Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, pressScale, radius, shadow, size, touchInset } from '../../constants/theme';
import { t } from '../../lib/i18n';

// Izlaz iz eventa na Moj Skript. Okruglo dugme sa strelicom, isto na svakom ekranu eventa, gore levo.
export function EventExit() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('eventNav.exit')}
      hitSlop={touchInset(size.buttonHsm)}
      onPress={() => router.replace('/')}
      style={({ pressed }) => [styles.button, pressed && { transform: [{ scale: pressScale }] }]}
    >
      <Feather name="chevron-left" size={size.iconLg} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: size.buttonHsm,
    height: size.buttonHsm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
});
