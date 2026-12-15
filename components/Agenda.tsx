import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { AgendaFilters } from './agenda/AgendaFilters';
import { AgendaList } from './agenda/AgendaList';
import { SessionSheet } from './agenda/SessionSheet';
import { EventExit } from './event/EventExit';
import { EmptyState } from './ui/EmptyState';
import { EventCover, useCoverCollapse } from './ui/EventCover';
import { useTabBarInset } from './ui/TabBar';
import { Screen } from './ui/Screen';
import { ScreenHeader } from './ui/ScreenHeader';
import { InlineError, LoadingState } from './ui/State';
import { colors, size, space } from '../constants/theme';
import { authErrorMessage } from '../lib/services/authService';
import { eventPhase, eventPlaceLine, getEventBySlug, type EventRow } from '../lib/services/eventService';
import { listSessions, sessionMark, type SessionRow } from '../lib/services/sessionService';
import { t } from '../lib/i18n';
import { MyDay } from './agenda/MyDay';
import { Segmented } from './ui/Segmented';
import { sessionCalendarDraft } from '../lib/reminders';
import { cardExtras } from './agenda/cardExtras';
import { isFeatureEnabled } from '../lib/web/eventFeatures';
import { useSavedSessions } from './agenda/useSavedSessions';
import { withOfflineCache } from '../lib/offlineCache';
import { OfflineNote } from './ui/OfflineNote';
import { useMeetings } from './meetings/useMeetings';
import { listSavedSessionIds } from '../lib/services/mySessionsService';

const minute = 60_000;

export type AgendaView = 'agenda' | 'myDay';

export function Agenda({ slug, view = 'agenda', onView, openSessionId }: { slug: string; view?: AgendaView; onView?: (next: AgendaView) => void; openSessionId?: string }) {
  const [event, setEvent] = useState<EventRow | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [day, setDay] = useState(1);
  const [room, setRoom] = useState<string | null>(null);
  const [selected, setSelected] = useState<SessionRow | null>(null);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pulling, setPulling] = useState(false);
  const loadedId = useRef<string | null>(null);
  const loadedSlug = useRef<string | null>(null);
  const openedSession = useRef<string | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const contactsOn = event ? isFeatureEnabled(event.features, 'contacts', event.access_mode) : false;
  const meetings = useMeetings(event, contactsOn);
  const tabInset = useTabBarInset();
  const cover = useCoverCollapse();
  const { savedIds, setSavedIds, saveError, toggleSaved } = useSavedSessions(event, sessions, ready);
  const show = (session: SessionRow) => { setSelected(session); setOpen(true); };
  const extras = cardExtras({ savedIds, toggleSaved, show });

  useEffect(() => {
    if (loadedSlug.current !== slug) {
      loadedSlug.current = null;
      loadedId.current = null;
      setEvent(null);
      setSessions([]);
      setReady(false);
      setOpen(false);
    }
    setError(null);
  }, [slug, attempt]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setNow(new Date());
      const timer = setInterval(() => setNow(new Date()), minute);
      withOfflineCache(`agenda:2:${slug}`, async () => {
        const row = await getEventBySlug(slug);
        if (!row) return null;
        const list = await listSessions(row.id);
        const saved = await listSavedSessionIds(list.map((session) => session.id)).catch(() => new Set<string>());
        return { row, list, saved: [...saved] };
      })
        .then(async ({ value, offline: fromCache, savedAt }) => {
          if (!active) return;
          if (!value) return;
          const { row, list } = value;
          if (loadedId.current !== row.id) {
            loadedId.current = row.id;
            const timing = eventPhase(row.starts_on, row.days);
            const count = row.days && row.days > 0 ? row.days : 1;
            const next = timing.phase === 'during' ? timing.day : 1;
            setDay(Math.min(Math.max(next, 1), count));
            setRoom(null);
          }
          loadedSlug.current = slug;
          setEvent(row);
          setSessions(list);
          setSavedIds(new Set(value.saved));
          setOffline(fromCache ? savedAt : null);
          void meetings.reload();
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
        clearInterval(timer);
      };
    }, [slug, attempt]),
  );

  useEffect(() => {
    if (!openSessionId || openedSession.current === openSessionId) return;
    const session = sessions.find((row) => row.id === openSessionId);
    if (!session) return;
    openedSession.current = openSessionId;
    const count = event?.days && event.days > 0 ? event.days : 1;
    if (session.day) setDay(Math.min(Math.max(session.day, 1), count));
    show(session);
  }, [openSessionId, sessions, event?.days]);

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
            icon={<Feather name={error ? 'alert-circle' : 'calendar'} size={size.iconMd} color={colors.ink} />}
            text={error ?? t('errors.eventMissingRescan')}
            action={error ? t('common.retry') : t('common.scan')}
            onAction={() => (error ? setAttempt((value) => value + 1) : router.push('/scan'))}
          />
        </View>
      </Screen>
    );
  }

  const dayCount = event.days && event.days > 0 ? event.days : 1;
  const days = Array.from({ length: dayCount }, (_, index) => index + 1);
  const rooms = Array.isArray(event.rooms) ? event.rooms : [];
  const openMark = selected ? sessionMark(event.starts_on, event.days, selected, now) : 'upcoming';

  return (
    <Screen tabBar flush>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.list, { paddingBottom: tabInset }]} keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={(scroll) => cover.onScroll(scroll.nativeEvent.contentOffset.y)}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => { setPulling(true); setAttempt((value) => value + 1); }} tintColor={colors.ink} colors={[colors.ink]} />}
      >
        {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
        {offline ? <OfflineNote savedAt={offline} onRetry={() => setAttempt((value) => value + 1)} /> : null}
        <EventCover
          variant="bar"
          collapsed={cover.collapsed}
          name={event.name}
          place={eventPlaceLine(event)}
          coverUri={event.cover_url}
          logoUri={event.logo_url}
          left={<EventExit />}
        />
        <ScreenHeader variant="tab" plain title={t('tabs.agenda')} />
        <Segmented
          value={view}
          options={[
            { id: 'agenda', label: t('agenda.viewAgenda') },
            { id: 'myDay', label: t('agenda.viewMyDay') },
          ]}
          onChange={(id) => {
            onView?.(id === 'myDay' ? 'myDay' : 'agenda');
            setRoom(null);
          }}
        />
        <AgendaFilters days={days} day={day} onDay={setDay} rooms={view === 'agenda' ? rooms : []} room={room} onRoom={setRoom} />
        {view === 'agenda' ? (
          <AgendaList event={event} sessions={sessions} day={day} room={room} now={now} onOpen={show} extras={extras} />
        ) : (
          <MyDay
            event={event}
            sessions={sessions}
            savedIds={savedIds}
            meetings={meetings.meetings}
            day={day}
            now={now}
            onOpen={show}
            extras={extras}
            onMeetingChanged={() => void meetings.reload()}
          />
        )}
      </ScrollView>
      <SessionSheet
        session={selected}
        mark={openMark}
        open={open}
        onClose={() => setOpen(false)}
        saved={selected ? savedIds.has(selected.id) : false}
        saveError={saveError}
        onToggleSave={selected ? () => void toggleSaved(selected) : undefined}
        calendar={selected ? sessionCalendarDraft(event, selected) : null}
        slug={slug}
        summariesOn={isFeatureEnabled(event.features, 'summaries', event.access_mode)}
        qaOn={isFeatureEnabled(event.features, 'qa', event.access_mode)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.gap,
  },
  scroll: { flex: 1 },
  list: { gap: space.gap },
});
