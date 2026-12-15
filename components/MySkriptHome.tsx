import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { SaveEmail } from './auth/SaveEmail';
import { ConferenceCards } from './home/ConferenceCards';
import { Button } from './ui/Button';
import { Screen } from './ui/Screen';
import { SkriptMark } from './ui/SkriptMark';
import { ErrorState, InlineError } from './ui/State';
import { colors, fontSize, fonts, size, space, trackingTight } from '../constants/theme';
import { authErrorMessage } from '../lib/services/authService';
import { listMyEventStats, type EventStat } from '../lib/services/profileService';
import { t } from '../lib/i18n';

// Moj Skript, tab Konferencije: arhiva u Skript bojama. Boja eventa stoji samo na malom logu.
export function MySkriptHome() {
  const [events, setEvents] = useState<EventStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pulling, setPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listMyEventStats()
        .then((rows) => {
          if (!active) return;
          setEvents(rows);
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        })
        .finally(() => {
          if (active) setPulling(false);
        });
      return () => {
        active = false;
      };
    }, [attempt]),
  );

  const retry = () => setAttempt((value) => value + 1);

  if (!events && error) {
    return (
      <Screen tabBar>
        <ErrorState text={error} onRetry={retry} />
      </Screen>
    );
  }

  return (
    <Screen
      tabBar
      scroll
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        retry();
      }}
    >
      <View style={styles.top}>
        <SkriptMark size={fontSize.fs22} />
        <Button variant="icon" accessibilityLabel={t('mySkript.settings')} onPress={() => router.push('/settings')}>
          <Feather name="settings" size={size.iconMd} color={colors.ink} />
        </Button>
      </View>
      <Text accessibilityRole="header" style={styles.title}>{t('tabs.conferences')}</Text>
      {error && events ? <InlineError text={error} onRetry={retry} /> : null}
      <SaveEmail />
      <ConferenceCards events={events} error={error} onRetry={retry} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.gap },
  title: { fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
});
