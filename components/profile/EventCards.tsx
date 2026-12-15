import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { colors, fontSize, fonts, photoShade, pressScaleSurface, radius, size, space, trackingTight, trackingWide } from '../../constants/theme';
import { daysUntil, groupEvents } from '../../lib/eventGroups';
import { eventPhase, eventPlaceLine, type EventPhase } from '../../lib/services/eventService';
import { recapIsHome } from '../../lib/web/recap';
import type { EventStat } from '../../lib/services/profileService';
import { t } from '../../lib/i18n';

const coverHeight = 168;

const groupTitle: Record<EventPhase, string> = {
  during: 'eventList.during',
  before: 'eventList.before',
  after: 'eventList.after',
};

function status(event: EventStat, now: Date): { label: string; live: boolean } {
  const timing = eventPhase(event.starts_on, event.days, now);
  if (timing.phase === 'during') return { label: t('eventList.liveDay', { day: timing.day }), live: true };
  if (timing.phase === 'after') return { label: t('eventList.ended'), live: false };
  if (!event.starts_on) return { label: t('eventList.soon'), live: false };
  const days = daysUntil(event.starts_on, now);
  if (days <= 0) return { label: t('eventList.today'), live: false };
  if (days === 1) return { label: t('eventList.tomorrow'), live: false };
  return { label: t('eventList.inDays', { count: days }), live: false };
}

// Eventi po vremenu: koji traje, koji predstoje, na kojima si bio. Slika eventa nosi ime, a ispod su tvoji brojevi.
export function EventCards({ events, current, onOpen }: { events: EventStat[]; current: string | null; onOpen: (slug: string) => void }) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={<Feather name="calendar" size={size.iconMd} color={colors.ink} />}
        text={t('empty.noEventsProfile')}
        action={t('common.scan')}
        onAction={() => router.push('/scan')}
      />
    );
  }
  const now = new Date();
  return (
    <View style={styles.groups}>
      {groupEvents(events, now).map((group) => (
        <View key={group.phase} style={styles.group}>
          <Text style={styles.kicker}>{t(groupTitle[group.phase])}</Text>
          {group.events.map((event) => (
            <EventCard key={event.id} event={event} current={event.slug === current} now={now} onOpen={onOpen} />
          ))}
        </View>
      ))}
    </View>
  );
}

function EventCard({ event, current, now, onOpen }: { event: EventStat; current: boolean; now: Date; onOpen: (slug: string) => void }) {
  const badge = status(event, now);
  const past = eventPhase(event.starts_on, event.days, now).phase === 'after';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={current ? t('profile.currentEvent', { name: event.name }) : event.name}
      onPress={() => onOpen(event.slug)}
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: pressScaleSurface }] }]}
    >
      <View style={[styles.cover, { backgroundColor: event.color ?? colors.ink }]}>
        {event.cover_url ? <Image source={{ uri: event.cover_url }} style={[StyleSheet.absoluteFill, past && styles.faded]} resizeMode="cover" /> : null}
        <LinearGradient colors={[...photoShade]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <View style={styles.coverTop}>
          <View style={[styles.badge, badge.live && styles.badgeLive]}>
            {badge.live ? <View style={styles.dot} /> : <Feather name={past ? 'check' : 'clock'} size={fontSize.fs12} color={colors.onPhoto} />}
            <Text style={styles.badgeText}>{badge.label}</Text>
          </View>
          {current ? (
            <View style={styles.current}>
              <Text style={styles.currentText}>{t('eventList.open')}</Text>
            </View>
          ) : null}
        </View>
        <View>
          <Text numberOfLines={2} style={styles.name}>{event.name}</Text>
          <Text numberOfLines={1} style={styles.place}>{eventPlaceLine(event)}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Stat icon="book" value={event.contacts} label={t('profile.statContacts')} />
        <Stat icon="link" value={event.connections} label={t('profile.statConnections')} />
        <Stat icon="bookmark" value={event.saved} label={t('profile.statSaved')} />
        {recapIsHome(event) ? (
          <Button size="sm" variant="ghost" label={t('recap.title')} onPress={() => onOpen(event.slug)} />
        ) : (
          <View style={styles.go}>
            <Feather name="arrow-right" size={size.iconSm} color={colors.ink} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

function Stat({ icon, value, label }: { icon: keyof typeof Feather.glyphMap; value: number; label: string }) {
  const empty = value === 0;
  return (
    <View style={styles.stat}>
      <Feather name={icon} size={fontSize.fs13} color={empty ? colors.text3 : colors.ink} />
      <Text style={[styles.value, empty && styles.muted]}>{value}</Text>
      <Text numberOfLines={1} style={[styles.label, empty && styles.muted]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: space.edge },
  group: { gap: space.gap },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  card: {
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
  },
  cover: { height: coverHeight, padding: space.card, justifyContent: 'space-between' },
  faded: { opacity: 0.85 },
  coverTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: size.chip,
    paddingHorizontal: space.chip,
    borderRadius: radius.pill,
    backgroundColor: colors.onPhotoGlass,
  },
  badgeLive: { backgroundColor: colors.live },
  dot: { width: size.liveDot, height: size.liveDot, borderRadius: radius.pill, backgroundColor: colors.onPhoto },
  badgeText: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.onPhoto },
  current: { height: size.chip, paddingHorizontal: space.chip, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: colors.skriptYellow },
  currentText: { fontFamily: fonts.semibold, fontSize: fontSize.fs12, color: colors.ink },
  name: { fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.onPhoto, letterSpacing: fontSize.fs22 * trackingTight },
  place: { marginTop: space.tight / 2, fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.onPhotoDim },
  body: { flexDirection: 'row', alignItems: 'center', gap: space.gap, paddingHorizontal: space.card, paddingVertical: space.gap },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.tight, minWidth: 0 },
  value: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  label: { flexShrink: 1, fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
  muted: { color: colors.text3 },
  go: {
    width: size.buttonSm,
    height: size.buttonSm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fillSubtle,
  },
});
