import { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ContactList } from '../../../../components/contact/ContactList';
import { EventExit } from '../../../../components/event/EventExit';
import { EventCover, useCoverCollapse } from '../../../../components/ui/EventCover';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, fontSize, fonts, size, trackingTight } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { getEventBySlug, eventPlaceLine, type EventRow } from '../../../../lib/services/eventService';
import { isFeatureEnabled } from '../../../../lib/web/eventFeatures';
import { t } from '../../../../lib/i18n';

const recordPerson = () => router.push({ pathname: '/contact/new', params: { voice: '1' } });

// Kontakti samo ovog eventa. Glasovna beleška ide na isti ekran kao u Moj Skriptu.
export default function EventContactsScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [pulling, setPulling] = useState(false);
  const cover = useCoverCollapse();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setVersion((value) => value + 1);
      getEventBySlug(slug)
        .then((row) => {
          if (!active) return;
          setEvent(row);
          setError(row ? null : t('errors.eventMissingRescan'));
          if (!row || !isFeatureEnabled(row.features, 'contacts', row.access_mode)) setPulling(false);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        });
      return () => {
        active = false;
      };
    }, [slug]),
  );

  return (
    <Screen
      tabBar
      scroll
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        setVersion((value) => value + 1);
      }}
      onScroll={cover.onScroll}
    >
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
      <Text accessibilityRole="header" style={styles.title}>{t('eventNav.contacts')}</Text>
      {event && isFeatureEnabled(event.features, 'voice_notes', event.access_mode) ? (
        <Button label={t('voice.record')} variant="secondary" onPress={recordPerson}>
          <Feather name="mic" size={size.iconSm} color={colors.ink} />
        </Button>
      ) : null}
      {error ? <InlineError text={error} onRetry={() => setVersion((value) => value + 1)} /> : null}
      {event && isFeatureEnabled(event.features, 'contacts', event.access_mode) ? (
        <ContactList version={version} eventId={event.id} onSettled={() => setPulling(false)} />
      ) : event ? (
        <EmptyState icon={<Feather name="book" size={size.iconMd} color={colors.ink} />} text={t('people.closed')} />
      ) : <LoadingState fill={false} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
});
