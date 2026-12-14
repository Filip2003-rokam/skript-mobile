import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { EventExit } from '../../../../components/event/EventExit';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { SessionCard } from '../../../../components/ui/SessionCard';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { getEventBySlug } from '../../../../lib/services/eventService';
import { listSessions, sessionMark, type SessionRow } from '../../../../lib/services/sessionService';
import { t } from '../../../../lib/i18n';

// Privremeno, do faze 6: završena predavanja i ocena. Prava sadržina (beleške) dolazi kasnije.
export default function FinishedScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getEventBySlug(slug)
        .then(async (row) => {
          if (!active) return;
          if (!row) {
            setSessions([]);
            return;
          }
          const list = await listSessions(row.id);
          if (!active) return;
          const now = new Date();
          setSessions(list.filter((session) => sessionMark(row.starts_on, row.days, session, now) === 'ended'));
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        });
      return () => {
        active = false;
      };
    }, [slug, attempt]),
  );

  const ended = sessions ?? [];

  return (
    <Screen tabBar scroll>
      <EventExit />
      <Text accessibilityRole="header" style={styles.title}>{t('eventNav.finished')}</Text>
      {!sessions && !error ? <LoadingState fill={false} /> : null}
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {sessions && ended.length === 0 && !error ? (
        <EmptyState icon={<Feather name="check-circle" size={size.iconMd} color={colors.ink} />} text={t('eventNav.noneFinished')} />
      ) : null}
      <View style={styles.list}>
        {ended.map((session) => (
          <SessionCard
            key={session.id}
            session={session}
            mark="ended"
            onPress={() => router.push({ pathname: '/session/[id]/rate', params: { id: session.id } })}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
  list: { gap: space.gap },
});
