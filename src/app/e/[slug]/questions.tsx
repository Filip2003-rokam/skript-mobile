import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { EventExit } from '../../../../components/event/EventExit';
import { EventCover, useCoverCollapse } from '../../../../components/ui/EventCover';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { ScreenHeader } from '../../../../components/ui/ScreenHeader';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, fontSize, fonts, radius, size, space } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { eventPlaceLine, getEventBySlug, type EventRow } from '../../../../lib/services/eventService';
import { listEventQuestions, questionsByVotes, type AudienceQuestion } from '../../../../lib/services/questionService';
import { listSessions, sessionMark, type SessionRow } from '../../../../lib/services/sessionService';
import { sessionInSpan } from '../../../../lib/web/sessionSpan';
import { isFeatureEnabled } from '../../../../lib/web/eventFeatures';
import { t } from '../../../../lib/i18n';

// Sva pitanja eventa: uživo prvo, u predavanju više glasova prvo. Moderator ostaje na webu.
export default function AllQuestionsScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [talks, setTalks] = useState<SessionRow[] | null>(null);
  const [questions, setQuestions] = useState<AudienceQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const cover = useCoverCollapse();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void attempt;
      const load = () => {
        getEventBySlug(slug)
          .then(async (row) => {
            if (!active) return;
            if (!row || !isFeatureEnabled(row.features, 'qa', row.access_mode)) {
              setEvent(row);
              setTalks([]);
              setQuestions([]);
              return;
            }
            setEvent(row);
            const sessions = (await listSessions(row.id)).filter((session) => sessionInSpan(session.day, row.days));
            if (!active) return;
            const now = new Date();
            const ordered = [...sessions].sort((a, b) => {
              const live = Number(sessionMark(row.starts_on, row.days, b, now) === 'live') - Number(sessionMark(row.starts_on, row.days, a, now) === 'live');
              if (live !== 0) return live;
              return (a.day ?? 1) - (b.day ?? 1) || (a.start_time ?? '').localeCompare(b.start_time ?? '');
            });
            setTalks(ordered);
            setQuestions(await listEventQuestions(ordered.map((session) => session.id)));
            setError(null);
          })
          .catch((cause) => {
            if (active) setError(authErrorMessage(cause));
          });
      };
      load();
      const timer = setInterval(load, 10_000);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [slug, attempt]),
  );

  const qaOn = event ? isFeatureEnabled(event.features, 'qa', event.access_mode) : false;

  return (
    <Screen tabBar scroll onScroll={cover.onScroll}>
      {event ? (
        <EventCover variant="bar" collapsed={cover.collapsed} name={event.name} place={eventPlaceLine(event)} coverUri={event.cover_url} logoUri={event.logo_url} left={<EventExit />} />
      ) : <EventExit />}
      <ScreenHeader variant="tab" plain title={t('questions.all')} />
      {!talks && !error ? <LoadingState fill={false} /> : null}
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {event && !qaOn ? <Text style={styles.meta}>{t('questions.off')}</Text> : null}
      {talks && talks.length === 0 && qaOn && !error ? (
        <EmptyState icon={<Feather name="message-circle" size={size.iconMd} color={colors.ink} />} text={t('questions.empty')} />
      ) : null}
      <View style={styles.list}>
        {(talks ?? []).map((session) => {
          const rows = questionsByVotes(questions.filter((row) => row.session_id === session.id));
          const live = event ? sessionMark(event.starts_on, event.days, session) === 'live' : false;
          return (
            <View key={session.id} style={[styles.talk, live && styles.live]}>
              <Text style={styles.talkTitle}>{session.title}</Text>
              <Text style={styles.meta}>{live ? `${t('questions.live')} · ` : ''}{t('questions.count', { count: rows.length })}</Text>
              {rows.length === 0 ? <Text style={styles.meta}>{t('questions.empty')}</Text> : null}
              {rows.map((row) => (
                <View key={row.id} style={styles.question}>
                  <Text style={styles.body}>{row.body}</Text>
                  <Text style={styles.meta}>{row.vote_count} · {row.display_name || t('questions.anonymous')}</Text>
                </View>
              ))}
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.card },
  talk: { gap: space.gap, padding: space.card, borderRadius: radius.card, backgroundColor: colors.surface },
  live: { borderWidth: size.ring, borderColor: colors.live },
  talkTitle: { fontFamily: fonts.bold, fontSize: fontSize.fs17, color: colors.ink },
  question: { gap: space.tight },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
