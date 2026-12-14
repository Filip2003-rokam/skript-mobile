import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { SaveEmail } from './auth/SaveEmail';
import { Button } from './ui/Button';
import { ConferenceList } from './home/ConferenceList';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';
import { Screen } from './ui/Screen';
import { SkriptMark } from './ui/SkriptMark';
import { ErrorState, InlineError, LoadingState } from './ui/State';
import { colors, fontSize, fonts, pressScale, radius, size, space, trackingTight, trackingWide } from '../constants/theme';
import { followUpIsDue, toDisplayDate } from '../lib/contactDates';
import { eventHref } from '../lib/eventRoutes';
import { authErrorMessage } from '../lib/services/authService';
import { listContacts, type ContactListItem } from '../lib/services/contactService';
import { eventPhase, getMyEvents, type EventRow } from '../lib/services/eventService';
import { listMySessionNotes } from '../lib/services/sessionNoteService';
import { t } from '../lib/i18n';

type Data = { events: EventRow[]; contacts: ContactListItem[]; sessionNotes: number };

// Moj Skript: sve sa svih eventa na jednom mestu. Šta je na redu, event koji upravo traje i brojke.
export function MySkriptHome() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pulling, setPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getMyEvents(), listContacts(), listMySessionNotes()])
        .then(([events, contacts, sessionNotes]) => {
          if (!active) return;
          setData({ events, contacts, sessionNotes: sessionNotes.length });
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

  if (!data && error) {
    return (
      <Screen tabBar>
        <ErrorState text={error} onRetry={retry} />
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen tabBar>
        <LoadingState />
      </Screen>
    );
  }

  const now = new Date();
  const live = data.events.filter((event) => eventPhase(event.starts_on, event.days, now).phase === 'during');
  const due = data.contacts.filter((contact) => followUpIsDue(contact.followUpDate, contact.followUpDone, now));
  const notes = data.contacts.filter((contact) => contact.note?.trim()).length + data.sessionNotes;
  const empty = data.events.length === 0 && data.contacts.length === 0;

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
      <View style={styles.top}>
        <SkriptMark size={fontSize.fs22} />
        <Button variant="icon" accessibilityLabel={t('mySkript.settings')} onPress={() => router.push('/settings')}>
          <Feather name="settings" size={size.iconMd} color={colors.ink} />
        </Button>
      </View>
      <Text accessibilityRole="header" style={styles.title}>{t('tabs.conferences')}</Text>
      {error ? <InlineError text={error} onRetry={retry} /> : null}
      <SaveEmail />

      {empty ? (
        <EmptyState
          icon={<Feather name="camera" size={size.iconMd} color={colors.ink} />}
          text={t('mySkript.empty')}
          action={t('common.scan')}
          onAction={() => router.push('/scan')}
        />
      ) : null}

      {live.map((event) => (
        <Card key={event.id} variant="featured" style={styles.now} onPress={() => router.push(eventHref(event.slug))}>
          <View style={styles.nowHead}>
            <View style={styles.liveDot} />
            <Text style={styles.kicker}>{t('mySkript.now')}</Text>
          </View>
          <Text style={styles.nowName}>{event.name}</Text>
          <Text style={styles.meta}>{t('mySkript.nowDetail')}</Text>
          <Button label={t('mySkript.open')} size="sm" style={styles.nowButton} onPress={() => router.push(eventHref(event.slug))}>
            <Feather name="arrow-right" size={size.iconSm} color={colors.onInk} />
          </Button>
        </Card>
      ))}

      {empty ? null : (
        <View style={styles.stats}>
          <Stat value={data.contacts.length} label={t('mySkript.statPeople')} onPress={() => router.push('/people')} />
          <Stat value={notes} label={t('mySkript.statNotes')} />
          <Stat value={data.events.length} label={t('mySkript.statEvents')} />
        </View>
      )}

      {empty ? null : (
        <View style={styles.block}>
          <Text style={styles.section}>{t('mySkript.due')}</Text>
          {due.length === 0 ? <Text style={styles.meta}>{t('mySkript.dueEmpty')}</Text> : null}
          {due.slice(0, 3).map((contact) => (
            <Card key={contact.id} variant="surface" style={styles.row} onPress={() => router.push({ pathname: '/contact/[id]', params: { id: contact.id } })}>
              <View style={styles.rowText}>
                <Text numberOfLines={1} style={styles.name}>{contact.fullName}</Text>
                <Text numberOfLines={1} style={styles.meta}>
                  {[contact.eventName, toDisplayDate(contact.followUpDate)].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Feather name="chevron-right" size={size.iconSm} color={colors.text3} />
            </Card>
          ))}
          {due.length > 3 ? (
            <Button label={t('mySkript.allDue', { count: due.length })} variant="ghost" size="sm" onPress={() => router.push({ pathname: '/people', params: { due: '1' } })} />
          ) : null}
        </View>
      )}
      <ConferenceList />
    </Screen>
  );
}

function Stat({ value, label, onPress }: { value: number; label: string; onPress?: () => void }) {
  const body = (
    <>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </>
  );
  if (!onPress) return <View style={styles.stat}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={({ pressed }) => [styles.stat, pressed && { transform: [{ scale: pressScale }] }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.gap },
  title: { fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
  now: { gap: space.tight * 2 },
  nowHead: { flexDirection: 'row', alignItems: 'center', gap: space.tight },
  liveDot: { width: size.liveDot, height: size.liveDot, borderRadius: radius.pill, backgroundColor: colors.live },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  nowName: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink },
  nowButton: { alignSelf: 'flex-start' },
  stats: { flexDirection: 'row', gap: space.tight * 2 },
  stat: { flex: 1, alignItems: 'center', gap: space.tight / 2, paddingVertical: space.gap, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: size.border, borderColor: colors.surfaceBorder },
  statValue: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink },
  statLabel: { fontFamily: fonts.medium, fontSize: fontSize.fs12, color: colors.text2 },
  block: { gap: space.tight * 2 },
  section: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  rowText: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
