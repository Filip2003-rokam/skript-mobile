import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { AskBubble } from '../../components/ask/AskThread';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { HomeMark } from '../../components/home/HomeMark';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { askSkript, type AskTurn } from '../../lib/services/askService';
import { t } from '../../lib/i18n';

const starters = ['ask.starter.now', 'ask.starter.next', 'ask.starter.meet', 'ask.starter.followUp'] as const;

// Pitaj Skript: pitanje o eventu, odgovor iz agende i tvojih podataka. Razgovor živi samo dok je ekran otvoren.
export default function AskScreen() {
  const { slug, q } = useLocalSearchParams<{ slug: string; q?: string }>();
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const asked = useRef(false);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy || !slug) return;
    const next: AskTurn[] = [...turns, { role: 'user', text: question }];
    setTurns(next);
    setDraft('');
    setError(null);
    setBusy(true);
    try {
      const answer = await askSkript(slug, next);
      setTurns((current) => [...current, answer]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('ask.failed'));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    // Pitanje sa Početne stiže kao parametar i šalje se odmah, jednom.
    if (q && !asked.current) {
      asked.current = true;
      void send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Button variant="icon" accessibilityLabel={t('common.back')} onPress={() => router.back()}>
          <Feather name="chevron-left" size={size.iconMd} color={colors.ink} />
        </Button>
        <Text style={styles.title}>{t('ask.title')}</Text>
        <View style={styles.side} />
      </View>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        >
          {turns.length === 0 ? (
            <View style={styles.empty}>
              <HomeMark />
              <Text style={styles.lead}>{t('ask.lead')}</Text>
              <View style={styles.starters}>
                {starters.map((key) => (
                  <Chip key={key} label={t(key)} onPress={() => void send(t(key))} />
                ))}
              </View>
            </View>
          ) : (
            turns.map((turn, index) => <AskBubble key={index} turn={turn} slug={slug ?? ''} />)
          )}
          {busy ? (
            <View style={styles.thinking}>
              <ActivityIndicator color={colors.ink} />
              <Text style={styles.muted}>{t('ask.thinking')}</Text>
            </View>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={t('ask.placeholder')}
            placeholderTextColor={colors.text3}
            style={styles.input}
            multiline
            maxLength={500}
            accessibilityLabel={t('ask.placeholder')}
          />
          <Button variant="icon" accessibilityLabel={t('ask.send')} disabled={busy || !draft.trim()} onPress={() => void send(draft)}>
            <Feather name="arrow-up" size={size.iconMd} color={colors.ink} />
          </Button>
        </View>
        <Text style={styles.footnote}>{t('ask.footnote')}</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.appBg },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.edge, paddingVertical: space.tight * 2 },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: fontSize.fs17, color: colors.ink },
  side: { width: size.buttonSm },
  thread: { flexGrow: 1, padding: space.edge, gap: space.gap },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.gap },
  lead: { fontFamily: fonts.bold, fontSize: fontSize.fs17, color: colors.ink, textAlign: 'center' },
  starters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.tight * 2 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  muted: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.tight * 2,
    marginHorizontal: space.edge,
    paddingLeft: space.card,
    paddingRight: space.tight,
    paddingVertical: space.tight,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
  },
  input: { flex: 1, minHeight: size.buttonSm, maxHeight: size.buttonSm * 3, paddingVertical: space.gap, fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  footnote: { textAlign: 'center', paddingVertical: space.tight * 2, fontFamily: fonts.regular, fontSize: fontSize.fs11, color: colors.text3 },
});
