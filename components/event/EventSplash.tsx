import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fontSize, fonts, radius, size, space, trackingWide } from '../../constants/theme';
import { useEventTheme } from './EventTheme';
import { SkriptMark } from '../ui/SkriptMark';
import { t } from '../../lib/i18n';

type SplashProps = {
  name?: string | null;
  logoUri?: string | null;
};

export const splashHold = 300;

// Dok event stiže: logo, ime, spinner, dole „Powered by Skript“.
export function EventSplash({ name, logoUri }: SplashProps) {
  const insets = useSafeAreaInsets();
  const theme = useEventTheme();
  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        {logoUri ? <Image source={{ uri: logoUri }} resizeMode="contain" style={styles.logo} accessibilityLabel={name ?? 'Skript'} /> : null}
        {name ? <Text style={styles.name}>{name}</Text> : null}
        <ActivityIndicator color={theme?.accent ?? colors.ink} />
      </View>
      <View style={[styles.foot, { paddingBottom: insets.bottom + space.edge }]}>
        <Text style={styles.powered}>{t('eventNav.poweredBy')}</Text>
        <SkriptMark size={fontSize.fs15} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.appBg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.gap, paddingHorizontal: space.edge },
  logo: {
    width: size.entryLogo,
    height: size.entryLogo,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
  },
  name: { fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.ink, textAlign: 'center' },
  foot: { alignItems: 'center', gap: space.tight, paddingTop: space.gap },
  powered: { fontFamily: fonts.medium, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
});
