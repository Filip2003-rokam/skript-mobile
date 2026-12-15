import { Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { colors, fontSize, fonts, size } from '../../constants/theme';
import { t } from '../../lib/i18n';

// Izlaz iz eventa na Moj Skript. Isti na svakom ekranu eventa, gore levo.
export function EventExit() {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('tabs.home')} onPress={() => router.replace('/')} style={styles.hit}>
      <Text style={styles.label}>{t('tabs.home')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { minHeight: size.buttonSm, justifyContent: 'center' },
  label: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
});
