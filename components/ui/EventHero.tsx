import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from './Button';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../constants/theme';
import { eventHref } from '../../lib/eventRoutes';
import { t } from '../../lib/i18n';

// Vrh Agende i Ljudi na eventu: strelica nazad na ekran eventa i ime eventa.
export function EventHero({ eventName, slug }: { eventName: string; slug: string }) {
  return (
    <View style={styles.header}>
      <Button
        variant="icon"
        accessibilityLabel={t('common.back')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(eventHref(slug)))}
      >
        <Feather name="chevron-left" size={size.iconMd} color={colors.ink} />
      </Button>
      <Text accessibilityRole="header" numberOfLines={2} style={styles.name}>
        {eventName}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2, paddingTop: space.gap, paddingBottom: space.tight },
  name: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: fontSize.fs22,
    color: colors.ink,
    letterSpacing: fontSize.fs22 * trackingTight,
  },
});
