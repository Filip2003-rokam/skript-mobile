import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, fontSize, fonts, size } from '../constants/theme';
import { Button } from './ui/Button';
import { EventExit } from './event/EventExit';
import { EmptyState } from './ui/EmptyState';
import { EventCover, useCoverCollapse } from './ui/EventCover';
import { Screen } from './ui/Screen';
import { ScreenHeader } from './ui/ScreenHeader';
import { Segmented } from './ui/Segmented';
import { InlineError, LoadingState } from './ui/State';
import { Requests } from './people/Requests';
import { Roster } from './people/Roster';
import { Suggestions } from './people/Suggestions';
import { usePeople } from './people/usePeople';
import { t } from '../lib/i18n';
import { markNetworkAsked, networkWasAsked } from '../lib/networkAsked';
import { eventPlaceLine } from '../lib/services/eventService';
import { getMyEventProfile } from '../lib/services/attendeeService';
import { guestMatchingOn, isFeatureEnabled } from '../lib/web/eventFeatures';
import { MeetingBlock } from './meetings/MeetingBlock';
import { ProposeMeetingSheet } from './meetings/ProposeMeetingSheet';
import { useMeetings } from './meetings/useMeetings';

// Ljudi na jednom eventu. Sačuvani su ispod predloga; kontakti sa svih eventa su u tabu Ljudi.
export type PeopleView = 'suggestions' | 'requests' | 'connected';

type PeopleProps = {
  slug: string;
  view: PeopleView;
  rematch?: boolean;
  onView: (view: PeopleView) => void;
};

export function People({ slug, view, rematch = false, onView }: PeopleProps) {
  const data = usePeople(slug, rematch);
  const contactsOn = data.event ? isFeatureEnabled(data.event.features, 'contacts', data.event.access_mode) : false;
  const meetings = useMeetings(data.event ?? null, contactsOn);
  const cover = useCoverCollapse();
  const [meetWith, setMeetWith] = useState<{ userId: string; name: string | null } | null>(null);
  const asked = useRef(false);

  useEffect(() => {
    const event = data.event;
    if (!event || !data.ready || asked.current) return;
    if (!guestMatchingOn(event.features, event.access_mode)) return;
    asked.current = true;
    void (async () => {
      if (await networkWasAsked(event.id)) return;
      const profile = await getMyEventProfile(event.id).catch(() => null);
      const filled = Boolean(profile && (profile.role || profile.why.length || profile.offers.length || profile.needs.length));
      await markNetworkAsked(event.id);
      if (!filled) router.push({ pathname: '/event/[slug]/profile', params: { slug } });
    })();
  }, [data.event, data.ready, slug]);

  if (!data.event && !data.ready) {
    return (
      <Screen tabBar>
        <EventExit />
        <LoadingState />
      </Screen>
    );
  }

  if (!data.event) {
    return (
      <Screen tabBar>
        <EventExit />
        <View style={styles.center}>
          <EmptyState
            icon={<Feather name={data.error ? 'alert-circle' : 'users'} size={size.iconMd} color={colors.ink} />}
            text={data.error ?? t('errors.eventMissingRescan')}
            action={data.error ? t('common.retry') : t('common.scan')}
            onAction={() => (data.error ? data.retry() : router.push('/scan'))}
          />
        </View>
      </Screen>
    );
  }

  const matchingOn = guestMatchingOn(data.event.features, data.event.access_mode);
  const directoryOn = isFeatureEnabled(data.event.features, 'directory', data.event.access_mode);
  if (!matchingOn && !directoryOn) {
    return (
      <Screen tabBar>
        <EventExit />
        <View style={styles.center}>
          <EmptyState icon={<Feather name="users" size={size.iconMd} color={colors.ink} />} text={t('people.closed')} />
        </View>
      </Screen>
    );
  }

  const savedIds = new Set(data.saved.map((person) => person.userId));
  const pending = data.incoming.filter((person) => person.status === 'pending').length;
  const tabs = [
    ...(matchingOn ? [{ id: 'suggestions', label: t('people.suggestions') }] : []),
    { id: 'requests', label: t('people.requests'), count: pending > 0 ? pending : undefined },
    { id: 'connected', label: t('people.connected') },
  ];
  const shown = !matchingOn && view === 'suggestions' ? 'requests' : view;

  const eventDays = data.event.days;
  // Isti red ispod svake osobe: žuto dok sastanak čeka, zeleno kad je zakazan.
  const meetingLine = (userId: string) => {
    if (!contactsOn) return null;
    const meeting = meetings.byPerson.get(userId);
    return meeting ? <MeetingBlock meeting={meeting} eventDays={eventDays} onChanged={() => void meetings.reload()} event={data.event ?? null} /> : null;
  };
  const meetButton = (person: { userId: string; name: string | null }) =>
    !contactsOn || meetings.byPerson.has(person.userId) ? null : (
      <Button size="sm" variant="secondary" label={t('meetings.suggest')} onPress={() => setMeetWith(person)}>
        <Feather name="calendar" size={size.iconSm} color={colors.ink} />
      </Button>
    );

  return (
    <Screen
      tabBar
      scroll
      refreshing={data.pulling}
      onRefresh={data.pull}
      onScroll={cover.onScroll}
    >
      {data.error ? <InlineError text={data.error} onRetry={data.retry} /> : null}
      <EventCover
        variant="bar"
        collapsed={cover.collapsed}
        name={data.event.name}
        place={eventPlaceLine(data.event)}
        coverUri={data.event.cover_url}
        logoUri={data.event.logo_url}
        left={<EventExit />}
      />
      <ScreenHeader variant="tab" plain title={t('tabs.people')} />
      <Segmented
        value={shown}
        options={tabs}
        onChange={(id) => {
          if (id === 'suggestions' || id === 'requests' || id === 'connected') onView(id);
        }}
      />
      {shown === 'suggestions' ? (
        <Suggestions
          suggestions={data.suggestions}
          skipped={data.skipped}
          savedIds={savedIds}
          refreshing={data.refreshing}
          refreshError={data.refreshError}
          onRefresh={() => void data.refresh()}
          onInterest={(userId) => data.interest(userId)}
          onSkip={(userId) => data.skip(userId)}
          onRestore={(interestId) => data.withdraw(interestId)}
          onToggleSave={data.toggleSave}
          meetingLine={meetingLine}
          onMeet={setMeetWith}
        />
      ) : null}
      {shown === 'suggestions' && data.saved.length > 0 ? <Text style={styles.section}>{t('people.saved')}</Text> : null}
      {shown === 'suggestions' && data.saved.length > 0 ? (
        <Roster
          people={data.saved}
          empty={t('people.noSaved')}
          onFind={() => onView('suggestions')}
          trailing={(person) => (
            <Button size="sm" variant="secondary" label={t('common.saved')} onPress={() => void data.toggleSave(person.userId)}>
              <Feather name="bookmark" size={size.iconSm} color={colors.ink} />
            </Button>
          )}
          footer={(person) => meetingLine(person.userId) ?? meetButton(person)}
        />
      ) : null}
      {shown === 'requests' ? (
        <Requests
          incoming={data.incoming}
          outgoing={data.outgoing}
          open={data.openInterests}
          onAccept={(id) => data.answer(id, 'accepted')}
          onDecline={(id) => data.answer(id, 'declined')}
          onWithdraw={(id) => data.withdraw(id)}
          onFind={() => onView('suggestions')}
        />
      ) : null}
      {shown === 'connected' ? (
        <Roster
          people={data.connected}
          empty={t('people.noConnections')}
          onFind={() => onView('suggestions')}
          trailing={() => <Text style={styles.linked}>{t('people.connected')}</Text>}
          footer={(person) => meetingLine(person.userId) ?? meetButton(person)}
        />
      ) : null}
      <ProposeMeetingSheet
        open={contactsOn && meetWith != null}
        eventId={data.event.id}
        eventDays={eventDays}
        person={meetWith}
        onClose={() => setMeetWith(null)}
        onSent={() => {
          setMeetWith(null);
          void meetings.reload();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs15,
    color: colors.ink,
  },
  linked: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs13,
    color: colors.ink,
  },
});
