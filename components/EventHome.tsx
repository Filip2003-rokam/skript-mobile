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
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { Screen } from './ui/Screen';
import { InlineError, LoadingState } from './ui/State';
import { colors, fontSize, fonts, size, space, trackingWide } from '../constants/theme';
import { authErrorMessage } from '../lib/services/authService';
import { getEventBySlug, eventPhase, type EventRow } from '../lib/services/eventService';
import { sessionIsLive, upcomingSessions } from '../lib/services/sessionService';
import { eventAgendaHref, eventPeopleHref } from '../lib/eventRoutes';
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
        <LoadingState />
      </Screen>
    );
  }

  if (!event) {
    return (
      <Screen tabBar>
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
  const phase = eventPhase(event.starts_on, event.days, now).phase;
  const ended = phase === 'after';
  const live = ended ? [] : facts.sessions.filter((session) => sessionIsLive(event.starts_on, event.days, session, now));
  const next = ended ? [] : upcomingSessions(event.starts_on, event.days, facts.sessions, now, 1);

  return (
    <Screen tabBar scroll refreshing={pulling} onRefresh={() => { setPulling(true); setAttempt((value) => value + 1); }}>
      <View style={styles.hero}>
        <View style={styles.top}>
          <View style={styles.side}>
            <Button
              variant="icon"
              accessibilityLabel={t('tabs.events')}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/events'))}
            >
              <Feather name="chevron-left" size={size.iconMd} color={colors.ink} />
            </Button>
          </View>
          <Text style={styles.eventName} numberOfLines={2}>
            {event.name}
          </Text>
          <View style={[styles.side, styles.sideEnd]}>
            <InboxBell eventId={event.id} slug={slug} />
          </View>
        </View>
        <HomeMark />
        <Text style={styles.question}>{t('home.question')}</Text>
        <AskInline slug={slug} thread={thread} />
        <StatusPills live={live.length} linksToday={facts.linksToday} />
        {phase === 'during' ? <HereToggle key={`${event.id}:${attempt}`} eventId={event.id} /> : null}
      </View>
      <View style={styles.nav}>
        <Button label={t('tabs.agenda')} variant="secondary" style={styles.navButton} onPress={() => router.push(eventAgendaHref(slug))}>
          <Feather name="calendar" size={size.iconSm} color={colors.ink} />
        </Button>
        <Button label={t('home.peopleHere')} variant="secondary" style={styles.navButton} onPress={() => router.push(eventPeopleHref(slug))}>
          <Feather name="users" size={size.iconSm} color={colors.ink} />
        </Button>
      </View>
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      <Section title={t('home.try')}>
        <TryCards cards={buildTryCards((question) => void thread.send(question), live[0]?.title ?? null, next[0]?.title ?? null, facts.suggestions, facts.followUps, ended)} />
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
  top: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
  },
  nav: { flexDirection: 'row', gap: space.tight * 2 },
  navButton: { flex: 1 },
  side: {
    width: size.buttonSm,
  },
  sideEnd: {
    alignItems: 'flex-end',
  },
  eventName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontSize.fs11,
    color: colors.textMuted,
    letterSpacing: trackingWide,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  question: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs17,
    color: colors.ink,
    textAlign: 'center',
  },
});
