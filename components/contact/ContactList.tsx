import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';
import { InlineError, LoadingState } from '../ui/State';
import { colors, fontSize, fonts, radius, shadow, size, space, trackingWide } from '../../constants/theme';
import { followUpIsDue } from '../../lib/contactDates';
import { authErrorMessage } from '../../lib/services/authService';
import { listContacts, type ContactListItem } from '../../lib/services/contactService';
import { readCache, withOfflineCache } from '../../lib/offlineCache';
import { OfflineNote } from '../ui/OfflineNote';
import { PersonCard } from './PersonCard';
import { ShareContacts } from './ShareContacts';
import { appLocale, t } from '../../lib/i18n';

type Filter = 'all' | 'due' | string;

async function loadContacts(search: string): Promise<{ list: ContactListItem[]; savedAt: string | null }> {
  const query = search.trim();
  if (!query) {
    const result = await withOfflineCache('contacts', () => listContacts(''));
    return { list: result.value, savedAt: result.offline ? result.savedAt : null };
  }
  try {
    return { list: await listContacts(search), savedAt: null };
  } catch (cause) {
    const stored = await readCache<ContactListItem[]>('contacts');
    if (!stored) throw cause;
    const needle = query.toLocaleLowerCase();
    const list = stored.value.filter((row) =>
      [row.fullName, row.company, row.eventName].some((value) => value?.toLocaleLowerCase().includes(needle)),
    );
    return { list, savedAt: stored.savedAt };
  }
}

function eventFilters(rows: ContactListItem[]): { id: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const row of rows) {
    if (!row.eventId || !row.eventName || seen.has(row.eventId)) continue;
    seen.set(row.eventId, row.eventName);
  }
  return [...seen.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, appLocale()));
}

function groupByEvent(rows: ContactListItem[]): { name: string; rows: ContactListItem[] }[] {
  const groups = new Map<string, ContactListItem[]>();
  for (const row of rows) {
    const key = row.eventName ?? t('contacts.noEvent');
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.keys()]
    .sort((a, b) => (a === t('contacts.noEvent') ? 1 : b === t('contacts.noEvent') ? -1 : a.localeCompare(b, appLocale())))
    .map((name) => ({ name, rows: groups.get(name) ?? [] }));
}

// Svi kontakti, sa svih eventa. Pretraga, filter i kartice. Plus na tabu Ljudi je u naslovu.
// onSettled javlja kad se učitavanje završi (uspeh ili greška), za krug povuci-nadole.
export function ContactList({
  version,
  initialDue = false,
  eventId,
  onSettled,
  toolbar = 'full',
  onShareIds,
}: {
  version: number;
  initialDue?: boolean;
  eventId?: string;
  onSettled?: () => void;
  toolbar?: 'full' | 'search';
  onShareIds?: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>(initialDue ? 'due' : 'all');
  const [rows, setRows] = useState<ContactListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  useEffect(() => {
    if (version === 0) return;
    let active = true;
    const timer = setTimeout(() => {
      loadContacts(search)
        .then(({ list, savedAt }) => {
          if (!active) return;
          setRows(list);
          setOffline(savedAt);
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        })
        .finally(() => {
          if (!active) return;
          setLoaded(true);
          onSettled?.();
        });
    }, search.trim() ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  // onSettled nije zavisnost: novo učitavanje pokreću samo pretraga, version i ponovni pokušaj.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, version, attempt]);

  const mine = eventId ? rows.filter((row) => row.eventId === eventId) : rows;
  const dueCount = mine.filter((row) => followUpIsDue(row.followUpDate, row.followUpDone)).length;
  const events = useMemo(() => eventFilters(mine), [mine]);
  const shown = mine.filter((row) => {
    if (filter === 'all') return true;
    if (filter === 'due') return followUpIsDue(row.followUpDate, row.followUpDone);
    return row.eventId === filter;
  });
  const grouped = filter === 'all' && !eventId;
  const sections = grouped ? groupByEvent(shown) : [{ name: '', rows: shown }];
  const ids = shown.map((row) => row.id);
  const shareKey = ids.join(',');

  useEffect(() => {
    onShareIds?.(shareKey ? shareKey.split(',') : []);
  }, [shareKey, onShareIds]);

  const openContact = (id: string) => router.push({ pathname: '/contact/[id]', params: { id } });

  return (
    <View style={styles.list}>
      <View style={styles.tools}>
        <View style={styles.search}>
          <Feather name="search" size={size.iconSm} color={colors.text2} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('contacts.search')}
            placeholderTextColor={colors.text3}
            accessibilityLabel={t('contacts.search')}
            style={styles.input}
          />
        </View>
        {toolbar === 'full' ? (
          <>
            <ShareContacts ids={ids} onError={setShareError} />
            <Button variant="icon" accessibilityLabel={t('contact.newTitle')} onPress={() => router.push('/contact/new')}>
              <Feather name="plus" size={size.iconMd} color={colors.ink} />
            </Button>
          </>
        ) : null}
      </View>
      {shareError ? <InlineError text={shareError} /> : null}
      {offline ? <OfflineNote savedAt={offline} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {!eventId ? (
          <Chip small label={t('contacts.filterAll')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        ) : null}
        <Chip
          small
          label={t('contacts.followUpChip', { count: dueCount })}
          selected={filter === 'due'}
          onPress={() => setFilter((value) => (value === 'due' ? 'all' : 'due'))}
        />
        {!eventId
          ? events.map((event) => (
              <Chip
                key={event.id}
                small
                label={event.name}
                selected={filter === event.id}
                onPress={() => setFilter((value) => (value === event.id ? 'all' : event.id))}
              />
            ))
          : null}
      </ScrollView>
      {version === 0 || (!loaded && rows.length === 0 && !error) ? <LoadingState fill={false} /> : null}
      {error && rows.length === 0 ? (
        <EmptyState
          icon={<Feather name="alert-circle" size={size.iconMd} color={colors.ink} />}
          text={error}
          action={t('common.retry')}
          onAction={() => setAttempt((value) => value + 1)}
        />
      ) : null}
      {error && rows.length > 0 ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {loaded && shown.length === 0 && !error ? (
        <EmptyState
          icon={<Feather name="book" size={size.iconMd} color={colors.ink} />}
          text={mine.length ? t('contacts.noResults') : t('contacts.none')}
        />
      ) : null}
      {sections.map((section) => (
        <View key={section.name || 'flat'} style={styles.group}>
          {section.name ? <Text style={styles.groupTitle}>{section.name}</Text> : null}
          {section.rows.map((contact) => (
            <PersonCard key={contact.id} contact={contact} onPress={() => openContact(contact.id)} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.gap },
  tools: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight * 2,
    height: size.segmented,
    paddingHorizontal: space.card,
    borderRadius: radius.pill,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  input: { flex: 1, padding: space.none, fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.ink },
  filters: { gap: space.tight, paddingRight: space.edge },
  group: { gap: space.tight },
  groupTitle: { marginTop: space.tight, fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
});
