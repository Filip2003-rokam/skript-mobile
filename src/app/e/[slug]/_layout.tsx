import { useEffect, useState } from 'react';
import { Tabs, useLocalSearchParams } from 'expo-router';
import { EventSplash, splashHold } from '../../../../components/event/EventSplash';
import { EventThemeProvider, themeFromPrimary } from '../../../../components/event/EventTheme';
import { TabBar, tabBarBottomPad, type TabItem } from '../../../../components/ui/TabBar';
import { colors } from '../../../../constants/theme';
import { useCurrentEvent } from '../../../../lib/currentEvent';
import { t } from '../../../../lib/i18n';
import { getEventBySlug, type EventRow } from '../../../../lib/services/eventService';
import { eventNavInput, guestNavTabs, guestPathForRoute, guestTabActive, type GuestNavKey } from '../../../../lib/web/brandedNav';
import { recapIsHome } from '../../../../lib/web/recap';
import { isFeatureEnabled } from '../../../../lib/web/eventFeatures';

const icons: Record<GuestNavKey, TabItem['icon']> = {
  home: 'home',
  recap: 'file-text',
  agenda: 'calendar',
  finished: 'edit-3',
  people: 'users',
  contacts: 'user',
};

const routeName: Record<GuestNavKey, string> = {
  home: 'index',
  recap: 'index',
  agenda: 'agenda',
  finished: 'finished',
  people: 'people',
  contacts: 'contacts',
};

// Kao summariesTabLabelKey na webu: „Beleške“ kad su lične beleške uključene, inače „Oceni“.
function label(key: GuestNavKey, summariesOn: boolean): string {
  if (key === 'home') return t('eventNav.home');
  if (key === 'recap') return t('eventNav.recap');
  if (key === 'agenda') return t('tabs.agenda');
  if (key === 'finished') return summariesOn ? t('eventNav.notesTab') : t('eventNav.rateTab');
  if (key === 'people') return t('tabs.people');
  return t('eventNav.contacts');
}

// Ulazak u /e/[slug] postavlja trenutni event. Traka prati guestNavTabs.
export default function EventModeLayout() {
  const { slug = '' } = useLocalSearchParams<{ slug: string }>();
  const { slug: current, setSlug } = useCurrentEvent();

  const [loaded, setLoaded] = useState<{ slug: string; row: EventRow | null } | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const event = loaded?.slug === slug ? loaded.row : null;

  useEffect(() => {
    if (slug && slug !== current) setSlug(slug).catch(() => undefined);
  }, [slug, current, setSlug]);

  useEffect(() => {
    let active = true;
    if (!slug) return;
    getEventBySlug(slug)
      .then((row) => {
        if (!active) return;
        setLoaded({ slug, row });
        if (!row) setShown(slug);
      })
      .catch(() => {
        if (!active) return;
        setLoaded({ slug, row: null });
        setShown(slug);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!event) return;
    const timer = setTimeout(() => setShown(slug), splashHold);
    return () => clearTimeout(timer);
  }, [event, slug]);

  const theme = themeFromPrimary(event?.primary_color || event?.color);
  const hold = shown !== slug;
  const keys = guestNavTabs(
    event
      ? { ...eventNavInput(event), recapHome: recapIsHome(event) }
      : { openAccess: false, hasAgenda: false, features: {}, summariesOn: false, ratingsOn: false },
  );
  const routes = new Set(keys.map((key) => routeName[key]));
  const summariesOn = event ? isFeatureEnabled(event.features, 'summaries', event.access_mode) : false;

  if (hold) {
    return (
      <EventThemeProvider theme={theme}>
        <EventSplash name={event?.name} logoUri={event?.logo_url} />
      </EventThemeProvider>
    );
  }

  return (
    <EventThemeProvider theme={theme}>
    <Tabs
      tabBar={(props) => {
        const name = props.state.routes[props.state.index]?.name ?? 'index';
        const path = guestPathForRoute(slug, name);
        const items: TabItem[] = keys.map((key) => ({ key: routeName[key], label: label(key, summariesOn), icon: icons[key] }));
        const active = items.find((item, index) => guestTabActive(path, slug, keys[index]))?.key ?? name;
        return (
          <TabBar
            items={items}
            activeKey={active}
            bottom={tabBarBottomPad(props.insets.bottom)}
            dot={theme.accent}
            onPress={(key) => {
              const route = props.state.routes.find((item) => item.name === key);
              if (route) props.navigateToTab(route.key);
            }}
          />
        );
      }}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.appBg, borderTopWidth: 0, elevation: 0, shadowOpacity: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ href: routes.has('index') ? undefined : null, title: t('eventNav.home') }} />
      <Tabs.Screen name="agenda" options={{ href: routes.has('agenda') ? undefined : null, title: t('tabs.agenda') }} />
      <Tabs.Screen name="finished" options={{ href: routes.has('finished') ? undefined : null, title: summariesOn ? t('eventNav.notesTab') : t('eventNav.rateTab') }} />
      <Tabs.Screen name="people" options={{ href: routes.has('people') ? undefined : null, title: t('tabs.people') }} />
      <Tabs.Screen name="contacts" options={{ href: routes.has('contacts') ? undefined : null, title: t('eventNav.contacts') }} />
      <Tabs.Screen name="questions" options={{ href: null, title: t('questions.all') }} />
    </Tabs>
    </EventThemeProvider>
  );
}
