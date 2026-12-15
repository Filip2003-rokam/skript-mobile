import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SaveEmail } from '../../../components/auth/SaveEmail';
import { ContactList } from '../../../components/contact/ContactList';
import { shareContactIds } from '../../../components/contact/ShareContacts';
import { Button } from '../../../components/ui/Button';
import { Screen } from '../../../components/ui/Screen';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { colors, fontSize, fonts, size, space } from '../../../constants/theme';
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
    >
      <ScreenHeader
        variant="tab"
        mark
        title={t('tabs.people')}
        actions={[{ icon: 'settings', label: t('mySkript.settings'), onPress: () => router.push('/settings') }]}
        titleActions={(
          <View style={styles.titleActions}>
            <Button
              variant="accent"
              size="sm"
              accessibilityLabel={t('voice.record')}
              onPress={() => router.push({ pathname: '/contact/new', params: { voice: '1' } })}
              style={styles.mic}
            >
              <Feather name="mic" size={size.iconMd} color={colors.onSignal} />
            </Button>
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleActions: { flexDirection: 'row', alignItems: 'center', gap: space.tight },
  mic: { width: size.buttonHsm, paddingHorizontal: space.none },
  notice: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
});
