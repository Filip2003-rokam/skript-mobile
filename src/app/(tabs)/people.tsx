import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { People, type PeopleView } from '../../../components/People';
import { ContactList } from '../../../components/contact/ContactList';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Screen } from '../../../components/ui/Screen';
import { ErrorState, LoadingState } from '../../../components/ui/State';
import { colors, fontSize, fonts, size, space } from '../../../constants/theme';
import { useLinkedSlug } from '../../../lib/useLinkedSlug';
import { t } from '../../../lib/i18n';

const views: PeopleView[] = ['suggestions', 'requests', 'connected', 'contacts'];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function selectedView(value: string | string[] | undefined): PeopleView {
  const raw = first(value);
  return views.includes(raw as PeopleView) ? (raw as PeopleView) : 'suggestions';
}

// Poruka posle čuvanja ili brisanja kontakta. Getteri, da tekst prati izabrani jezik.
const notices: Record<string, string> = {
  get saved() { return t('common.saved'); },
  get deleted() { return t('common.deleted'); },
};

export default function PeopleScreen() {
  const params = useLocalSearchParams<{ view?: string; slug?: string; due?: string; notice?: string }>();
  const view = selectedView(params.view);
  const { slug, ready, error, reload } = useLinkedSlug('/people', params.slug, view);
  const due = first(params.due) === '1';
  const notice = notices[first(params.notice) ?? ''] ?? null;
  const [version, setVersion] = useState(0);
  useFocusEffect(useCallback(() => setVersion((value) => value + 1), []));

  if (!ready && !slug) {
    return (
      <Screen tabBar>
        <LoadingState />
      </Screen>
    );
  }

  if (error && !slug) {
    return (
      <Screen tabBar>
        <ErrorState text={error} onRetry={reload} />
      </Screen>
    );
  }

  // Bez eventa nema predloga ni zahteva, ali kontakti sa ranijih eventa ostaju dostupni.
  if (!slug) {
    return (
      <Screen tabBar scroll>
        <View style={styles.top}>
          <EmptyState
            icon={<Feather name="users" size={size.iconMd} color={colors.ink} />}
            text={t('empty.noEventPeople')}
            action={t('common.scan')}
            onAction={() => router.push('/scan')}
          />
        </View>
        <Text style={styles.section}>{t('people.contacts')}</Text>
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <ContactList version={version} initialDue={due} />
      </Screen>
    );
  }

  return (
    <People
      slug={slug}
      view={view}
      due={due}
      notice={notice}
      onView={(next) => router.setParams({ view: next, due: '', notice: '' })}
    />
  );
}

const styles = StyleSheet.create({
  top: { paddingVertical: space.edge },
  section: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  notice: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
});
