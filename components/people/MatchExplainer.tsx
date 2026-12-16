import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Card } from '../ui/Card';
import { useEventTheme } from '../event/EventTheme';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { appLocale, t } from '../../lib/i18n';

const steps = ['suggestions.step1', 'suggestions.step2', 'suggestions.step3'] as const;

function madeAt(iso: string | null, now = new Date()): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const time = date.toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === now.toDateString()) return t('suggestions.madeToday', { time });
  return t('suggestions.madeOn', { date: date.toLocaleDateString(appLocale(), { day: 'numeric', month: 'numeric' }), time });
}

// Odgovor na „gde i kad se radi matchmaking“: kratko, na vrhu predloga. Dok traži, koraci su otvoreni.
export function MatchExplainer({ createdAt, searching }: { createdAt: string | null; searching: boolean }) {
  const [open, setOpen] = useState(false);
  const expanded = open || searching;
  const theme = useEventTheme();
  const when = madeAt(createdAt);
  return (
    <Card variant="surface" style={styles.card}>
      <Pressable accessibilityRole="button" onPress={() => setOpen((value) => !value)} style={styles.head}>
        <View style={[styles.icon, theme && { backgroundColor: theme.eventSoft }]}>
          <Feather name="shuffle" size={size.iconSm} color={theme?.eventInk ?? colors.ink} />
        </View>
        <View style={styles.headText}>
          <Text style={styles.title}>{searching ? t('suggestions.searching') : t('suggestions.howTitle')}</Text>
          <Text style={styles.meta}>{when ?? t('suggestions.fromProfile')}</Text>
        </View>
        {searching ? null : <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={size.iconSm} color={colors.text2} />}
      </Pressable>
      {expanded ? (
        <View style={styles.steps}>
          {steps.map((key, index) => (
            <View key={key} style={styles.step}>
              <Text style={styles.num}>{index + 1}</Text>
              <Text style={styles.stepText}>{t(key)}</Text>
            </View>
          ))}
          <Text style={styles.meta}>{t('suggestions.limit')}</Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.gap },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  icon: {
    width: size.buttonSm,
    height: size.buttonSm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.skriptYellow,
  },
  headText: { flex: 1 },
  title: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
  steps: { gap: space.tight * 2 },
  step: { flexDirection: 'row', gap: space.gap, alignItems: 'flex-start' },
  num: {
    width: size.iconSm,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize.fs13,
    color: colors.ink,
  },
  stepText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.fs13, lineHeight: fontSize.fs19, color: colors.ink },
});
