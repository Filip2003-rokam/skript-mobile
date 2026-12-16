import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AskBubble } from './AskThread';
import type { AskThread } from './useAskThread';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

// Pitaj Skript direktno na ekranu eventa: polje za pitanje, a odgovori odmah ispod njega.
export function AskInline({ slug, thread, placeholder }: { slug: string; thread: AskThread; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const { turns, busy, error, send, reset } = thread;
  const canSend = !busy && draft.trim().length > 0;

  function submit() {
    if (!canSend) return;
    void send(draft);
    setDraft('');
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.inputRow}>
        <Feather name="message-circle" size={size.iconMd} color={colors.text2} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={placeholder ?? (turns.length ? t('ask.followUpPlaceholder') : t('ask.placeholder'))}
          placeholderTextColor={colors.text3}
          style={styles.input}
          multiline
          maxLength={500}
          submitBehavior="blurAndSubmit"
          returnKeyType="send"
          onSubmitEditing={submit}
          accessibilityLabel={t('ask.placeholder')}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ask.send')}
          disabled={!canSend}
          onPress={submit}
          style={[styles.send, !canSend && styles.sendOff]}
        >
          <Feather name="arrow-up" size={size.iconSm} color={canSend ? colors.onInk : colors.text3} />
        </Pressable>
      </View>
      {turns.length || busy || error ? (
        <View style={styles.thread}>
          {turns.map((turn, index) => (
            <AskBubble key={index} turn={turn} slug={slug} />
          ))}
          {busy ? (
            <View style={styles.thinking}>
              <ActivityIndicator color={colors.ink} />
              <Text style={styles.muted}>{t('ask.thinking')}</Text>
            </View>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {turns.length && !busy ? (
            <View style={styles.footer}>
              <Text style={styles.footnote}>{t('ask.footnote')}</Text>
              <Pressable accessibilityRole="button" onPress={reset} hitSlop={space.gap}>
                <Text style={styles.reset}>{t('ask.reset')}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: space.gap },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    minHeight: size.buttonMd,
    paddingLeft: space.card,
    paddingRight: space.tight,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: 'rgba(17, 17, 20, 0.16)',
  },
  input: { flex: 1, maxHeight: size.buttonSm * 3, paddingVertical: space.gap - 2, fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  send: {
    width: size.buttonHsm + 4,
    height: size.buttonHsm + 4,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  sendOff: { backgroundColor: colors.fillSubtle },
  thread: { gap: space.gap },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  muted: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.gap },
  footnote: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.textMuted },
  reset: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink, textDecorationLine: 'underline' },
});
