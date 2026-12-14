import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space, tileText, trackingTight } from '../../constants/theme';
import { useEventTheme } from '../event/EventTheme';
import { sessionClock, sessionEndClock, type SessionMark, type SessionRow } from '../../lib/services/sessionService';
import { t } from '../../lib/i18n';

export type SessionCardExtras = {
  saved?: boolean;
  onToggleSave?: () => void;
  noteReady?: boolean;
  onNote?: () => void;
};

type SessionCardProps = SessionCardExtras & {
  session: SessionRow;
  mark?: SessionMark;
  onPress: () => void;
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

// Kartica predavanja kao u demou: vreme i sala u prvom redu, naslov, govornik, pločica desno.
export function SessionCard({ session, mark = 'upcoming', onPress, saved = false, onToggleSave, noteReady = false, onNote }: SessionCardProps) {
  const time = sessionClock(session.start_time);
  const end = sessionEndClock(session.start_time, session.duration_min);
  const when = session.duration_min != null ? `${session.duration_min} min · ${time}` : end ? `${time}–${end}` : time;
  const [first, ...others] = session.speakers;
  const who = others.length === 0 ? first : others.length === 1 ? `${first}, ${others[0]}` : `${first} +${others.length}`;
  const theme = useEventTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={session.title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        mark === 'live' && styles.live,
        mark === 'live' && theme && { borderColor: theme.accent },
        pressed && { transform: [{ scale: pressScale }] },
      ]}
    >
      <View style={styles.body}>
        <View style={styles.metaRow}>
          {mark === 'live' ? <View style={styles.liveDot} /> : null}
          <Text style={styles.meta} numberOfLines={1}>
            {mark === 'live' ? <Text style={styles.liveText}>{`${t('session.live')} · `}</Text> : null}
            {mark === 'ended' ? <Text style={styles.endedText}>{`${t('session.ended')} · `}</Text> : null}
            <Text style={styles.when}>{when}</Text>
            {session.room ? ` · ${session.room}` : ''}
          </Text>
          {onToggleSave ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? t('session.saved') : t('session.save')}
              hitSlop={space.gap}
              onPress={onToggleSave}
            >
              <Feather name={saved ? 'check-circle' : 'bookmark'} size={size.iconSm} color={saved ? colors.ink : colors.text3} />
            </Pressable>
          ) : null}
        </View>
        <Text numberOfLines={2} style={[styles.title, mark === 'ended' && styles.titleEnded]}>
          {session.title}
        </Text>
        {who ? (
          <Text numberOfLines={1} style={styles.speaker}>
            {who}
          </Text>
        ) : null}
        {onNote && mark !== 'upcoming' ? (
          <Pressable
            accessibilityRole="button"
            onPress={onNote}
            style={({ pressed }) => [styles.notePill, noteReady && styles.noteReady, pressed && { transform: [{ scale: pressScale }] }]}
          >
            <Feather name={noteReady ? 'file-text' : 'mic'} size={size.iconSm} color={colors.ink} />
            <Text style={styles.noteText}>{noteReady ? t('session.noteReady') : t('session.recordNote')}</Text>
            <Feather name="arrow-right" size={size.iconSm} color={colors.ink} />
          </Pressable>
        ) : null}
      </View>
      {first ? (
        <View style={styles.tile}>
          <Text style={styles.tileText}>{initials(first)}</Text>
          {others.length > 0 ? (
            <View style={styles.more}>
              <Text style={styles.moreText}>+{others.length}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space.gap,
    padding: space.gap,
    borderRadius: radius.card,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  live: { borderColor: colors.live, borderWidth: size.ring },
  body: { flex: 1, gap: space.tight, paddingVertical: space.tight / 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.tight },
  liveDot: { width: size.liveDot, height: size.liveDot, borderRadius: radius.pill, backgroundColor: colors.live },
  titleEnded: { color: colors.text2 },
  notePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    marginTop: space.tight,
    minHeight: size.chipSm,
    paddingHorizontal: space.gap,
    borderRadius: radius.pill,
    backgroundColor: colors.skriptYellow,
  },
  noteReady: { backgroundColor: colors.skriptYellowSoft },
  noteText: { fontFamily: fonts.bold, fontSize: fontSize.fs12, color: colors.ink },
  meta: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, fontVariant: ['tabular-nums'] },
  liveText: { fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.live },
  endedText: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text3 },
  when: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.ink },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs15,
    color: colors.ink,
    letterSpacing: fontSize.fs15 * trackingTight,
  },
  speaker: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.ink },
  tile: {
    width: size.speakerTile,
    height: size.speakerTile,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    backgroundColor: colors.skriptYellowSoft,
  },
  tileText: { fontFamily: fonts.display, fontSize: size.speakerTile * tileText, color: colors.ink },
  more: {
    position: 'absolute',
    right: -space.tight,
    bottom: -space.tight,
    minWidth: size.chipSm - space.tight,
    height: size.chipSm - space.tight,
    paddingHorizontal: space.tight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.hairline,
  },
  moreText: { fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.ink },
});
