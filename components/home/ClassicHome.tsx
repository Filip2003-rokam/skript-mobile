import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SessionSheet } from '../agenda/SessionSheet';
import { HereToggle } from './HereToggle';
import { Section } from './HomeSections';
import { Button } from '../ui/Button';
import { SessionCard } from '../ui/SessionCard';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { eventPhase } from '../../lib/eventPhase';
import { eventAgendaHref } from '../../lib/eventRoutes';
import { eventDateLabel, type EventRow } from '../../lib/services/eventService';
import { sessionMark, type SessionRow } from '../../lib/services/sessionService';
import { sessionInSpan } from '../../lib/web/sessionSpan';
import { isFeatureEnabled } from '../../lib/web/eventFeatures';
import { homeFeedIsEmpty, selectHomeFeed } from '../../lib/web/homeFeed';
import { assumeReady, toHomeFeedSession } from '../../lib/web/homeFeedClock';
import { t } from '../../lib/i18n';

const NOTES_ON_HOME = 3;

export function ClassicHome({ event, sessions, slug, attempt }: { event: EventRow; sessions: SessionRow[]; slug: string; attempt: number }) {
  const now = new Date();
  const summariesOn = isFeatureEnabled(event.features, 'summaries', event.access_mode);
  const qaOn = isFeatureEnabled(event.features, 'qa', event.access_mode);
  const matchingOn = isFeatureEnabled(event.features, 'matching', event.access_mode);
  const phase = eventPhase(event.starts_on, event.days, now).phase;
  const visible = sessions.filter((session) => sessionInSpan(session.day, event.days));
  const feedSessions = visible.map((session) => toHomeFeedSession(event.starts_on, event.days, session, now));
  const selection = selectHomeFeed({
    sessions: feedSessions,
    summariesOn,
    summaryStatusById: assumeReady(feedSessions),
    now: now.getTime(),
  });
  const empty = homeFeedIsEmpty(selection);
  const [aboutOpen, setAboutOpen] = useState(empty);
  const [openId, setOpenId] = useState<string | null>(null);
  const byId = new Map(visible.map((session) => [session.id, session]));
  const selected = openId ? byId.get(openId) ?? null : null;
  const cards = (items: { id: string }[], mark: 'ended' | 'live' | 'upcoming') =>
    items.flatMap((item) => {
      const session = byId.get(item.id);
      return session ? [<SessionCard key={session.id} session={session} mark={mark} onPress={() => setOpenId(session.id)} />] : [];
    });

  return (
    <View style={styles.wrap}>
      {qaOn ? (
        <Button size="sm" variant="ghost" label={t('questions.all')} onPress={() => router.push({ pathname: '/e/[slug]/questions', params: { slug } })} />
      ) : null}
      {phase === 'during' && matchingOn ? <HereToggle key={`${event.id}:${attempt}`} eventId={event.id} /> : null}
      {summariesOn && selection.ready.length > 0 ? (
        <Section title={t('homeFeed.notesReady')}>
          {cards(selection.ready.slice(0, NOTES_ON_HOME), 'ended')}
          {selection.ready.length > NOTES_ON_HOME ? (
            <Button size="sm" variant="ghost" label={t('homeFeed.all')} onPress={() => router.push({ pathname: '/e/[slug]/finished', params: { slug } })} />
          ) : null}
        </Section>
      ) : null}
      {selection.live.length > 0 ? <Section title={t('homeFeed.live')}>{cards(selection.live, 'live')}</Section> : null}
      {selection.upcoming.length > 0 ? <Section title={t('homeFeed.soon')}>{cards(selection.upcoming, 'upcoming')}</Section> : null}
      {empty ? (
        <View style={styles.quiet}>
          <Text style={styles.quietText}>{visible.length === 0 ? t('homeFeed.noAgenda') : t('homeFeed.quiet')}</Text>
          {visible.length > 0 ? (
            <Button size="sm" variant="secondary" label={t('home.seeAgenda')} onPress={() => router.push(eventAgendaHref(slug))} />
          ) : null}
        </View>
      ) : null}
      <AboutCard event={event} open={aboutOpen} onToggle={() => setAboutOpen((value) => !value)} />
      <SessionSheet
        session={selected}
        mark={selected ? sessionMark(event.starts_on, event.days, selected, now) : 'upcoming'}
        open={selected != null}
        onClose={() => setOpenId(null)}
        slug={slug}
        summariesOn={summariesOn}
        qaOn={qaOn}
      />
    </View>
  );
}

function AboutCard({ event, open, onToggle }: { event: EventRow; open: boolean; onToggle: () => void }) {
  const dates = eventDateLabel(event.starts_on, event.days);
  const rooms = event.rooms ?? [];
  return (
    <View style={styles.about}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.aboutHead}>
        <Text style={styles.aboutTitle}>{t('homeFeed.about')}</Text>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={size.iconMd} color={colors.ink} />
      </Pressable>
      {open ? (
        <View style={styles.aboutBody}>
          {event.description ? <Text style={styles.body}>{event.description}</Text> : null}
          {dates ? <Text style={styles.meta}>{t('homeFeed.dates')}: {dates}</Text> : null}
          {rooms.length > 0 ? <Text style={styles.meta}>{t('homeFeed.rooms')}: {rooms.join(', ')}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.card },
  quiet: { gap: space.gap },
  quietText: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.text2 },
  about: { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: size.border, borderColor: colors.surfaceBorder },
  aboutHead: { minHeight: size.buttonSm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.card, paddingVertical: space.gap },
  aboutTitle: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  aboutBody: { gap: space.tight, paddingHorizontal: space.card, paddingBottom: space.card },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
});
