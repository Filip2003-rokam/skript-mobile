import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '../ui/Screen';
import { ScreenHeader } from '../ui/ScreenHeader';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState, InlineError, LoadingState } from '../ui/State';
import { Button } from '../ui/Button';
import { colors, fontSize, fonts, size, space } from '../../constants/theme';
import { followUpIsDue } from '../../lib/contactDates';
import { eventMoment } from '../../lib/reminders';
import { eventAgendaHref } from '../../lib/eventRoutes';
import { authErrorMessage } from '../../lib/services/authService';
import { listContacts, updateContact, type ContactListItem } from '../../lib/services/contactService';
import { eventPhase, getMyEvents, type EventRow } from '../../lib/services/eventService';
import { listMeetings, type Meeting } from '../../lib/services/meetingService';
import { listSavedSessionIds } from '../../lib/services/mySessionsService';
import { listSessions, sessionMark } from '../../lib/services/sessionService';
import { sessionInSpan } from '../../lib/web/sessionSpan';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';
import { t } from '../../lib/i18n';
import { Feather } from '@expo/vector-icons';

type Upcoming = { key: string; at: number; label: string; meta: string; onPress: () => void };
type Due = { contacts: ContactListItem[]; upcoming: Upcoming[] };

function meetingAhead(event: EventRow, meeting: Meeting, now: Date): boolean {
  if (meeting.view === 'closed') return false;
  const timing = eventPhase(event.starts_on, event.days, now);
  if (timing.phase === 'after') return false;
  if (timing.phase === 'before') return true;
  return meeting.day >= timing.day;
}

// Follow-up koji je na redu, pa sačuvana predavanja i sastanci koji još nisu prošli.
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
              .map((session) => ({
                key: session.id,
                at: eventMoment(event.starts_on, session.day, session.start_time)?.getTime() ?? Number.MAX_SAFE_INTEGER,
                label: session.title,
                meta: event.name,
                onPress: () => router.push(eventAgendaHref(event.slug)),
              })),
          );
          const meetings = blocks.flatMap(({ event, meetings: rows }) =>
            rows.filter((meeting) => meetingAhead(event, meeting, now)).map((meeting) => ({
              key: meeting.id,
              at: eventMoment(event.starts_on, meeting.day, meeting.time)?.getTime() ?? Number.MAX_SAFE_INTEGER,
              label: meeting.otherName ?? t('reminders.meeting'),
              meta: event.name,
              onPress: () => router.push(eventAgendaHref(event.slug, 'myDay')),
            })),
          );
          setData({
            contacts: contacts.filter((contact) => followUpIsDue(contact.followUpDate, contact.followUpDone, now)),
            upcoming: [...talks, ...meetings].sort((a, b) => a.at - b.at),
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
    return <Screen tabBar><ErrorState text={error} onRetry={retry} /></Screen>;
  }
  if (!data) return <Screen tabBar><LoadingState /></Screen>;
  const empty = data.contacts.length === 0 && data.upcoming.length === 0;

  return (
    <Screen tabBar scroll refreshing={pulling} onRefresh={() => { setPulling(true); retry(); }}>
      <ScreenHeader variant="tab" title={t('tabs.reminders')} />
      {error ? <InlineError text={error} onRetry={retry} /> : null}
      {empty ? <EmptyState icon={<Feather name="bell" size={size.iconMd} color={colors.ink} />} text={t('reminders.empty')} /> : null}
      {data.contacts.length > 0 ? (
        <View style={styles.block}>
          <Text style={styles.section}>{t('reminders.due')}</Text>
          {data.contacts.map((contact) => (
            <View key={contact.id} style={styles.due}>
              <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/contact/[id]', params: { id: contact.id } })} style={styles.dueText}>
                <Text style={styles.name}>{contact.fullName}</Text>
                {contact.eventName ? <Text style={styles.meta}>{contact.eventName}</Text> : null}
              </Pressable>
              <Button size="sm" variant="secondary" label={t('reminders.markDone')} onPress={() => void markDone(contact.id)} />
            </View>
          ))}
        </View>
      ) : null}
      <Section title={t('reminders.upcoming')} rows={data.upcoming} />
    </Screen>
  );
}

function Section({ title, rows }: { title: string; rows: { key: string; label: string; meta?: string; onPress: () => void }[] }) {
  if (rows.length === 0) return null;
  return (
    <View style={styles.block}>
      <Text style={styles.section}>{title}</Text>
      {rows.map((row) => (
        <Pressable key={row.key} accessibilityRole="button" accessibilityLabel={row.label} onPress={row.onPress} style={styles.row}>
          <Text style={styles.name}>{row.label}</Text>
          {row.meta ? <Text style={styles.meta}>{row.meta}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.tight },
  section: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  due: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  dueText: { flex: 1, minWidth: space.none, gap: space.tight / 2 },
  row: { gap: space.tight / 2, paddingVertical: space.tight },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
