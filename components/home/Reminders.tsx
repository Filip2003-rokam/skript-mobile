import { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { PersonCard } from '../contact/PersonCard';
import { Screen } from '../ui/Screen';
import { ScreenHeader } from '../ui/ScreenHeader';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState, InlineError, LoadingState } from '../ui/State';
import { Button } from '../ui/Button';
import { colors, fontSize, fonts, pressScale, size, space, trackingWide } from '../../constants/theme';
import { followUpIsDue, formatDateToIso } from '../../lib/contactDates';
import { eventMoment } from '../../lib/reminders';
import { eventAgendaHref } from '../../lib/eventRoutes';
import { dayLabel, timeLabel } from '../../lib/format/date';
import { authErrorMessage } from '../../lib/services/authService';
import { getContact, listContacts, updateContact, type ContactListItem } from '../../lib/services/contactService';
import { eventPhase, getMyEvents, type EventRow } from '../../lib/services/eventService';
import { listMeetings, type Meeting } from '../../lib/services/meetingService';
import { listSavedSessionIds } from '../../lib/services/mySessionsService';
import { listSessions, sessionMark } from '../../lib/services/sessionService';
import { splitDraft } from '../../lib/services/voiceNoteService';
import { sessionInSpan } from '../../lib/web/sessionSpan';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';
import { t } from '../../lib/i18n';

type UpcomingKind = 'talk' | 'meeting';
type Upcoming = {
  key: string;
  at: Date | null;
  kind: UpcomingKind;
  title: string;
  eventName: string;
  onPress: () => void;
};

type Due = { contacts: ContactListItem[]; upcoming: Upcoming[] };

function meetingAhead(event: EventRow, meeting: Meeting, now: Date): boolean {
  if (meeting.view === 'closed') return false;
  const timing = eventPhase(event.starts_on, event.days, now);
  if (timing.phase === 'after') return false;
  if (timing.phase === 'before') return true;
  return meeting.day >= timing.day;
}

function groupUpcoming(rows: Upcoming[]): { key: string; title: string; rows: Upcoming[] }[] {
  const groups = new Map<string, Upcoming[]>();
  for (const row of rows) {
    const key = row.at ? formatDateToIso(row.at) : 'none';
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.entries()].map(([key, items]) => ({
    key,
    title: items[0]?.at ? dayLabel(items[0].at) : t('reminders.upcoming'),
    rows: items,
  }));
}

async function writeMail(contact: ContactListItem) {
  const full = await getContact(contact.id);
  if (!full) {
    router.push({ pathname: '/contact/[id]', params: { id: contact.id } });
    return;
  }
  const { subject, body } = splitDraft(full.followUpDraft);
  if (subject || body) {
    const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    await Linking.openURL(`mailto:${full.email?.trim() ?? ''}?${query}`);
    return;
  }
  router.push({ pathname: '/contact/[id]', params: { id: contact.id } });
}

export function Reminders() {
  const [data, setData] = useState<Due | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pulling, setPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void attempt;
      const now = new Date();
      Promise.all([listContacts(), getMyEvents()])
        .then(async ([contacts, events]) => {
          const blocks = await Promise.all(events.map(async (event) => {
            const sessions = await listSessions(event.id);
            const saved = await listSavedSessionIds(sessions.map((session) => session.id));
            const meetings = isFeatureEnabled(event.features, 'contacts', event.access_mode) ? await listMeetings(event.id) : [];
            return { event, sessions, saved, meetings };
          }));
          if (!active) return;
          const talks = blocks.flatMap(({ event, sessions, saved }) =>
            sessions
              .filter((session) => sessionInSpan(session.day, event.days) && saved.has(session.id) && sessionMark(event.starts_on, event.days, session, now) !== 'ended')
              .map((session) => {
                const at = eventMoment(event.starts_on, session.day, session.start_time);
                return {
                  key: session.id,
                  at,
                  kind: 'talk' as const,
                  title: session.title,
                  eventName: event.name,
                  onPress: () => router.push(eventAgendaHref(event.slug, 'agenda', session.id)),
                };
              }),
          );
          const meetings = blocks.flatMap(({ event, meetings: rows }) =>
            rows.filter((meeting) => meetingAhead(event, meeting, now)).map((meeting) => {
              const at = eventMoment(event.starts_on, meeting.day, meeting.time);
              return {
                key: meeting.id,
                at,
                kind: 'meeting' as const,
                title: meeting.otherName ?? t('reminders.meeting'),
                eventName: event.name,
                onPress: () => router.push(eventAgendaHref(event.slug, 'myDay')),
              };
            }),
          );
          setData({
            contacts: contacts.filter((contact) => followUpIsDue(contact.followUpDate, contact.followUpDone, now)),
            upcoming: [...talks, ...meetings].sort((a, b) => (a.at?.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.at?.getTime() ?? Number.MAX_SAFE_INTEGER)),
          });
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

  async function markDone(id: string) {
    try {
      await updateContact(id, { followUpDone: true });
      setData((current) => current ? { ...current, contacts: current.contacts.filter((contact) => contact.id !== id) } : current);
    } catch (cause) {
      setError(authErrorMessage(cause));
    }
  }

  if (!data && error) {
    return (
      <Screen tabBar>
        <ScreenHeader variant="tab" mark title={t('tabs.reminders')} actions={[{ icon: 'settings', label: t('mySkript.settings'), onPress: () => router.push('/settings') }]} />
        <ErrorState text={error} onRetry={retry} />
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen tabBar>
        <ScreenHeader variant="tab" mark title={t('tabs.reminders')} actions={[{ icon: 'settings', label: t('mySkript.settings'), onPress: () => router.push('/settings') }]} />
        <LoadingState />
      </Screen>
    );
  }

  const header = (
    <ScreenHeader
      variant="tab"
      mark
      title={t('tabs.reminders')}
      actions={[{ icon: 'settings', label: t('mySkript.settings'), onPress: () => router.push('/settings') }]}
    />
  );

  return (
    <Screen tabBar scroll refreshing={pulling} onRefresh={() => { setPulling(true); retry(); }}>
      {header}
      {error ? <InlineError text={error} onRetry={retry} /> : null}
      <View style={styles.block}>
        <Text style={styles.section}>{t('reminders.due')}</Text>
        {data.contacts.length === 0 ? (
          <EmptyState icon={<Feather name="bell" size={size.iconMd} color={colors.ink} />} text={t('reminders.dueEmpty')} />
        ) : data.contacts.map((contact) => (
          <PersonCard
            key={contact.id}
            contact={contact}
            showEvent
            status="row"
            onPress={() => router.push({ pathname: '/contact/[id]', params: { id: contact.id } })}
            right={(
              <View style={styles.actions}>
                <Button
                  variant="icon"
                  size="sm"
                  accessibilityLabel={t('reminders.writeMail')}
                  onPress={() => void writeMail(contact).catch((cause) => setError(authErrorMessage(cause)))}
                >
                  <Feather name="mail" size={size.iconSm} color={colors.ink} />
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  accessibilityLabel={t('reminders.markDone')}
                  onPress={() => void markDone(contact.id)}
                >
                  <Feather name="check" size={size.iconSm} color={colors.ok} />
                </Button>
              </View>
            )}
          />
        ))}
      </View>
      <View style={styles.block}>
        <Text style={styles.section}>{t('reminders.upcoming')}</Text>
        {data.upcoming.length === 0 ? (
          <EmptyState icon={<Feather name="calendar" size={size.iconMd} color={colors.ink} />} text={t('reminders.upcomingEmpty')} />
        ) : groupUpcoming(data.upcoming).map((group) => (
          <View key={group.key} style={styles.day}>
            <Text style={styles.dayTitle}>{group.title}</Text>
            {group.rows.map((row) => (
              <Pressable
                key={row.key}
                accessibilityRole="button"
                accessibilityLabel={row.kind === 'talk' ? t('reminders.talk') : t('reminders.meeting')}
                onPress={row.onPress}
                style={({ pressed }) => [styles.item, pressed && { transform: [{ scale: pressScale }] }]}
              >
                <Feather name={row.kind === 'talk' ? 'mic' : 'users'} size={size.iconMd} color={colors.ink} />
                <View style={styles.itemBody}>
                  <Text numberOfLines={2} style={styles.name}>{row.title}</Text>
                  {row.at ? <Text style={styles.meta}>{timeLabel(row.at)}</Text> : null}
                  <Text numberOfLines={1} style={styles.meta}>{row.eventName}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.tight },
  section: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.tight },
  day: { gap: space.tight },
  dayTitle: { fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: space.gap, paddingVertical: space.tight },
  itemBody: { flex: 1, minWidth: space.none, gap: space.tight / 2 },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
