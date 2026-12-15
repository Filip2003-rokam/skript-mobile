import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AskInline } from '../ask/AskInline';
import { useAskThread } from '../ask/useAskThread';
import { EventExit } from '../event/EventExit';
import { EventCover, useCoverCollapse } from '../ui/EventCover';
import { Screen } from '../ui/Screen';
import { ScreenHeader } from '../ui/ScreenHeader';
import { InlineError, LoadingState } from '../ui/State';
import { colors, fontSize, fonts, space, touchInset } from '../../constants/theme';
import { authErrorMessage } from '../../lib/services/authService';
import { eventPlaceLine, getEventBySlug, type EventRow } from '../../lib/services/eventService';
import { getEventRecap } from '../../lib/services/recapService';
import { listSessions } from '../../lib/services/sessionService';
import { sessionInSpan } from '../../lib/web/sessionSpan';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';
import type { RecapContent } from '../../lib/web/recap';
import { t } from '../../lib/i18n';

// Posle eventa: naslov, glavne poruke, predavanja sa beleškama i pitanje o sesiji.
export function RecapScreen({ slug, ask, onAsked }: { slug: string; ask?: string; onAsked?: () => void }) {
  const [event, setEvent] = useState<EventRow | null>(null);
  const [recap, setRecap] = useState<RecapContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const cover = useCoverCollapse();
  const thread = useAskThread(slug);
  const sentAsk = useRef<string | null>(null);

  useEffect(() => {
    if (!ask || sentAsk.current === ask) return;
    sentAsk.current = ask;
    void thread.send(ask);
    onAsked?.();
  }, [ask, thread, onAsked]);

  useEffect(() => {
    let active = true;
    getEventBySlug(slug)
      .then(async (row) => {
        if (!active) return;
        setEvent(row);
        if (!row) {
          setRecap(null);
          return;
        }
        const [stored, sessions] = await Promise.all([getEventRecap(row.id), listSessions(row.id)]);
        const allowed = new Set(sessions.filter((session) => sessionInSpan(session.day, row.days)).map((session) => session.id));
        setRecap(stored ? { ...stored, sessions: stored.sessions.filter((session) => allowed.has(session.id)) } : null);
        setError(null);
      })
      .catch((cause) => {
        if (active) setError(authErrorMessage(cause));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const notesOn = event ? isFeatureEnabled(event.features, 'summaries', event.access_mode) : false;

  return (
    <Screen tabBar scroll onScroll={cover.onScroll}>
      {event ? (
        <EventCover variant="bar" collapsed={cover.collapsed} name={event.name} place={eventPlaceLine(event)} coverUri={event.cover_url} logoUri={event.logo_url} left={<EventExit />} />
      ) : <EventExit />}
      <ScreenHeader variant="tab" plain title={t('recap.title')} />
      {!ready && !error ? <LoadingState fill={false} /> : null}
      {error ? <InlineError text={error} /> : null}
      {ready && !recap && !error ? <Text style={styles.meta}>{t('recap.empty')}</Text> : null}
      {recap ? (
        <View style={styles.block}>
          <Text style={styles.kicker}>{t('recap.messages')}</Text>
          {recap.messages.map((message) => <Text key={message} style={styles.body}>{message}</Text>)}
          <Text style={styles.kicker}>{t('recap.sessions')}</Text>
          {recap.sessions.map((session) => (
            <View key={session.id} style={styles.talk}>
              <Text style={styles.talkTitle}>{session.title}</Text>
              {session.speakers.length > 0 ? <Text style={styles.meta}>{session.speakers.join(', ')}</Text> : null}
              {notesOn ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/e/[slug]/finished', params: { slug } })}
                  hitSlop={touchInset(fontSize.fs13)}
                >
                  <Text style={styles.link}>{t('summary.take')}</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
          <AskInline slug={slug} thread={thread} placeholder={t('recap.ask')} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.gap },
  kicker: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  talk: { gap: space.tight },
  talkTitle: { fontFamily: fonts.bold, fontSize: fontSize.fs17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  link: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink, textDecorationLine: 'underline' },
});
