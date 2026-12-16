import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { EventLogo } from '../ui/EventLogo';
import { InlineError, LoadingState } from '../ui/State';
import { colors, fontSize, fonts, size, space, touchInset } from '../../constants/theme';
import { daysUntil, groupEvents } from '../../lib/eventGroups';
import { eventFinishedHref, eventHref, eventRecapHref } from '../../lib/eventRoutes';
import { inDaysLabel, rangeLabel } from '../../lib/format/date';
import { appLanguage, t } from '../../lib/i18n';
import { countPhrase } from '../../lib/countPhrase';
import { eventInitials, eventPhase } from '../../lib/services/eventService';
import type { EventStat } from '../../lib/services/profileService';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';

function sectionTitle(phase: 'during' | 'before' | 'after'): string {
  if (phase === 'during') return t('mySkript.now');
  if (phase === 'before') return t('eventList.before');
  return t('mySkript.past');
}

// „2 beleške · 1 kontakt“, kao red sa brojevima na kartici u src/pages/MySkript.tsx na webu.
function countsLine(event: EventStat): string {
  const language = appLanguage();
  const parts: string[] = [];
  if (event.notes > 0) parts.push(countPhrase(event.notes, { one: t('mySkript.noteOne'), few: t('mySkript.noteFew'), many: t('mySkript.noteMany') }, language));
  if (event.contacts > 0) parts.push(countPhrase(event.contacts, { one: t('mySkript.contactOne'), few: t('mySkript.contactFew'), many: t('mySkript.contactMany') }, language));
  if (event.voiceNotes > 0) parts.push(countPhrase(event.voiceNotes, { one: t('mySkript.voiceOne'), few: t('mySkript.voiceFew'), many: t('mySkript.voiceMany') }, language));
  return parts.join(' · ');
}

// Akcija na kartici kao na webu: podebljan tekst, ne dugme.
function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={touchInset(fontSize.fs13 + space.tight * 2)} style={({ pressed }) => pressed && { opacity: 0.6 }}>
      <Text style={styles.action}>{label}</Text>
    </Pressable>
  );
}

function ConferenceCard({ event, now }: { event: EventStat; now: Date }) {
  const phase = eventPhase(event.starts_on, event.days, now).phase;
  const brand = event.primary_color || event.color;
  const range = rangeLabel(event.starts_on, event.days);
  const place = [event.city, range].filter(Boolean).join(' · ');
  const upcoming = phase === 'before';
  const days = event.starts_on ? daysUntil(event.starts_on, now) : null;
  const meta = upcoming && days != null && days >= 0 ? inDaysLabel(days) : place;
  const summariesOn = isFeatureEnabled(event.features, 'summaries', event.access_mode);
  const takeNotes = phase === 'after' && event.notes === 0 && summariesOn;
  const showActions = !upcoming && (event.notes > 0 || event.recap_published || takeNotes);
  const counts = countsLine(event);

  return (
    <Card variant="surface" onPress={() => router.push(eventHref(event.slug))} style={styles.card}>
      <View style={styles.top}>
        <EventLogo initials={eventInitials(event.name)} uri={event.logo_url} color={brand} box={40} />
        <View style={styles.body}>
          <Text numberOfLines={1} style={styles.name}>{event.name}</Text>
          {meta ? <Text numberOfLines={1} style={styles.meta}>{meta}</Text> : null}
        </View>
      </View>
      {counts ? <Text style={styles.counts}>{counts}</Text> : null}
      {showActions ? (
        <View style={styles.actions}>
          {event.notes > 0 ? <TextAction label={t('mySkript.myNotes')} onPress={() => router.push({ pathname: '/moj/[slug]', params: { slug: event.slug } })} /> : null}
          {event.recap_published ? <TextAction label={t('recap.title')} onPress={() => router.push(eventRecapHref(event.slug))} /> : null}
          {takeNotes ? <TextAction label={t('mySkript.takeTalkNotes')} onPress={() => router.push(eventFinishedHref(event.slug))} /> : null}
        </View>
      ) : null}
    </Card>
  );
}

export function ConferenceCards({ events, error, onRetry }: { events: EventStat[] | null; error: string | null; onRetry: () => void }) {
  if (!events && !error) return <LoadingState fill={false} />;
  if (!events) return <InlineError text={error ?? ''} onRetry={onRetry} />;
  if (events.length === 0) {
    return (
      <EmptyState
        icon={<Feather name="camera" size={size.iconMd} color={colors.ink} />}
        text={t('mySkript.empty')}
        action={t('common.scan')}
        onAction={() => router.push('/scan')}
      />
    );
  }

  const now = new Date();
  return (
    <View style={styles.list}>
      {error ? <InlineError text={error} onRetry={onRetry} /> : null}
      {groupEvents(events, now).map((group) => (
        <View key={group.phase} style={styles.section}>
          <Text style={styles.sectionTitle}>{sectionTitle(group.phase)}</Text>
          {group.events.map((event) => (
            <ConferenceCard key={event.id} event={event} now={now} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.gap },
  section: { gap: space.gap },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  card: { gap: space.gap },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  body: { flex: 1, minWidth: space.none, gap: 2 },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.fs17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.textMuted },
  counts: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.textMuted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.card },
  action: { fontFamily: fonts.bold, fontSize: fontSize.fs13, color: colors.ink },
});
