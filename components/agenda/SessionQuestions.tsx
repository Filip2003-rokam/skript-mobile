import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { useEventTheme } from '../event/EventTheme';
import { colors, fontSize, fonts, pressScale, radius, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';
import { askSessionQuestion, listSessionQuestions, setQuestionVote, type AudienceQuestion } from '../../lib/services/questionService';

const refreshMs = 10_000;

// Polje dok predavanje traje, lista po glasovima, glas jednim tapom.
export function SessionQuestions({ sessionId, live, slug }: { sessionId: string; live: boolean; slug?: string }) {
  const theme = useEventTheme();
  const [rows, setRows] = useState<AudienceQuestion[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const accent = theme?.accent ?? colors.skriptYellow;
  const onAccent = theme?.onAccent ?? colors.ink;

  useEffect(() => {
    let active = true;
    const pull = () => {
      listSessionQuestions(sessionId)
        .then((next) => {
          if (active) setRows(next);
        })
        .catch((cause: unknown) => {
          if (active) setError(cause instanceof Error ? cause.message : t('questions.failed'));
        });
    };
    pull();
    const timer = setInterval(pull, refreshMs);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [sessionId]);

  async function send() {
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    try {
      await askSessionQuestion(sessionId, text);
      setBody('');
      setRows(await listSessionQuestions(sessionId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('questions.failed'));
    } finally {
      setBusy(false);
    }
  }

  async function vote(row: AudienceQuestion) {
    setError(null);
    try {
      await setQuestionVote(row.id, !row.mine);
      setRows(await listSessionQuestions(sessionId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('questions.failed'));
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Text style={styles.title}>{t('questions.ask')}</Text>
        {slug ? (
          <Button size="sm" variant="ghost" label={t('questions.all')} onPress={() => router.push({ pathname: '/e/[slug]/questions', params: { slug } })} />
        ) : null}
      </View>
      {live ? (
        <>
          <TextField label={t('questions.ask')} hideLabel multiline value={body} onChangeText={(value) => setBody(value.slice(0, 500))} placeholder={t('questions.placeholder')} />
          <Button label={t('questions.send')} size="sm" loading={busy} disabled={busy || body.trim().length === 0} onPress={() => void send()} />
        </>
      ) : (
        <Text style={styles.meta}>{t('questions.closed')}</Text>
      )}
      {rows.length === 0 ? <Text style={styles.meta}>{t('questions.empty')}</Text> : null}
      {rows.map((row) => (
        <View key={row.id} style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={row.mine ? t('questions.voted') : t('questions.vote')}
            onPress={() => void vote(row)}
            style={({ pressed }) => [styles.vote, { backgroundColor: row.mine ? accent : colors.surface }, pressed && { transform: [{ scale: pressScale }] }]}
          >
            <Feather name="arrow-up" size={size.iconSm} color={row.mine ? onAccent : colors.ink} />
            <Text style={[styles.count, { color: row.mine ? onAccent : colors.ink }]}>{row.vote_count}</Text>
          </Pressable>
          <View style={styles.copy}>
            <Text style={styles.body}>{row.body}</Text>
            <Text style={styles.meta}>
              {row.display_name || t('questions.anonymous')}
              {row.status === 'asked' ? ` · ${t('questions.statusAsked')}` : ''}
              {row.status === 'read' ? ` · ${t('questions.statusRead')}` : ''}
            </Text>
          </View>
        </View>
      ))}
      {error ? <Text style={styles.meta}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.gap },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.gap },
  title: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.gap },
  vote: { width: size.buttonSm, minHeight: size.buttonSm, borderRadius: radius.card, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.bold, fontSize: fontSize.fs12 },
  copy: { flex: 1, gap: space.tight },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
