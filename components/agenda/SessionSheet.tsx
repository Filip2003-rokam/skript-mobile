import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useEventTheme } from '../event/EventTheme';
import { Button } from '../ui/Button';
import { InlineError } from '../ui/State';
import { Sheet } from '../ui/Sheet';
import { SessionQuestions } from './SessionQuestions';
import { SummaryFlow } from '../summary/SummaryFlow';
import { SessionRateTab } from './SessionRateTab';
import { colors, fontSize, fonts, radius, size, space, trackingTight } from '../../constants/theme';
import { sessionClock, sessionEndClock, type SessionMark, type SessionRow } from '../../lib/services/sessionService';
import type { CalendarDraft } from '../../lib/reminders';
import { CalendarButton } from '../device/CalendarButton';
import { t } from '../../lib/i18n';
import { eventHref } from '../../lib/eventRoutes';

type SessionSheetProps = {
  session: SessionRow | null;
  mark: SessionMark;
  open: boolean;
  onClose: () => void;
  saved?: boolean;
  saveError?: string | null;
  onToggleSave?: () => void;
  calendar?: CalendarDraft | null;
  slug?: string;
  summariesOn?: boolean;
  qaOn?: boolean;
};

export function SessionSheet({ session, mark, open, onClose, saved = false, saveError = null, onToggleSave, calendar = null, slug, summariesOn = false, qaOn = false }: SessionSheetProps) {
  const [notesId, setNotesId] = useState<string | null>(null);
  const time = session ? sessionClock(session.start_time) : '';
  const end = session ? sessionEndClock(session.start_time, session.duration_min) : '';
  const span = time && end ? `${time}–${end}` : time;
  const theme = useEventTheme();
  const eventInk = theme?.eventInk ?? colors.ink;
  return (
    <Sheet open={open && session != null} onClose={onClose}>
      {session ? (
        <View style={styles.body}>
          {/* Vrh kao AgendaSessionSheet na webu: status, vreme i sala, naslov, sačuvaj, „Beleške su spremne“, govornici. */}
          <View style={styles.metaRow}>
            <Status mark={mark} />
            {span ? <Text style={styles.meta}>{span}</Text> : null}
            {session.room ? <Text style={styles.meta}>{session.room}</Text> : null}
          </View>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{session.title}</Text>
            {onToggleSave ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={saved ? t('session.saved') : t('session.save')}
                accessibilityState={{ selected: saved }}
                onPress={onToggleSave}
                style={styles.save}
              >
                <Feather name="bookmark" size={size.iconLg} color={saved ? eventInk : colors.ink} />
              </Pressable>
            ) : null}
          </View>
          {summariesOn && mark === 'ended' ? <Text style={[styles.ready, { color: eventInk }]}>{t('summary.readyShort')}</Text> : null}
          {session.speakers.length > 0 ? (
            <View style={styles.people}>
              {session.speakers.map((name) => (
                <View key={name} style={styles.person}>
                  <View style={[styles.tile, { backgroundColor: theme?.eventSoft ?? colors.skriptYellowSoft }]}>
                    <Text style={[styles.tileText, { color: eventInk }]}>{name.trim()[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={styles.personText}>
                    <Text numberOfLines={1} style={styles.personName}>{name}</Text>
                    <Text style={styles.personRole}>{t('session.speaker')}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
          {mark !== 'ended' && calendar ? (
            <View style={styles.row}>
              <CalendarButton item={calendar} />
            </View>
          ) : null}
          {saveError ? <InlineError text={saveError} /> : null}
          {qaOn && mark === 'live' ? <SessionQuestions sessionId={session.id} live slug={slug} /> : null}
          {mark === 'ended' && summariesOn ? (
            notesId === session.id ? (
              <SummaryFlow sessionId={session.id} sessionTitle={session.title} />
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setNotesId(session.id)}
                style={[styles.notes, { backgroundColor: theme?.accent ?? colors.skriptYellow }]}
              >
                <Feather name="edit-3" size={size.iconSm} color={theme?.onAccent ?? colors.ink} />
                <Text style={[styles.notesText, { color: theme?.onAccent ?? colors.ink }]}>{t('summary.take')}</Text>
              </Pressable>
            )
          ) : null}
          {mark !== 'upcoming' ? <SessionRateTab key={session.id} sessionId={session.id} /> : null}
          {slug ? (
            <Button
              size="sm"
              variant="ghost"
              label={t('session.ask')}
              onPress={() => {
                onClose();
                router.dismissTo(eventHref(slug, t('session.askPrompt', { title: session.title })));
              }}
            >
              <Feather name="message-circle" size={size.iconSm} color={colors.ink} />
            </Button>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

// Status kao SessionStatusPill na webu (ne tihi): uživo zeleno, završeno crveno, zakazano sivo.
function Status({ mark }: { mark: SessionMark }) {
  const tone = mark === 'live' ? styles.statusLive : mark === 'ended' ? styles.statusEnded : styles.statusSoon;
  const text = mark === 'live' ? styles.statusLiveText : mark === 'ended' ? styles.statusEndedText : styles.statusSoonText;
  return (
    <View style={[styles.status, tone]}>
      {mark === 'live' ? <View style={styles.dot} /> : null}
      <Text style={[styles.statusText, text]}>{mark === 'live' ? t('session.live') : mark === 'ended' ? t('session.ended') : t('session.scheduled')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.gap },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.tight * 2 },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.tight * 2 },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs22, lineHeight: 27, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  save: { width: size.touch, height: size.touch, marginTop: -space.tight * 2, marginRight: -space.gap, alignItems: 'center', justifyContent: 'center' },
  ready: { fontFamily: fonts.semibold, fontSize: fontSize.fs13 },
  people: { gap: space.gap, marginTop: space.tight },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  tile: { width: 56, height: 65, alignItems: 'center', justifyContent: 'center', borderRadius: radius.card - 6 },
  tileText: { fontFamily: fonts.semibold, fontSize: fontSize.fs15 },
  personText: { flex: 1, gap: 2 },
  personName: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  personRole: { fontFamily: fonts.medium, fontSize: fontSize.fs11, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill },
  statusLive: { backgroundColor: 'rgba(16,185,129,0.15)' },
  statusEnded: { backgroundColor: 'rgba(239,68,68,0.15)' },
  statusSoon: { backgroundColor: '#EEEEF0' },
  statusText: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, textTransform: 'uppercase', letterSpacing: 0.6 },
  statusLiveText: { color: '#047857' },
  statusEndedText: { color: '#B91C1C' },
  statusSoonText: { color: colors.text2 },
  notes: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: size.buttonMd, paddingHorizontal: space.buttonMd, borderRadius: radius.pill },
  notesText: { fontFamily: fonts.semibold, fontSize: fontSize.fs15 },
  dot: { width: 6, height: 6, borderRadius: radius.pill, backgroundColor: '#059669' },
});
