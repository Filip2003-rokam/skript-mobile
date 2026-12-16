import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { AskInline } from '../ask/AskInline';
import { useAskThread } from '../ask/useAskThread';
import { EventBanner } from '../event/EventBanner';
import { EventExit } from '../event/EventExit';
import { useEventTheme } from '../event/EventTheme';
import { Screen } from '../ui/Screen';
import { Sheet } from '../ui/Sheet';
import { InlineError, LoadingState } from '../ui/State';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space, trackingTight } from '../../constants/theme';
import { authErrorMessage } from '../../lib/services/authService';
import { eventPlaceLine, getEventBySlug, type EventRow } from '../../lib/services/eventService';
import { getEventRecap } from '../../lib/services/recapService';
import { listSessions } from '../../lib/services/sessionService';
import { sessionInSpan } from '../../lib/web/sessionSpan';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';
import type { RecapContent } from '../../lib/web/recap';
import { appLocale, t } from '../../lib/i18n';

function count(value: number): string {
  return value.toLocaleString(appLocale());
}

// Red sa brojevima ispod naslova, kao publishedLine u RecapHeadline.tsx na webu.
function statsLine(recap: RecapContent): string {
  const hours = (recap.stats.speech_seconds / 3600).toLocaleString(appLocale(), { maximumFractionDigits: 1 });
  const parts = [t('recap.lineSessions', { count: recap.stats.sessions, formatted: count(recap.stats.sessions) })];
  if (recap.stats.speech_seconds > 0) parts.push(t('recap.lineHours', { hours }));
  if (recap.stats.words > 0) parts.push(t('recap.lineWords', { count: recap.stats.words, formatted: count(recap.stats.words) }));
  if (recap.stats.speakers > 0) parts.push(t('recap.lineSpeakers', { count: recap.stats.speakers, formatted: count(recap.stats.speakers) }));
  return parts.join(' · ');
}

// Posle eventa, kao src/pages/BrandedRecap.tsx i RecapHeadline.tsx na webu: naslovna, „Hvala što ste došli.“,
// brojevi, „Sva predavanja“, „Šta se izdvojilo“, primeri pitanja i polje „Pitaj o konferenciji“.
export function RecapScreen({ slug, ask, onAsked }: { slug: string; ask?: string; onAsked?: () => void }) {
  const theme = useEventTheme();
  const [event, setEvent] = useState<EventRow | null>(null);
  const [recap, setRecap] = useState<RecapContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const thread = useAskThread(slug);
  const sentAsk = useRef<string | null>(null);

  useEffect(() => {
    if (!ask || sentAsk.current === ask) return;
    sentAsk.current = ask;
    void thread.send(ask);
    onAsked?.();
  }, [ask, thread, onAsked]);

  useEffect(() => {
    let active = true;
    getEventBySlug(slug)
      .then(async (row) => {
        if (!active) return;
        setEvent(row);
        if (!row) {
          setRecap(null);
          return;
        }
        const [stored, sessions] = await Promise.all([getEventRecap(row.id), listSessions(row.id)]);
        const allowed = new Set(sessions.filter((session) => sessionInSpan(session.day, row.days)).map((session) => session.id));
        setRecap(stored ? { ...stored, sessions: stored.sessions.filter((session) => allowed.has(session.id)) } : null);
        setError(null);
      })
      .catch((cause) => {
        if (active) setError(authErrorMessage(cause));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const notesOn = event ? isFeatureEnabled(event.features, 'summaries', event.access_mode) : false;
  const messages = (recap?.messages ?? []).map((message) => message.trim()).filter(Boolean).slice(0, 3);
  const examples = (recap?.examples ?? []).map((example) => example.trim()).filter(Boolean);
  const askAbout = (question: string) => void thread.send(question);

  return (
    <Screen tabBar scroll>
      {event ? (
        <EventBanner name={event.name} label={eventPlaceLine(event)} coverUri={event.cover_url} logoUri={event.logo_url} />
      ) : (
        <EventExit />
      )}
      {!ready && !error ? <LoadingState fill={false} /> : null}
      {error ? <InlineError text={error} /> : null}
      {ready && !recap && !error ? <Text style={styles.line}>{t('recap.empty')}</Text> : null}
      {recap ? (
        <View style={styles.block}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.thanks}>{t('recap.thanks')}</Text>
            <Text style={styles.line}>{statsLine(recap)}</Text>
          </View>
          {recap.sessions.length > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => setListOpen(true)} style={({ pressed }) => [styles.chip, pressed && { transform: [{ scale: pressScale }] }]}>
              <Feather name="list" size={fontSize.fs13} color={colors.ink} />
              <Text style={styles.chipText}>{t('recap.allSessions')}</Text>
            </Pressable>
          ) : null}
          {messages.length > 0 ? (
            <View style={styles.group}>
              <Text style={styles.kicker}>{t('recap.stoodOut')}</Text>
              <View style={styles.card}>
                {messages.map((message, index) => (
                  <Pressable
                    key={message}
                    accessibilityRole="button"
                    onPress={() => askAbout(message)}
                    style={({ pressed }) => [styles.message, index > 0 && styles.messageEdge, pressed && { backgroundColor: colors.fillSubtle }]}
                  >
                    <Text style={styles.messageText}>{message}</Text>
                    <Feather name="arrow-right" size={size.iconSm} color={colors.ink} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
          {examples.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.examples} style={styles.examplesWrap}>
              {examples.map((example) => (
                <Pressable key={example} accessibilityRole="button" onPress={() => askAbout(example)} style={({ pressed }) => [styles.chip, pressed && { transform: [{ scale: pressScale }] }]}>
                  <Text style={styles.chipText}>{example}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <AskInline slug={slug} thread={thread} placeholder={t('recap.askPlaceholder')} />
          <Text style={styles.privacy}>{t('recap.privacyLine')}</Text>
        </View>
      ) : null}
      <Sheet open={listOpen} onClose={() => setListOpen(false)} title={t('recap.allSessions')} scroll>
        <View style={styles.list}>
          {(recap?.sessions ?? []).map((session) => (
            <View key={session.id} style={styles.listRow}>
              <Text style={styles.listTitle}>{session.title}</Text>
              {session.stage_name ? <Text style={styles.listMeta}>{session.stage_name}</Text> : null}
              {session.speakers.length > 0 ? <Text style={styles.listMeta}>{session.speakers.join(', ')}</Text> : null}
              {notesOn ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setListOpen(false);
                    router.push({ pathname: '/e/[slug]/finished', params: { slug } });
                  }}
                  style={[styles.notes, { backgroundColor: theme?.accent ?? colors.skriptYellow }]}
                >
                  <Feather name="edit-3" size={size.iconSm} color={theme?.onAccent ?? colors.ink} />
                  <Text style={[styles.notesText, { color: theme?.onAccent ?? colors.ink }]}>{t('summary.take')}</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.card, marginTop: space.gap },
  heading: { gap: space.tight },
  thanks: { fontFamily: fonts.display, fontSize: fontSize.fs30, lineHeight: 36, color: colors.ink, letterSpacing: fontSize.fs30 * trackingTight },
  line: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: 21, color: colors.textMuted },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: size.buttonHsm,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  chipText: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
  group: { gap: space.tight * 2 },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  card: { borderRadius: radius.card, borderWidth: size.border, borderColor: colors.surfaceBorder, backgroundColor: colors.surface, overflow: 'hidden', ...shadow.card },
  message: { flexDirection: 'row', alignItems: 'center', gap: space.gap, paddingHorizontal: space.gap, paddingVertical: space.gap },
  messageEdge: { borderTopWidth: size.border, borderTopColor: colors.surfaceBorder },
  messageText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: 21, color: colors.ink },
  examplesWrap: { marginHorizontal: -space.edge },
  examples: { gap: space.tight * 2, paddingHorizontal: space.edge },
  privacy: { marginTop: -space.tight * 2, textAlign: 'center', fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.textMuted },
  list: { gap: space.card },
  listRow: { gap: space.tight, paddingBottom: space.card, borderBottomWidth: size.border, borderBottomColor: colors.surfaceBorder },
  listTitle: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, lineHeight: 20, color: colors.ink },
  listMeta: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.textMuted },
  notes: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: size.buttonHsm, marginTop: space.tight, paddingHorizontal: space.card, borderRadius: radius.pill },
  notesText: { fontFamily: fonts.semibold, fontSize: fontSize.fs13 },
});
