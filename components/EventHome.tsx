import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { emptyFacts, loadFacts, type HomeFacts } from './home/loadHome';
import { HomeMark } from './home/HomeMark';
import { InboxBell } from './home/InboxBell';
import { Section } from './home/HomeSections';
import { AskInline } from './ask/AskInline';
import { useAskThread } from './ask/useAskThread';
import { StatusPills } from './home/StatusPills';
import { HereToggle } from './home/HereToggle';
import { buildTryCards, TryCards } from './home/TryCards';
import { HomeNext } from './home/HomeNext';
import { EventExit } from './event/EventExit';
import { Button } from './ui/Button';
import { EventCover } from './ui/EventCover';
import { EmptyState } from './ui/EmptyState';
import { Screen } from './ui/Screen';
import { InlineError, LoadingState } from './ui/State';
import { colors, fontSize, fonts, size, space } from '../constants/theme';
import { authErrorMessage } from '../lib/services/authService';
import { eventPlaceLine, getEventBySlug, eventPhase, type EventRow } from '../lib/services/eventService';
import { sessionIsLive, sessionMark, upcomingSessions } from '../lib/services/sessionService';
import { isFeatureEnabled } from '../lib/web/eventFeatures';
import { SummaryFlow } from './summary/SummaryFlow';
import { t } from '../lib/i18n';

// ask: pitanje koje je stiglo sa drugog ekrana (npr. „Pitaj o ovom predavanju“). Šalje se jednom.
export function EventHome({ slug, ask, onAsked }: { slug: string; ask?: string; onAsked?: () => void }) {
  const [event, setEvent] = useState<EventRow | null>(null);
  const [facts, setFacts] = useState<HomeFacts>(emptyFacts);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Povuci nadole: isto učitavanje, a krug nestaje tek kad stignu podaci.
  const [pulling, setPulling] = useState(false);
  const loadedSlug = useRef<string | null>(null);
  const thread = useAskThread(slug);
  const askedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ask || askedRef.current === ask) return;
    askedRef.current = ask;
    void thread.send(ask);
    onAsked?.();
  }, [ask, thread, onAsked]);

  useEffect(() => {
    if (loadedSlug.current !== slug) {
      loadedSlug.current = null;
      setEvent(null);
      setFacts(emptyFacts);
      setReady(false);
    }
    setError(null);
  }, [slug, attempt]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getEventBySlug(slug)
        .then(async (row) => {
          if (!active) return;
          if (!row) {
            setEvent(null);
            return;
          }
          setEvent(row);
          const next = await loadFacts(row.id);
          if (!active) return;
          setFacts(next);
          loadedSlug.current = slug;
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        })
        .finally(() => {
          if (!active) return;
          setReady(true);
          setPulling(false);
        });
      return () => {
        active = false;
      };
    }, [slug, attempt]),
  );

  if (!event && !ready) {
    return (
      <Screen tabBar>
        <EventExit />
        <LoadingState />
      </Screen>
    );
  }

  if (!event) {
    return (
      <Screen tabBar>
        <EventExit />
        <View style={styles.center}>
          <EmptyState
            icon={<Feather name={error ? 'alert-circle' : 'camera'} size={size.iconMd} color={colors.ink} />}
            text={error ?? t('errors.eventMissingRescan')}
            action={error ? t('common.retry') : t('common.scan')}
            onAction={() => (error ? setAttempt((value) => value + 1) : router.push('/scan'))}
          />
        </View>
      </Screen>
    );
  }

  const now = new Date();
  const matchingOn = isFeatureEnabled(event.features, 'matching', event.access_mode);
  const contactsOn = isFeatureEnabled(event.features, 'contacts', event.access_mode);
  const phase = eventPhase(event.starts_on, event.days, now).phase;
  const ended = phase === 'after';
  const live = ended ? [] : facts.sessions.filter((session) => sessionIsLive(event.starts_on, event.days, session, now));
  const next = ended ? [] : upcomingSessions(event.starts_on, event.days, facts.sessions, now, 1);

  return (
    <Screen tabBar scroll refreshing={pulling} onRefresh={() => { setPulling(true); setAttempt((value) => value + 1); }}>
      <EventCover
        name={event.name}
        place={eventPlaceLine(event)}
        coverUri={event.cover_url}
        logoUri={event.logo_url}
        left={<EventExit />}
        right={matchingOn || contactsOn ? <InboxBell eventId={event.id} slug={slug} /> : null}
      />
      {isFeatureEnabled(event.features, 'qa', event.access_mode) ? (
        <Button size="sm" variant="ghost" label={t('questions.all')} onPress={() => router.push({ pathname: '/e/[slug]/questions', params: { slug } })} />
      ) : null}
      {isFeatureEnabled(event.features, 'summaries', event.access_mode) && facts.sessions.some((session) => sessionMark(event.starts_on, event.days, session, now) === 'ended') ? (
        <Section title={t('summary.ready')}>
          {facts.sessions.filter((session) => sessionMark(event.starts_on, event.days, session, now) === 'ended').map((session) => (
            <SummaryFlow key={session.id} sessionId={session.id} sessionTitle={session.title} />
          ))}
        </Section>
      ) : null}
      <View style={styles.hero}>
        <HomeMark />
        <Text style={styles.question}>{t('home.question')}</Text>
        <AskInline slug={slug} thread={thread} />
        <StatusPills live={live.length} linksToday={matchingOn || contactsOn ? facts.linksToday : 0} />
        {phase === 'during' && matchingOn ? <HereToggle key={`${event.id}:${attempt}`} eventId={event.id} /> : null}
      </View>
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      <Section title={t('home.try')}>
        <TryCards cards={buildTryCards((question) => void thread.send(question), live[0]?.title ?? null, next[0]?.title ?? null, facts.suggestions, facts.followUps, ended, { matching: matchingOn, contacts: contactsOn })} />
      </Section>
      {ended ? null : <HomeNext slug={slug} startsOn={event.starts_on} days={event.days} sessions={facts.sessions} now={now} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    gap: space.gap,
    paddingTop: space.gap,
  },
  question: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs17,
    color: colors.ink,
    textAlign: 'center',
  },
});
