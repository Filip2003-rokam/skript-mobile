import { StyleSheet, Text, View } from 'react-native';
import { EventExit } from '../event/EventExit';
import { colors, fontSize, fonts, space, trackingTight } from '../../constants/theme';

// Vrh Agende i Ljudi na eventu: izlaz na Moj Skript i ime eventa.
export function EventHero({ eventName }: { eventName: string; slug: string }) {
  return (
    <View style={styles.header}>
      <EventExit />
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
