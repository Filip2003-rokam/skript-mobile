import { Tabs } from 'expo-router';
import { TabBar, tabBarBottomPad, type TabItem } from '../../../components/ui/TabBar';
import { colors } from '../../../constants/theme';
import { t } from '../../../lib/i18n';

// Moj Skript: konferencije, ljudi i podsetnici. Mikrofon više nije u traci.
export default function TabLayout() {
  const items: TabItem[] = [
    { key: 'index', label: t('tabs.conferences'), icon: 'calendar' },
    { key: 'people', label: t('tabs.people'), icon: 'users' },
    { key: 'reminders', label: t('tabs.reminders'), icon: 'bell' },
  ];

  return (
    <Tabs
      tabBar={(props) => (
        <TabBar
          items={items}
          activeKey={props.state.routes[props.state.index]?.name ?? 'index'}
          bottom={tabBarBottomPad(props.insets.bottom)}
          onPress={(key) => {
            const route = props.state.routes.find((item) => item.name === key);
            if (route) props.navigateToTab(route.key);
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
      <Tabs.Screen name="index" options={{ title: t('tabs.conferences') }} />
      <Tabs.Screen name="people" options={{ title: t('tabs.people') }} />
      <Tabs.Screen name="reminders" options={{ title: t('tabs.reminders') }} />
    </Tabs>
  );
}
