import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space, trackingTight } from '../../constants/theme';
import { useEventTheme } from '../event/EventTheme';
import { sessionClock, type SessionMark, type SessionRow } from '../../lib/services/sessionService';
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
  /** False kad iznad kartice već stoji sat (agenda grupisana po satu), kao showStart na webu. */
  showStart?: boolean;
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

function durationText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

// Kartica predavanja kao components/branded/AgendaSessionCard.tsx na webu:
// „trajanje · vreme · ● sala“ i status desno, naslov, govornici u boji eventa,
// „Uzmi moje beleške“ u boji eventa, pločica govornika desno.
export function SessionCard({ session, mark = 'upcoming', onPress, saved = false, onToggleSave, onNote, showStart = true }: SessionCardProps) {
  const theme = useEventTheme();
  const accent = theme?.accent ?? colors.skriptYellow;
  const eventInk = theme?.eventInk ?? colors.ink;
  const time = sessionClock(session.start_time);
  const minutes = session.duration_min != null && session.duration_min > 0 ? session.duration_min : null;
  const [first] = session.speakers;
  return (
    <View style={[styles.card, mark === 'live' && styles.live]}>
      <View style={styles.text}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={session.title}
          onPress={onPress}
          style={({ pressed }) => [onToggleSave && styles.saveRoom, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.metaRow}>
            {minutes != null ? <Text style={styles.meta}>{durationText(minutes)}</Text> : null}
            {showStart && time ? (
              <>
                {minutes != null ? <Text style={styles.meta}>·</Text> : null}
                <Text style={[styles.meta, styles.clock]}>{time}</Text>
              </>
            ) : null}
            {session.room && (minutes != null || (showStart && time)) ? <Text style={styles.meta}>·</Text> : null}
            {session.room ? <View style={[styles.roomDot, { backgroundColor: accent }]} /> : null}
            {session.room ? <Text numberOfLines={1} style={[styles.meta, styles.room]}>{session.room}</Text> : null}
            {mark !== 'upcoming' ? <StatusPill mark={mark} /> : null}
          </View>
          <Text numberOfLines={2} style={styles.title}>{session.title}</Text>
          {session.speakers.length > 0 ? (
            <Text numberOfLines={1} style={[styles.people, { color: eventInk }]}>{session.speakers.join(', ')}</Text>
          ) : null}
        </Pressable>
        {onToggleSave ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? t('session.saved') : t('session.save')}
            accessibilityState={{ selected: saved }}
            onPress={onToggleSave}
            style={styles.save}
          >
            <Feather name="bookmark" size={size.iconMd + 2} color={saved ? eventInk : colors.textMuted} />
          </Pressable>
        ) : null}
        {onNote && mark === 'ended' ? (
          <Pressable
            accessibilityRole="button"
            onPress={onNote}
            style={({ pressed }) => [styles.notes, { backgroundColor: accent }, pressed && { transform: [{ scale: pressScale }] }]}
          >
            <Feather name="edit-3" size={size.iconSm} color={theme?.onAccent ?? colors.ink} />
            <Text style={[styles.notesText, { color: theme?.onAccent ?? colors.ink }]}>{t('summary.take')}</Text>
          </Pressable>
        ) : null}
      </View>
      {first ? (
        <View style={[styles.tile, { backgroundColor: theme?.eventSoft ?? colors.skriptYellowSoft }]}>
          <Text style={[styles.tileText, { color: eventInk }]}>{initials(first)}</Text>
        </View>
      ) : null}
    </View>
  );
}

// Status kao SessionStatusPill na webu: završeno tiho sivo, uživo zeleno sa tačkom.
function StatusPill({ mark }: { mark: SessionMark }) {
  if (mark === 'live') {
    return (
      <View style={[styles.status, styles.statusLive]}>
        <View style={styles.statusDot} />
        <Text style={[styles.statusText, styles.statusLiveText]}>{t('session.live')}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.status, styles.statusEnded]}>
      <Text style={styles.statusText}>{t('session.ended')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space.gap,
    padding: space.gap,
    borderRadius: radius.card,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  live: { borderColor: colors.live, borderWidth: size.ring },
  text: { flex: 1, minWidth: 0 },
  saveRoom: { paddingRight: 36 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.tight },
  meta: { flexShrink: 0, fontFamily: fonts.medium, fontSize: fontSize.fs12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  clock: { color: colors.ink },
  room: { flexShrink: 1, minWidth: 24 },
  roomDot: { width: 8, height: 8, borderRadius: radius.pill, borderWidth: size.border, borderColor: colors.surface },
  status: { flexShrink: 0, marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill },
  statusEnded: { backgroundColor: 'rgba(0,0,0,0.06)' },
  statusLive: { backgroundColor: 'rgba(16,185,129,0.15)' },
  statusDot: { width: 6, height: 6, borderRadius: radius.pill, backgroundColor: '#059669' },
  statusText: { fontFamily: fonts.medium, fontSize: fontSize.fs11, color: colors.textMuted },
  statusLiveText: { fontFamily: fonts.semibold, color: '#047857', textTransform: 'uppercase', letterSpacing: 0.4 },
  title: { marginTop: space.tight, fontFamily: fonts.semibold, fontSize: fontSize.fs15, lineHeight: 20, color: colors.ink, letterSpacing: fontSize.fs15 * trackingTight },
  people: { marginTop: space.tight, fontFamily: fonts.semibold, fontSize: fontSize.fs13 },
  save: { position: 'absolute', right: -10, bottom: -12, width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
  notes: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: size.buttonHsm,
    marginTop: space.tight * 2,
    paddingHorizontal: space.card,
    borderRadius: radius.pill,
  },
  notesText: { fontFamily: fonts.semibold, fontSize: fontSize.fs13 },
  tile: {
    width: 72,
    height: size.speakerTile,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
  },
  tileText: { fontFamily: fonts.display, fontSize: fontSize.fs17 },
});
