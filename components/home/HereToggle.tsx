import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Chip } from '../ui/Chip';
import { colors, fontSize, fonts, size, space } from '../../constants/theme';
import { getMyInRoom, setMyInRoom } from '../../lib/services/attendeeService';
import { t } from '../../lib/i18n';

// Prekidač „Ovde sam“ na početnoj, samo dok event traje. Upisuje event_attendees.in_room za svoj red.
export function HereToggle({ eventId }: { eventId: string }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMyInRoom(eventId)
      .then((value) => {
        if (active) setOn(value);
      })
      // Bez podatka se prekidač ne prikazuje; ostatak početne radi.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [eventId]);

  if (on === null) return null;

  async function toggle() {
    const next = !on;
    setSaving(true);
    setError(null);
    setOn(next);
    try {
      await setMyInRoom(eventId, next);
    } catch {
      setOn(!next);
      setError(t('home.hereFailed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Chip
        label={t('home.here')}
        selected={on}
        disabled={saving}
        icon={<Feather name={on ? 'check' : 'map-pin'} size={size.iconSm} color={colors.ink} />}
        onPress={() => void toggle()}
      />
      <Text style={[styles.hint, error ? styles.error : null]}>{error ?? (on ? t('home.hereOn') : t('home.hereOff'))}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.tight },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2, textAlign: 'center' },
  error: { color: colors.destructive },
});
