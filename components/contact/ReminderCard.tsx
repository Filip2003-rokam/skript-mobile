import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { colors, fontSize, fonts, radius, size, space, trackingWide } from '../../constants/theme';
import { formatDateToIso, parseIsoDate } from '../../lib/contactDates';
import { remindersEnabled } from '../../lib/services/reminderService';
import { appLocale, t } from '../../lib/i18n';

type ReminderCardProps = {
  name: string;
  date: string | null;
  done: boolean;
  onPick: (date: string | null) => Promise<void>;
};

function daysFromToday(days: number) {
  const now = new Date();
  return formatDateToIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}

// Kad da se javiš: datum se bira jednim dodirom, a telefon zakaže podsetnik u 9:00.
export function ReminderCard({ name, date, done, onPick }: ReminderCardProps) {
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const day = date ? parseIsoDate(date) : null;
  const today = new Date();
  const overdue = Boolean(day && day < new Date(today.getFullYear(), today.getMonth(), today.getDate()));
  const choices = [
    { label: t('reminder.tomorrow'), value: daysFromToday(1) },
    { label: t('reminder.in3'), value: daysFromToday(3) },
    { label: t('reminder.inWeek'), value: daysFromToday(7) },
  ];

  useEffect(() => {
    remindersEnabled()
      .then(setEnabled)
      .catch(() => setEnabled(true));
  }, []);

  async function pick(value: string | null) {
    setBusy(true);
    setError(null);
    try {
      await onPick(value);
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : t('reminder.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card variant="surface" style={styles.card}>
      <View style={styles.kickerRow}>
        <Feather name="bell" size={size.iconSm} color={colors.text2} />
        <Text style={styles.kicker}>{t('reminder.cardTitle')}</Text>
      </View>
      {day ? (
        <View style={styles.when}>
          <View style={styles.tile}>
            <Text style={styles.month}>{day.toLocaleDateString(appLocale(), { month: 'short' })}</Text>
            <Text style={styles.dayNumber}>{day.getDate()}</Text>
          </View>
          <View style={styles.whenText}>
            <Text style={styles.title}>{t('reminder.callTo', { name })}</Text>
            <Text style={styles.meta}>
              {done ? t('reminder.doneHint') : overdue ? t('reminder.overdue') : t('reminder.at9', { day: day.toLocaleDateString(appLocale(), { weekday: 'long' }) })}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={styles.meta}>{t('reminder.none')}</Text>
      )}
      <View style={styles.row}>
        {choices.map((choice) => (
          <Chip key={choice.label} label={choice.label} selected={date === choice.value} disabled={busy} onPress={() => void pick(choice.value)} />
        ))}
        <Chip label={t('reminder.off')} selected={!date} disabled={busy || !date} onPress={() => void pick(null)} />
      </View>
      {!enabled && date && !done ? (
        <View style={styles.offRow}>
          <Text style={styles.offText}>{t('reminder.disabledHint')}</Text>
          <Button label={t('reminder.openProfile')} size="sm" variant="ghost" onPress={() => router.push('/settings')} />
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.gap },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  when: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  tile: {
    width: size.buttonLg,
    height: size.buttonLg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    backgroundColor: colors.skriptYellow,
  },
  month: { fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.ink, textTransform: 'uppercase' },
  dayNumber: { fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.ink },
  whenText: { flex: 1, minWidth: space.none, gap: space.tight },
  title: { fontFamily: fonts.bold, fontSize: fontSize.fs17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
  offRow: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2 },
  offText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
});
