import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Screen } from '../../../components/ui/Screen';
import { ErrorState, LoadingState } from '../../../components/ui/State';
import { colors, fontSize, fonts, size, space } from '../../../constants/theme';
import { Feather } from '@expo/vector-icons';
import { eventDateLabel, getEventBySlug } from '../../../lib/services/eventService';
import { listEventTalkNotes, type TalkCard } from '../../../lib/services/talkNoteService';
import { sessionInSpan } from '../../../lib/web/sessionSpan';
import { authErrorMessage } from '../../../lib/services/authService';
import { t } from '../../../lib/i18n';

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

function group(cards: TalkCard[]): TalkCard[][] {
  const ordered = [...cards].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  const groups = new Map<string, TalkCard[]>();
  for (const card of ordered) {
    const list = groups.get(card.sessionId) ?? [];
    list.push(card);
    groups.set(card.sessionId, list);
  }
  return [...groups.values()];
}

function roleLabel(role: string): string {
  if (role === 'founder' || role === 'investor' || role === 'student' || role === 'company' || role === 'other') return t(`summary.roles.${role}`);
  return '';
}

function goalLabel(goal: string): string {
  if (goal === 'steps' || goal === 'ideas' || goal === 'quotes') return t(`summary.goals.${goal}`);
  return '';
}

// Beleške jednog eventa: sažetak po predavanju, u Skript bojama.
export default function EventNotesScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const code = first(slug);
  const [name, setName] = useState('');
  const [when, setWhen] = useState('');
  const [cards, setCards] = useState<TalkCard[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void attempt;
      getEventBySlug(code)
        .then(async (event) => {
          if (!active) return;
          if (!event) {
            setMissing(true);
            setCards([]);
            return;
          }
          setName(event.name);
          setWhen(eventDateLabel(event.starts_on, event.days));
          const notes = await listEventTalkNotes(event.id);
          setCards(notes.filter((card) => sessionInSpan(card.day, event.days)));
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        });
      return () => {
        active = false;
      };
    }, [code, attempt]),
  );

  if (error && !cards) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('tabs.conferences')} />
        <ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }
  if (!cards) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ScreenHeader variant="stack" title={name || t('tabs.conferences')} />
      {missing ? (
        <EmptyState icon={<Feather name="calendar" size={size.iconMd} color={colors.ink} />} text={t('mySkript.missing')} />
      ) : (
        <>
          {when ? <Text style={styles.meta}>{when}</Text> : null}
          {cards.length === 0 ? <EmptyState icon={<Feather name="book" size={size.iconMd} color={colors.ink} />} text={t('mySkript.noNotes')} /> : null}
          {group(cards).map((notes) => {
            const firstNote = notes[0];
            const meta = [firstNote.room, firstNote.start].filter(Boolean).join(' · ');
            return (
              <View key={firstNote.sessionId} style={styles.group}>
                <Text style={styles.session}>{firstNote.title}</Text>
                {meta ? <Text style={styles.meta}>{meta}</Text> : null}
                {notes.map((note) => {
                  const about = [roleLabel(note.role), goalLabel(note.goal)].filter(Boolean).join(' · ');
                  return (
                    <Card key={note.id} variant="surface" style={styles.card}>
                      {about ? <Text style={styles.about}>{about}</Text> : null}
                      <Text style={styles.body}>{note.summary}</Text>
                      {note.points.map((point) => <Text key={point} style={styles.point}>{point}</Text>)}
                    </Card>
                  );
                })}
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  group: { gap: space.gap },
  session: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  card: { gap: space.tight },
  about: { fontFamily: fonts.medium, fontSize: fontSize.fs12, color: colors.text2 },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  point: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.ink },
});
