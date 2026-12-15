import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { InlineError } from '../ui/State';
import { Segmented } from '../ui/Segmented';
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
  // Izbor kartice važi za otvoreno predavanje; novo predavanje uvek kreće od beleške.
  const [choice, setChoice] = useState<{ id: string | null; tab: 'note' | 'rate' }>({ id: null, tab: 'note' });
  const [notesId, setNotesId] = useState<string | null>(null);
  const tab = choice.id === session?.id ? choice.tab : 'note';
  const setTab = (next: 'note' | 'rate') => setChoice({ id: session?.id ?? null, tab: next });
  const time = session ? sessionClock(session.start_time) : '';
  const end = session ? sessionEndClock(session.start_time, session.duration_min) : '';
  const span = time && end ? `${time}–${end}` : time;
  const where = [session?.room, session?.day ? t('agenda.dayN', { day: session.day }) : '', span].filter(Boolean).join(' · ');
  return (
    <Sheet open={open && session != null} onClose={onClose}>
      {session ? (
        <View style={styles.body}>
          {where ? <Text style={styles.meta}>{where}</Text> : null}
          <Text style={styles.title}>{session.title}</Text>
          {session.speakers.map((name) => (
            <View key={name} style={styles.speaker}>
              <Avatar name={name} size={size.logoSm} />
              <Text style={styles.speakerName}>{name}</Text>
            </View>
          ))}
          <View style={styles.badges}>
            <Status mark={mark} />
            {summariesOn && mark === 'ended' ? (
              <View style={styles.ready}>
                <Feather name="file-text" size={size.iconSm} color={colors.ink} />
                <Text style={styles.readyText}>{t('summary.ready')}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.row}>
            {onToggleSave ? (
              <Button size="sm" variant={saved ? 'secondary' : 'primary'} label={saved ? t('session.saved') : t('session.save')} onPress={onToggleSave}>
                <Feather name={saved ? 'check' : 'bookmark'} size={size.iconSm} color={saved ? colors.ink : colors.onInk} />
              </Button>
            ) : null}
            {mark !== 'ended' ? <CalendarButton item={calendar} /> : null}
          </View>
          {saveError ? <InlineError text={saveError} /> : null}
          {qaOn ? <SessionQuestions sessionId={session.id} live={mark === 'live'} slug={slug} /> : null}
          {mark === 'ended' && summariesOn ? (
            <>
              <Segmented
                value={tab}
                options={[
                  { id: 'note', label: t('summary.take') },
                  { id: 'rate', label: t('session.tabRate') },
                ]}
                onChange={(id) => setTab(id === 'rate' ? 'rate' : 'note')}
              />
              {tab === 'note' ? (
                notesId === session.id ? (
                  <SummaryFlow sessionId={session.id} sessionTitle={session.title} />
                ) : (
                  <Button label={t('summary.take')} onPress={() => setNotesId(session.id)} />
                )
              ) : (
                <SessionRateTab key={session.id} sessionId={session.id} />
              )}
            </>
          ) : mark !== 'upcoming' ? (
            <SessionRateTab key={session.id} sessionId={session.id} />
          ) : null}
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

function Status({ mark }: { mark: SessionMark }) {
  if (mark === 'live') {
    return (
      <View style={styles.live}>
        <View style={styles.dot} />
        <Text style={styles.liveText}>{t('session.live')}</Text>
      </View>
    );
  }
  return <Text style={mark === 'ended' ? styles.ended : styles.upcoming}>{mark === 'ended' ? t('session.ended') : t('session.soon')}</Text>;
}

const styles = StyleSheet.create({
  body: { gap: space.gap },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.tight * 2 },
  ready: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: size.chipSm,
    paddingHorizontal: space.gap,
    borderRadius: radius.pill,
    backgroundColor: colors.skriptYellow,
  },
  readyText: { fontFamily: fonts.bold, fontSize: fontSize.fs12, color: colors.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
  meta: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.text2, fontVariant: ['tabular-nums'] },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs17,
    color: colors.ink,
    letterSpacing: fontSize.fs17 * trackingTight,
  },
  speaker: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  speakerName: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.ink },
  live: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: size.chipSm,
    paddingHorizontal: space.gap,
    borderRadius: radius.pill,
    backgroundColor: colors.live,
  },
  dot: { width: size.liveDot, height: size.liveDot, borderRadius: radius.pill, backgroundColor: colors.onInk },
  liveText: { fontFamily: fonts.bold, fontSize: fontSize.fs12, color: colors.onInk },
  ended: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.textMuted },
  upcoming: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.text2 },
});
