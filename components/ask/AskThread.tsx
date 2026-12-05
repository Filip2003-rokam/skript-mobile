import { StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Chip } from '../ui/Chip';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { eventAgendaHref, eventPeopleHref } from '../../lib/eventRoutes';
import type { AskAction, AskTurn } from '../../lib/services/askService';
import { t } from '../../lib/i18n';

function actionHref(action: AskAction, slug: string): Href {
  if (action === 'agenda') return eventAgendaHref(slug);
  if (action === 'myDay') return eventAgendaHref(slug, 'myDay');
  if (action === 'people') return eventPeopleHref(slug);
  if (action === 'swap') return '/swap';
  return '/notes';
}

// Jedna poruka: pitanje desno, odgovor levo, a ispod odgovora prečice na ekrane.
export function AskBubble({ turn, slug }: { turn: AskTurn; slug: string }) {
  const mine = turn.role === 'user';
  return (
    <View style={[styles.row, mine && styles.rowMine]}>
      {mine ? null : (
        <View style={styles.mark}>
          <Feather name="zap" size={size.iconSm} color={colors.ink} />
        </View>
      )}
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        <Text selectable style={[styles.text, mine && styles.textMine]}>{turn.text}</Text>
        {turn.actions?.length ? (
          <View style={styles.actions}>
            {turn.actions.map((action) => (
              <Chip key={action} label={t(`ask.action.${action}`)} onPress={() => router.push(actionHref(action, slug))} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.tight * 2, maxWidth: '100%' },
  rowMine: { justifyContent: 'flex-end' },
  mark: {
    width: size.buttonSm,
    height: size.buttonSm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.skriptYellow,
  },
  bubble: { maxWidth: '82%', paddingVertical: space.gap, paddingHorizontal: space.card, borderRadius: radius.card, gap: space.gap },
  mine: { backgroundColor: colors.ink, borderBottomRightRadius: radius.xs },
  theirs: { backgroundColor: colors.surface, borderBottomLeftRadius: radius.xs, borderWidth: size.border, borderColor: colors.surfaceBorder },
  text: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
  textMine: { color: colors.onInk },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
});
