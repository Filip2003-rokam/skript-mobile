import { Pressable, StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, fontSize, fonts, pressScaleSurface, radius, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

// Polje „Pitaj Skript“ na Početnoj eventa. Dodir otvara razgovor za ovaj event.
export function AskBar({ slug }: { slug: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('ask.title')}
      onPress={() => router.push({ pathname: '/ask', params: { slug } })}
      style={({ pressed }) => [styles.bar, pressed && { transform: [{ scale: pressScaleSurface }] }]}
    >
      <Feather name="message-circle" size={size.iconMd} color={colors.text2} />
      <Text style={styles.text} numberOfLines={1}>{t('ask.placeholder')}</Text>
      <Feather name="arrow-up-right" size={size.iconSm} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    minHeight: size.buttonLg,
    paddingHorizontal: space.card,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
  },
  text: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.text2 },
});
