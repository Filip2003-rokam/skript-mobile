import { StyleSheet, Text, View } from 'react-native';
import { SkriptMark } from '../ui/SkriptMark';
import { colors, fontSize, fonts, radius, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

// Tamna pilula „by Skript“, kao components/branded/BySkriptPill.tsx na webu (visina 22).
export function BySkriptPill() {
  return (
    <View style={styles.pill}>
      <Text style={styles.by}>{t('eventNav.by')}</Text>
      <SkriptMark size={fontSize.fs13} tone="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: 22,
    paddingHorizontal: space.tight * 2,
    borderRadius: radius.pill,
    backgroundColor: colors.night,
  },
  by: { fontFamily: fonts.medium, fontSize: fontSize.fs12, color: colors.onInk },
});
