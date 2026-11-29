import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../../../components/ui/Button';
import { Screen } from '../../../components/ui/Screen';
import { SkriptMark } from '../../../components/ui/SkriptMark';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../../constants/theme';
import { t } from '../../../lib/i18n';

// Prvi ekran bez naloga. Kao na webu i u demou: prvo QR eventa, nalog tek posle kartice eventa.
export default function StartScreen() {
  return (
    <Screen>
      <View style={styles.center}>
        <SkriptMark size={fontSize.fs30} />
        <Text style={styles.title}>{t('auth.startTitle')}</Text>
        <Text style={styles.body}>{t('auth.startBody')}</Text>
      </View>
      <View style={styles.actions}>
        <Button label={t('auth.scanEvent')} size="lg" onPress={() => router.push('/scan')}>
          <Feather name="camera" size={size.iconMd} color={colors.onInk} />
        </Button>
        <Button label={t('auth.haveAccount')} variant="ghost" onPress={() => router.push('/login')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.gap },
  title: {
    fontFamily: fonts.display,
    fontSize: fontSize.fs30,
    color: colors.ink,
    textAlign: 'center',
    letterSpacing: fontSize.fs30 * trackingTight,
  },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.text2, textAlign: 'center' },
  actions: { gap: space.tight * 2 },
});
