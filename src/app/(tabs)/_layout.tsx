import { useState } from 'react';
import { router, Tabs } from 'expo-router';
import { MicChooser } from '../../../components/voice/MicChooser';
import { useLiveSessions } from '../../../components/voice/useLiveSessions';
import { TabBar } from '../../../components/ui/TabBar';
import { colors, space } from '../../../constants/theme';
import type { SessionRow } from '../../../lib/services/sessionService';
import { t } from '../../../lib/i18n';

const recordPerson = () => router.push({ pathname: '/contact/new', params: { voice: '1' } });
const recordSession = (session: SessionRow) => router.push({ pathname: '/session/[id]/note', params: { id: session.id } });

export default function TabLayout() {
  const liveNow = useLiveSessions();
  // Predavanja koja traju u trenutku pritiska. Prazno: mikrofon odmah snima osobu, bez pitanja.
  const [choices, setChoices] = useState<SessionRow[]>([]);

  return (
    <>
      <Tabs
        tabBar={(props) => (
          <TabBar
            items={[
              { key: 'index', label: t('tabs.home'), icon: 'home' },
              { key: 'people', label: t('tabs.people'), icon: 'users' },
              { key: 'notes', label: t('tabs.notes'), icon: 'file-text' },
              { key: 'events', label: t('tabs.events'), icon: 'calendar' },
            ]}
            activeKey={props.state.routes[props.state.index]?.name ?? 'index'}
            bottom={Math.max(props.insets.bottom, space.gap)}
            onPress={(key) => {
              const route = props.state.routes.find((item) => item.name === key);
              if (route) props.navigateToTab(route.key);
            }}
            onMic={() => {
              const live = liveNow();
              if (live.length === 0) recordPerson();
              else setChoices(live);
            }}
          />
        )}
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.appBg,
            borderTopWidth: 0,
            elevation: 0,
            shadowOpacity: 0,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
        <Tabs.Screen name="people" options={{ title: t('tabs.people') }} />
        <Tabs.Screen name="notes" options={{ title: t('tabs.notes') }} />
        <Tabs.Screen name="events" options={{ title: t('tabs.events') }} />
      </Tabs>
      <MicChooser
        open={choices.length > 0}
        sessions={choices}
        onClose={() => setChoices([])}
        onPerson={() => {
          setChoices([]);
          recordPerson();
        }}
        onSession={(session) => {
          setChoices([]);
          recordSession(session);
        }}
      />
    </>
  );
}
