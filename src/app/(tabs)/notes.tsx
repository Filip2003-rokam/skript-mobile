import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Screen } from '../../../components/ui/Screen';
import { ErrorState, InlineError, LoadingState } from '../../../components/ui/State';
import { colors, fontSize, fonts, size, space, trackingTight, trackingWide } from '../../../constants/theme';
import { notesByEvent } from '../../../lib/notesByEvent';
import { authErrorMessage } from '../../../lib/services/authService';
import { listContacts, type ContactListItem } from '../../../lib/services/contactService';
import { t } from '../../../lib/i18n';

// Beleške: šta si zapisao o ljudima, po eventu. Dodir otvara kontakt, gde se beleška menja.
export default function NotesScreen() {
  const [rows, setRows] = useState<ContactListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pulling, setPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listContacts()
        .then((list) => {
          if (!active) return;
          setRows(list);
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        })
        .finally(() => {
          if (active) setPulling(false);
        });
      return () => {
        active = false;
      };
    }, [attempt]),
  );

  const retry = () => setAttempt((value) => value + 1);

  if (!rows && error) {
    return (
      <Screen tabBar>
        <ErrorState text={error} onRetry={retry} />
      </Screen>
    );
  }

  if (!rows) {
    return (
      <Screen tabBar>
        <LoadingState />
      </Screen>
    );
  }

  const groups = notesByEvent(rows);

  return (
    <Screen
      tabBar
      scroll
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        retry();
      }}
    >
      <Text accessibilityRole="header" style={styles.title}>{t('tabs.notes')}</Text>
      <Text style={styles.lead}>{t('notes.lead')}</Text>
      {error ? <InlineError text={error} onRetry={retry} /> : null}
      {groups.length === 0 ? (
        <EmptyState
          icon={<Feather name="mic" size={size.iconMd} color={colors.ink} />}
          text={t('notes.empty')}
          action={t('voice.record')}
          onAction={() => router.push({ pathname: '/contact/new', params: { voice: '1' } })}
        />
      ) : null}
      {groups.map((group) => (
        <View key={group.key} style={styles.group}>
          <Text style={styles.event}>{group.eventName ?? t('notes.noEvent')}</Text>
          {group.items.map((contact) => (
            <Card key={contact.id} variant="surface" style={styles.card} onPress={() => router.push({ pathname: '/contact/[id]', params: { id: contact.id } })}>
              <Text numberOfLines={1} style={styles.name}>{contact.fullName}</Text>
              {contact.company ? <Text numberOfLines={1} style={styles.company}>{contact.company}</Text> : null}
              <Text numberOfLines={4} style={styles.note}>{contact.note?.trim()}</Text>
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { paddingTop: space.gap, fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
  lead: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  group: { gap: space.tight * 2 },
  event: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  card: { gap: space.tight },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  company: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  note: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
});
