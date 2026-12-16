import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { SaveEmail } from './auth/SaveEmail';
import { ConferenceCards } from './home/ConferenceCards';
import { Screen } from './ui/Screen';
import { ScreenHeader } from './ui/ScreenHeader';
import { ErrorState, InlineError } from './ui/State';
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
      <ScreenHeader
        variant="tab"
        mark
        title={t('mySkript.title')}
        subtitle={t('mySkript.subtitle')}
        actions={[{ icon: 'settings', label: t('mySkript.settings'), onPress: () => router.push('/settings') }]}
      />
      {error && events ? <InlineError text={error} onRetry={retry} /> : null}
      <SaveEmail />
      <ConferenceCards events={events} error={error} onRetry={retry} />
    </Screen>
  );
}

