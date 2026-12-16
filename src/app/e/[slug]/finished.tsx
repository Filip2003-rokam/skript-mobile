import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { EventHeader } from '../../../../components/event/EventHeader';
import { useEventTheme } from '../../../../components/event/EventTheme';
import { EventExit } from '../../../../components/event/EventExit';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { Sheet } from '../../../../components/ui/Sheet';
import { SummaryFlow } from '../../../../components/summary/SummaryFlow';
import { SessionRateTab } from '../../../../components/agenda/SessionRateTab';
import { isFeatureEnabled } from '../../../../lib/web/eventFeatures';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space, trackingTight } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { getEventBySlug, type EventRow } from '../../../../lib/services/eventService';
import { listSessions, sessionClock, sessionMark, type SessionRow } from '../../../../lib/services/sessionService';
import { sessionInSpan } from '../../../../lib/web/sessionSpan';
import { t } from '../../../../lib/i18n';

// Moje beleške, kao src/pages/BrandedSummaries.tsx na webu: završena predavanja, najnovije gore,
// svako sa „Uzmi beleške“. Beleške u tri tapa i ocena otvaraju se u panelu predavanja.
export default function FinishedScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const theme = useEventTheme();
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [event, setEvent] = useState<EventRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void attempt;
      getEventBySlug(slug)
        .then(async (row) => {
          if (!active) return;
          if (!row) {
            setEvent(null);
            setSessions([]);
            return;
          }
          setEvent(row);
          const list = await listSessions(row.id);
          if (!active) return;
          const now = new Date();
          const ended = list.filter((session) => sessionInSpan(session.day, row.days) && sessionMark(row.starts_on, row.days, session, now) === 'ended');
          setSessions(ended.reverse());
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        });
      return () => {
        active = false;
      };
    }, [slug, attempt]),
  );

  const ended = sessions ?? [];
  const notesOn = event ? isFeatureEnabled(event.features, 'summaries', event.access_mode) : false;
  const ratingsOn = event ? isFeatureEnabled(event.features, 'ratings', event.access_mode) : false;
  const open = ended.find((session) => session.id === openId) ?? null;
  const accent = theme?.accent ?? colors.skriptYellow;
  const onAccent = theme?.onAccent ?? colors.ink;

  return (
    <Screen tabBar scroll>
      {event ? <EventHeader name={event.name} logoUri={event.logo_url} coverUri={event.cover_url} /> : <EventExit />}
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>{t('eventNav.notesTitle')}</Text>
        {event ? <Text style={styles.subtitle}>{event.name}</Text> : null}
      </View>
      {!sessions && !error ? <LoadingState fill={false} /> : null}
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {sessions && ended.length === 0 && !error ? (
        <EmptyState icon={<Feather name="edit-3" size={size.iconMd} color={colors.ink} />} text={t('eventNav.noneFinished')} />
      ) : null}
      {ended.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionText}>
            <Text style={styles.sectionTitle}>{notesOn ? t('eventNav.notesReadyTitle') : t('eventNav.finished')}</Text>
            {notesOn ? <Text style={styles.hint}>{t('eventNav.notesReadyHint')}</Text> : null}
          </View>
          {ended.map((session) => {
            const where = [sessionClock(session.start_time), session.room].filter(Boolean).join(' · ');
            return (
              <Pressable
                key={session.id}
                accessibilityRole="button"
                accessibilityLabel={session.title}
                onPress={() => setOpenId(session.id)}
                style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: pressScale }] }]}
              >
                <View style={styles.cardText}>
                  {where ? <Text style={styles.meta}>{where}</Text> : null}
                  <Text numberOfLines={2} style={styles.cardTitle}>{session.title}</Text>
                </View>
                {notesOn ? (
                  <View style={[styles.get, { backgroundColor: accent }]}>
                    <Feather name="edit-3" size={size.iconSm} color={onAccent} />
                    <Text style={[styles.getText, { color: onAccent }]}>{t('eventNav.getNotes')}</Text>
                  </View>
                ) : (
                  <Feather name="chevron-right" size={size.iconMd} color={colors.textMuted} />
                )}
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <Sheet open={open != null} onClose={() => setOpenId(null)} title={open?.title} scroll>
        {open ? (
          <View style={styles.sheet}>
            {notesOn ? <SummaryFlow key={open.id} sessionId={open.id} sessionTitle={open.title} /> : null}
            {ratingsOn ? <SessionRateTab key={`rate-${open.id}`} sessionId={open.id} /> : null}
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: space.tight, marginTop: space.tight },
  title: { fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  subtitle: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.textMuted },
  section: { gap: space.gap - 4, marginTop: space.gap },
  sectionText: { gap: space.tight, marginBottom: space.tight },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs12, lineHeight: 17, color: colors.textMuted },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.gap,
    padding: space.gap,
    borderRadius: radius.card,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  cardText: { flex: 1, gap: 2 },
  meta: { fontFamily: fonts.medium, fontSize: fontSize.fs12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  cardTitle: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, lineHeight: 20, color: colors.ink },
  get: { flexDirection: 'row', alignItems: 'center', gap: 6, height: size.buttonHsm, paddingHorizontal: space.gap, borderRadius: radius.pill },
  getText: { fontFamily: fonts.semibold, fontSize: fontSize.fs13 },
  sheet: { gap: space.card },
});
