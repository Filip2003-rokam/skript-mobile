import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Button } from '../../../../components/ui/Button';
import { EventExit } from '../../../../components/event/EventExit';
import { EventCover, useCoverCollapse } from '../../../../components/ui/EventCover';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { ScreenHeader } from '../../../../components/ui/ScreenHeader';
import { SummaryFlow } from '../../../../components/summary/SummaryFlow';
import { SessionRateTab } from '../../../../components/agenda/SessionRateTab';
import { isFeatureEnabled } from '../../../../lib/web/eventFeatures';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, fontSize, fonts, size, space } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { getEventBySlug, eventPlaceLine, type EventRow } from '../../../../lib/services/eventService';
import { listSessions, sessionMark, type SessionRow } from '../../../../lib/services/sessionService';
import { sessionInSpan } from '../../../../lib/web/sessionSpan';
import { t } from '../../../../lib/i18n';

// Završena predavanja po danu: lične beleške i ocena.
export default function FinishedScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [event, setEvent] = useState<EventRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [notesId, setNotesId] = useState<string | null>(null);
  const cover = useCoverCollapse();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void attempt;
      getEventBySlug(slug)
        .then(async (row) => {
          if (!active) return;
          if (!row) {
            setEvent(null);
            setSessions([]);
            return;
          }
          setEvent(row);
          const list = await listSessions(row.id);
          if (!active) return;
          const now = new Date();
          setSessions(list.filter((session) => sessionInSpan(session.day, row.days) && sessionMark(row.starts_on, row.days, session, now) === 'ended'));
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
    <Screen tabBar scroll onScroll={cover.onScroll}>
      {event ? (
        <EventCover
          variant="bar"
          collapsed={cover.collapsed}
          name={event.name}
          place={eventPlaceLine(event)}
          coverUri={event.cover_url}
          logoUri={event.logo_url}
          left={<EventExit />}
        />
      ) : <EventExit />}
      <ScreenHeader variant="tab" plain title={t('eventNav.finished')} />
      {!sessions && !error ? <LoadingState fill={false} /> : null}
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {sessions && ended.length === 0 && !error ? (
        <EmptyState icon={<Feather name="check-circle" size={size.iconMd} color={colors.ink} />} text={t('eventNav.noneFinished')} />
      ) : null}
      <View style={styles.list}>
        {groupByDay(ended).map((group) => (
          <View key={group.day} style={styles.day}>
            <Text style={styles.dayTitle}>{t('agenda.dayN', { day: group.day })}</Text>
            {group.sessions.map((session) => (
              <View key={session.id} style={styles.talk}>
                <Text style={styles.talkTitle}>{session.title}</Text>
                {event && isFeatureEnabled(event.features, 'summaries', event.access_mode) ? (
                  notesId === session.id ? (
                    <SummaryFlow sessionId={session.id} sessionTitle={session.title} />
                  ) : (
                    <Button label={t('summary.take')} onPress={() => setNotesId(session.id)} />
                  )
                ) : null}
                <SessionRateTab sessionId={session.id} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

function groupByDay(sessions: SessionRow[]): { day: number; sessions: SessionRow[] }[] {
  const days = new Map<number, SessionRow[]>();
  for (const session of sessions) {
    const day = session.day ?? 1;
    days.set(day, [...(days.get(day) ?? []), session]);
  }
  return [...days.entries()].sort((a, b) => a[0] - b[0]).map(([day, list]) => ({ day, sessions: list }));
}

const styles = StyleSheet.create({
  list: { gap: space.card },
  day: { gap: space.gap },
  dayTitle: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  talk: { gap: space.gap },
  talkTitle: { fontFamily: fonts.display, fontSize: fontSize.fs19, color: colors.ink },
});
