import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { appLanguage, setAppLanguage, t, type AppLanguage } from '../../lib/i18n';

// SR | EN gore desno na ekranima eventa, kao components/branded/LanguageSwitch.tsx na webu.
// Promena jezika ponovo nacrta celu aplikaciju (key u src/app/_layout.tsx).
export function LanguageSwitch() {
  const current = appLanguage();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('eventNav.language')} style={styles.group}>
      {(['sr', 'en'] as AppLanguage[]).map((code) => {
        const active = code === current;
        return (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={code === 'sr' ? 'Srpski' : 'English'}
            hitSlop={{ top: space.tight, bottom: space.tight }}
            onPress={() => {
              if (!active) void setAppLanguage(code);
            }}
            style={[styles.item, active && styles.itemOn]}
          >
            <Text style={[styles.text, active && styles.textOn]}>{code.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    height: size.buttonHsm,
    padding: 2,
    borderRadius: radius.pill,
    borderWidth: size.border,
    borderColor: colors.onPhotoDim,
    backgroundColor: colors.glass,
  },
  item: { height: size.buttonHsm - 6, minWidth: size.buttonHsm, paddingHorizontal: space.tight * 2, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  itemOn: { backgroundColor: colors.night },
  text: { fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.textMuted },
  textOn: { color: colors.nightInk },
});
