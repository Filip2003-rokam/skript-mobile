import { useCallback, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { EventCards } from '../../../../components/profile/EventCards';
import { Button } from '../../../../components/ui/Button';
import { Screen } from '../../../../components/ui/Screen';
import { ScreenHeader } from '../../../../components/ui/ScreenHeader';
import { ErrorState, InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, size } from '../../../../constants/theme';
import { useCurrentEvent } from '../../../../lib/currentEvent';
import { eventHref } from '../../../../lib/eventRoutes';
import { authErrorMessage } from '../../../../lib/services/authService';
import { listMyEventStats, type EventStat } from '../../../../lib/services/profileService';
import { t } from '../../../../lib/i18n';

// Eventi: svi eventi na kojima si bio, sa brojem kontakata i veza. Dodir otvara event.
export default function EventsScreen() {
  const { slug: current } = useCurrentEvent();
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

  if (!events) {
    return (
      <Screen tabBar>
        <LoadingState />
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
      <ScreenHeader variant="tab" title={t('tabs.events')} />
      {error ? <InlineError text={error} onRetry={retry} /> : null}
      <EventCards events={events} current={current} onOpen={(slug) => router.push(eventHref(slug))} />
      {events.length > 0 ? (
        <Button label={t('home.scanAnother')} variant="ghost" onPress={() => router.push('/scan')}>
          <Feather name="camera" size={size.iconSm} color={colors.ink} />
        </Button>
      ) : null}
    </Screen>
  );
}
