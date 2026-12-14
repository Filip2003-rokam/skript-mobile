import { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SaveEmail } from '../../../components/auth/SaveEmail';
import { ContactList } from '../../../components/contact/ContactList';
import { Button } from '../../../components/ui/Button';
import { Screen } from '../../../components/ui/Screen';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../../constants/theme';
import { useCurrentEvent } from '../../../lib/currentEvent';
import { eventPeopleHref, type EventPeopleView } from '../../../lib/eventRoutes';
import { t } from '../../../lib/i18n';

const eventViews: EventPeopleView[] = ['suggestions', 'requests', 'connected'];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// Poruka posle čuvanja ili brisanja kontakta. Getteri, da tekst prati izabrani jezik.
const notices: Record<string, string> = {
  get saved() { return t('common.saved'); },
  get deleted() { return t('common.deleted'); },
};

// Ljudi: svi kontakti sa svih eventa. Glasovna beleška za osobu je ovde, ne u traci.
export default function PeopleScreen() {
  const params = useLocalSearchParams<{ view?: string; slug?: string; due?: string; notice?: string }>();
  const { slug: current } = useCurrentEvent();
  const [version, setVersion] = useState(0);
  const [pulling, setPulling] = useState(false);
  useFocusEffect(useCallback(() => setVersion((value) => value + 1), []));

  // Stara adresa iz push obaveštenja (/people?view=requests&slug=...) vodi na ljude tog eventa.
  const view = first(params.view) as EventPeopleView | undefined;
  const linkedSlug = first(params.slug) || current;
  if (view && eventViews.includes(view) && linkedSlug) return <Redirect href={eventPeopleHref(linkedSlug, view)} />;

  const due = first(params.due) === '1';
  const notice = notices[first(params.notice) ?? ''] ?? null;

  return (
    <Screen
      tabBar
      scroll
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        setVersion((value) => value + 1);
      }}
    >
      <Text accessibilityRole="header" style={styles.title}>{t('tabs.people')}</Text>
      <Button label={t('voice.record')} variant="secondary" onPress={() => router.push({ pathname: '/contact/new', params: { voice: '1' } })}>
        <Feather name="mic" size={size.iconSm} color={colors.ink} />
      </Button>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {first(params.notice) === 'saved' ? <SaveEmail /> : null}
      <ContactList key={due ? 'due' : 'all'} version={version} initialDue={due} onSettled={() => setPulling(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { paddingTop: space.gap, fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
  notice: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
});
