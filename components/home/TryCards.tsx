import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { colors, fontSize, fonts, pressScale, radius, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

export type TryCard = {
  key: string;
  tag: string;
  icon: keyof typeof Feather.glyphMap;
  live?: boolean;
  title: string;
  detail: string | null;
  /** Kartica sa pitanjem šalje pitanje Pitaj Skript, a ostale otvaraju ekran. */
  asks?: boolean;
  onPress: () => void;
};

// Prve kartice su pitanja: dodir pita Skript na istom ekranu, a odgovor nudi prečice na Agendu ili Ljude.
export function buildTryCards(
  onAsk: (question: string) => void,
  liveTitle: string | null,
  nextTitle: string | null,
  suggestions: number,
  followUps: number,
  ended = false,
  network: { matching: boolean; contacts: boolean } = { matching: true, contacts: true },
): TryCard[] {
  return [
    {
      key: 'now',
      tag: ended ? t('tabs.agenda') : t('session.live'),
      icon: ended ? 'calendar' : 'radio',
      live: Boolean(liveTitle) && !ended,
      title: ended ? t('home.endedTitle') : t('home.nowTitle'),
      detail: ended ? t('home.endedDetail') : (liveTitle ?? t('home.noLive')),
      asks: true,
      onPress: () => onAsk(ended ? t('ask.starter.recap') : t('ask.starter.now')),
    },
    {
      key: 'next',
      tag: t('tabs.agenda'),
      icon: 'calendar',
      title: t('home.nextTitle'),
      detail: ended ? t('home.seeAgenda') : (nextTitle ?? t('home.noNext')),
      asks: true,
      onPress: () => onAsk(t('ask.starter.next')),
    },
    ...(network.matching ? [{
      key: 'people',
      tag: t('tabs.people'),
      icon: 'users' as const,
      title: t('home.meetTitle'),
      detail: suggestions === 0 ? t('home.noSuggestions') : t('home.suggestionCount', { count: suggestions }),
      asks: true,
      onPress: () => onAsk(t('ask.starter.meet')),
    } satisfies TryCard] : []),
    ...(network.contacts ? [{
      key: 'swap',
      tag: t('home.swapTag'),
      icon: 'repeat' as const,
      title: t('home.swap'),
      detail: null,
      onPress: () => router.push('/swap' as Href),
    } satisfies TryCard,
    {
      key: 'follow',
      tag: t('home.contactsTag'),
      icon: 'book' as const,
      title: t('home.followUpsTitle'),
      detail: followUps === 0 ? t('home.noneDue') : t('home.dueCount', { count: followUps }),
      asks: true,
      onPress: () => onAsk(t('ask.starter.followUp')),
    } satisfies TryCard] : []),
  ];
}

export function TryCards({ cards }: { cards: TryCard[] }) {
  const { width } = useWindowDimensions();
  const peek = space.edge;
  const cardWidth = width > 0 ? Math.floor((width - space.edge * 2 - space.gap - peek) / 2) : size.tryCardWidth;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={cardWidth + space.gap}
      snapToAlignment="start"
      contentContainerStyle={styles.row}
      style={styles.bleed}
    >
      {cards.map((card) => (
        <Pressable
          key={card.key}
          accessibilityRole="button"
          onPress={card.onPress}
          style={({ pressed }) => [styles.card, { width: cardWidth }, pressed && { transform: [{ scale: pressScale }] }]}
        >
          <View style={styles.top}>
            <View style={styles.tag}>
              {card.live ? <View style={styles.dot} /> : <Feather name={card.icon} size={fontSize.fs12} color={colors.text2} />}
              <Text style={styles.tagText}>{card.tag}</Text>
            </View>
            <Feather name={card.asks ? 'zap' : 'arrow-up-right'} size={fontSize.fs12} color={card.asks ? colors.ink : colors.text3} />
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {card.title}
          </Text>
          {card.detail ? (
            <Text style={styles.detail} numberOfLines={1}>
              {card.detail}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -space.edge,
  },
  row: {
    gap: space.gap,
    paddingHorizontal: space.edge,
  },
  card: {
    height: size.tryCardHeight,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    padding: space.gap,
    gap: space.tight * 2,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: size.chipSm,
    paddingHorizontal: space.tight * 2,
    borderRadius: radius.pill,
    backgroundColor: colors.fillSubtle,
  },
  dot: {
    width: size.liveDot,
    height: size.liveDot,
    borderRadius: size.liveDot,
    backgroundColor: colors.live,
  },
  tagText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs11,
    color: colors.text2,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs13,
    color: colors.ink,
  },
  detail: {
    marginTop: 'auto',
    fontFamily: fonts.regular,
    fontSize: fontSize.fs11,
    color: colors.text2,
  },
});
