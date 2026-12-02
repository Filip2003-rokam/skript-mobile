import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

// Kao bedž u demou: lični kod za razmenu uživo. Kod se menja svakih pet minuta, pa živi na ekranu razmene.
export function SwapBadge() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('profile.qrTitle')}
      onPress={() => router.push('/swap' as Href)}
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: pressScale }] }]}
    >
      <View style={styles.icon}>
        <Feather name="maximize" size={size.iconMd} color={colors.ink} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{t('profile.qrTitle')}</Text>
        <Text style={styles.hint}>{t('profile.qrHint')}</Text>
      </View>
      <Feather name="chevron-right" size={size.iconSm} color={colors.text3} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.card,
    padding: space.card,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  icon: { width: size.chip + space.tight * 2, height: size.chip + space.tight * 2, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.skriptYellowSoft },
  text: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
