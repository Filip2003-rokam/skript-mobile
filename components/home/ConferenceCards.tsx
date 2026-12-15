import { Image, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { InlineError, LoadingState } from '../ui/State';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { countPhrase } from '../../lib/countPhrase';
import { archiveOrder } from '../../lib/eventGroups';
import { eventDateLabel, eventPhase } from '../../lib/services/eventService';
import { eventHref } from '../../lib/eventRoutes';
import { appLanguage, t } from '../../lib/i18n';
import type { EventStat } from '../../lib/services/profileService';


function countsLine(event: EventStat): string {
  const language = appLanguage();
  const parts: string[] = [];
  if (event.notes > 0) parts.push(countPhrase(event.notes, { one: t('mySkript.noteOne'), few: t('mySkript.noteFew'), many: t('mySkript.noteMany') }, language));
  if (event.contacts > 0) parts.push(countPhrase(event.contacts, { one: t('mySkript.contactOne'), few: t('mySkript.contactFew'), many: t('mySkript.contactMany') }, language));
  if (event.voiceNotes > 0) parts.push(countPhrase(event.voiceNotes, { one: t('mySkript.voiceOne'), few: t('mySkript.voiceFew'), many: t('mySkript.voiceMany') }, language));
  return parts.join(' · ');
}

function Logo({ event }: { event: EventStat }) {
  if (event.logo_url) return <Image source={{ uri: event.logo_url }} style={styles.logo} />;
  const tint = event.primary_color || event.color;
  if (!tint) {
    return (
      <View style={[styles.logo, styles.logoEmpty]}>
        <Feather name="calendar" size={size.iconSm} color={colors.ink} />
      </View>
    );
  }
  return <View style={[styles.logo, { backgroundColor: tint }]} />;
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
      {archiveOrder(events, now).map((event) => {
        const live = eventPhase(event.starts_on, event.days, now).phase === 'during';
        const counts = countsLine(event);
        const when = eventDateLabel(event.starts_on, event.days);
        return (
          <Card key={event.id} variant="surface" style={styles.card}>
            <View style={styles.head}>
              <Logo event={event} />
              <View style={styles.identity}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={2} style={styles.name}>{event.name}</Text>
                  {live ? <Text style={styles.now}>{t('mySkript.now')}</Text> : null}
                </View>
                {when ? <Text style={styles.meta}>{when}</Text> : null}
              </View>
            </View>
            {counts ? <Text style={styles.meta}>{counts}</Text> : null}
            <View style={styles.actions}>
              {event.notes + event.voiceNotes > 0 ? (
                <Button size="sm" variant="ghost" label={t('mySkript.notes')} onPress={() => router.push({ pathname: '/moj/[slug]', params: { slug: event.slug } })} />
              ) : null}
              {event.recap_published ? (
                <Button size="sm" variant="ghost" label={t('recap.title')} onPress={() => router.push(eventHref(event.slug))} />
              ) : null}
              <Button size="sm" variant="secondary" label={t('mySkript.open')} onPress={() => router.push(eventHref(event.slug))} />
            </View>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.gap },
  card: { gap: space.gap },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  logo: { width: size.avatarLg, height: size.avatarLg, borderRadius: radius.logo, backgroundColor: colors.surface },
  logoEmpty: { alignItems: 'center', justifyContent: 'center', borderWidth: size.border, borderColor: colors.surfaceBorder },
  identity: { flex: 1, minWidth: space.none, gap: space.tight / 2 },
  nameRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.tight },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  now: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.ink, backgroundColor: colors.skriptYellow, paddingHorizontal: space.tight, paddingVertical: space.tight / 2, borderRadius: radius.pill, overflow: 'hidden' },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight },
});
