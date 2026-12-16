import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SaveEmail } from '../../../components/auth/SaveEmail';
import { ContactList } from '../../../components/contact/ContactList';
import { shareContactIds } from '../../../components/contact/ShareContacts';
import { Button } from '../../../components/ui/Button';
import { Screen } from '../../../components/ui/Screen';
import { useTabBarInset } from '../../../components/ui/TabBar';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space } from '../../../constants/theme';
import { useCurrentEvent } from '../../../lib/currentEvent';
import { eventPeopleHref, type EventPeopleView } from '../../../lib/eventRoutes';
import { t } from '../../../lib/i18n';

const eventViews: EventPeopleView[] = ['suggestions', 'requests', 'connected'];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const notices: Record<string, string> = {
  get saved() { return t('common.saved'); },
  get deleted() { return t('common.deleted'); },
};

export default function PeopleScreen() {
  const params = useLocalSearchParams<{ view?: string; slug?: string; due?: string; notice?: string }>();
  const { slug: current } = useCurrentEvent();
  const [version, setVersion] = useState(0);
  const [pulling, setPulling] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const idsRef = useRef<string[]>([]);
  useFocusEffect(useCallback(() => setVersion((value) => value + 1), []));
  const onShareIds = useCallback((ids: string[]) => {
    idsRef.current = ids;
  }, []);

  const view = first(params.view) as EventPeopleView | undefined;
  const linkedSlug = first(params.slug) || current;
  if (view && eventViews.includes(view) && linkedSlug) return <Redirect href={eventPeopleHref(linkedSlug, view)} />;

  const due = first(params.due) === '1';
  const notice = notices[first(params.notice) ?? ''] ?? null;

  async function share() {
    if (idsRef.current.length === 0) return;
    setShareError(null);
    try {
      await shareContactIds(idsRef.current);
    } catch {
      setShareError(t('contacts.shareFailed'));
    }
  }

  return (
    <Screen
      tabBar
      scroll
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        setVersion((value) => value + 1);
      }}
      overlay={<VoiceFab />}
    >
      <ScreenHeader
        variant="tab"
        mark
        title={t('tabs.people')}
        subtitle={t('mySkript.peopleSubtitle')}
        actions={[{ icon: 'settings', label: t('mySkript.settings'), onPress: () => router.push('/settings') }]}
        titleActions={(
          <View style={styles.titleActions}>
            <Button
              variant="icon"
              accessibilityLabel={t('contact.newTitle')}
              accessibilityHint={t('contacts.shareHint')}
              onPress={() => router.push('/contact/new')}
              onLongPress={() => void share()}
            >
              <Feather name="plus" size={size.iconMd} color={colors.ink} />
            </Button>
          </View>
        )}
      />
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {shareError ? <Text style={styles.notice}>{shareError}</Text> : null}
      {first(params.notice) === 'saved' ? <SaveEmail /> : null}
      <ContactList
        key={due ? 'due' : 'all'}
        version={version}
        initialDue={due}
        toolbar="search"
        onShareIds={onShareIds}
        onSettled={() => setPulling(false)}
      />
      {/* Mesto za plutajuće dugme, da ne prekrije poslednji kontakt. */}
      <View style={{ height: 64 + space.gap }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleActions: { flexDirection: 'row', alignItems: 'center', gap: space.tight },
  notice: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
});

// Plutajuće žuto dugme za glasovnu belešku iznad trake, kao na webu /moj (Ljudi).
function VoiceFab() {
  const bottom = useTabBarInset();
  return (
    <View pointerEvents="box-none" style={[fabStyles.wrap, { bottom: bottom + space.gap }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('voice.record')}
        onPress={() => router.push({ pathname: '/contact/new', params: { voice: '1' } })}
        style={({ pressed }) => [fabStyles.fab, pressed && { transform: [{ scale: pressScale }] }]}
      >
        <Feather name="mic" size={size.iconLg + 2} color={colors.onSignal} />
      </Pressable>
    </View>
  );
}

const fabStyles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  fab: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.skriptYellow,
    ...shadow.lift,
  },
});
