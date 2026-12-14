import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '../../../../components/ui/Button';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { TextField } from '../../../../components/ui/TextField';
import { InlineError, LoadingState } from '../../../../components/ui/State';
import { colors, fontSize, fonts, size, space } from '../../../../constants/theme';
import { useCurrentEvent } from '../../../../lib/currentEvent';
import { eventHref } from '../../../../lib/eventRoutes';
import { t } from '../../../../lib/i18n';
import { authErrorMessage } from '../../../../lib/services/authService';
import { enterWithName } from '../../../../lib/services/entryService';
import { getEventBySlug } from '../../../../lib/services/eventService';

// Drugi ekran ulaza: samo ime, pa početna eventa.
export default function EventNameScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const code = typeof slug === 'string' ? slug : '';
  const { setSlug } = useCurrentEvent();
  const [eventId, setEventId] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getEventBySlug(code)
      .then((row) => {
        if (!active) return;
        if (!row) setMissing(true);
        else setEventId(row.id);
      })
      .catch((cause) => {
        if (active) setError(authErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, [code]);

  async function go() {
    if (!eventId) return;
    if (!name.trim()) {
      setError(t('entry.nameRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await enterWithName(eventId, name);
      await setSlug(code);
      router.replace(eventHref(code));
    } catch (cause) {
      setError(authErrorMessage(cause));
      setSaving(false);
    }
  }

  if (!eventId && !missing && !error) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (!eventId) {
    return (
      <Screen>
        <EmptyState
          icon={<Feather name={missing ? 'camera' : 'alert-circle'} size={size.iconMd} color={colors.ink} />}
          text={missing ? t('errors.eventMissingCode') : error ?? t('errors.eventOpen')}
          action={t('common.back')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.form}>
        <Text accessibilityRole="header" style={styles.title}>{t('entry.nameTitle')}</Text>
        <Text style={styles.hint}>{t('entry.nameHint')}</Text>
        <TextField label={t('fields.name')} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
        {error ? <InlineError text={error} /> : null}
        <Button label={t('entry.goIn')} size="lg" loading={saving} onPress={() => void go()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.gap, paddingTop: space.edge },
  title: { fontFamily: fonts.display, fontSize: fontSize.fs30, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs15, color: colors.text2 },
});
