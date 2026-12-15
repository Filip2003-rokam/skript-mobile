import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { EventLogo } from '../ui/EventLogo';
import { InlineError, LoadingState } from '../ui/State';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { daysUntil, groupEvents } from '../../lib/eventGroups';
import { eventFinishedHref, eventHref, eventRecapHref } from '../../lib/eventRoutes';
import { inDaysLabel, rangeLabel } from '../../lib/format/date';
import { t } from '../../lib/i18n';
import { eventInitials, eventPhase } from '../../lib/services/eventService';
import type { EventStat } from '../../lib/services/profileService';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';

function sectionTitle(phase: 'during' | 'before' | 'after'): string {
  if (phase === 'during') return t('mySkript.now');
  if (phase === 'before') return t('eventList.before');
  return t('mySkript.past');
}

function MetaChip({ icon, label }: { icon: keyof typeof Feather.glyphMap; label: string }) {
  return (
    <View accessibilityLabel={label} style={styles.metaChip}>
      <Feather name={icon} size={fontSize.fs11} color={colors.ink} />
    </View>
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

  return (
    <Card variant="surface" onPress={() => router.push(eventHref(event.slug))} style={styles.card}>
      <EventLogo
        initials={eventInitials(event.name)}
        uri={event.logo_url}
        color={brand}
        box={size.avatarLg}
      />
      <View style={styles.body}>
        <Text numberOfLines={2} style={styles.name}>{event.name}</Text>
        {meta ? <Text numberOfLines={1} style={styles.meta}>{meta}</Text> : null}
        {event.notes > 0 || event.contacts > 0 || event.voiceNotes > 0 ? (
          <View style={styles.chips}>
            {event.notes > 0 ? <MetaChip icon="file-text" label={t('mySkript.notesChip')} /> : null}
            {event.contacts > 0 ? <MetaChip icon="users" label={t('mySkript.contactsChip')} /> : null}
            {event.voiceNotes > 0 ? <MetaChip icon="mic" label={t('mySkript.voiceChip')} /> : null}
          </View>
        ) : null}
        {showActions ? (
          <View style={styles.actions}>
            {event.notes > 0 ? (
              <Button size="sm" variant="secondary" label={t('mySkript.myNotes')} onPress={() => router.push({ pathname: '/moj/[slug]', params: { slug: event.slug } })} />
            ) : null}
            {event.recap_published ? (
              <Button size="sm" variant="secondary" label={t('recap.title')} onPress={() => router.push(eventRecapHref(event.slug))} />
            ) : null}
            {takeNotes ? (
              <Button size="sm" variant="secondary" label={t('mySkript.takeTalkNotes')} onPress={() => router.push(eventFinishedHref(event.slug))} />
            ) : null}
          </View>
        ) : null}
      </View>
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
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: space.gap },
  body: { flex: 1, minWidth: space.none, gap: space.tight },
  name: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight },
  metaChip: {
    width: size.chipSm,
    height: size.chipSm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: size.border,
    borderColor: colors.hairline,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight, marginTop: space.tight },
});
