import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { EventCards } from '../profile/EventCards';
import { Button } from '../ui/Button';
import { InlineError, LoadingState } from '../ui/State';
import { colors, size, space } from '../../constants/theme';
import { useCurrentEvent } from '../../lib/currentEvent';
import { eventHref } from '../../lib/eventRoutes';
import { authErrorMessage } from '../../lib/services/authService';
import { listMyEventStats, type EventStat } from '../../lib/services/profileService';
import { t } from '../../lib/i18n';

// Lista eventa ispod Moj Skripta. Tap otvara event preko celog ekrana.
export function ConferenceList() {
  const { slug } = useCurrentEvent();
  const [events, setEvents] = useState<EventStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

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
        });
      return () => {
        active = false;
      };
    }, [attempt]),
  );

  if (!events && !error) return <LoadingState fill={false} />;
  return (
    <View style={styles.block}>
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {events ? <EventCards events={events} current={slug} onOpen={(next) => router.push(eventHref(next))} /> : null}
      {events && events.length > 0 ? (
        <Button label={t('home.scanAnother')} variant="ghost" onPress={() => router.push('/scan')}>
          <Feather name="camera" size={size.iconSm} color={colors.ink} />
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.gap },
});
