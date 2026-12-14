import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Button } from '../../../../components/ui/Button';
import { Chip } from '../../../../components/ui/Chip';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { Screen } from '../../../../components/ui/Screen';
import { leaveScreen, ScreenHeader } from '../../../../components/ui/ScreenHeader';
import { ErrorState, InlineError, LoadingState } from '../../../../components/ui/State';
import { TextField } from '../../../../components/ui/TextField';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { getMyRating, saveMyRating } from '../../../../lib/services/ratingService';
import { getSessionRow, type SessionRow } from '../../../../lib/services/sessionService';
import { t } from '../../../../lib/i18n';

const scale = [1, 2, 3, 4, 5];

// Otvara se iz kartice predavanja i iz podsetnika koji stiže kad predavanje završi.
export default function RateSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionId = typeof id === 'string' ? id : '';
  const [session, setSession] = useState<SessionRow | null>(null);
  const [missing, setMissing] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    Promise.all([getSessionRow(sessionId), getMyRating(sessionId)])
      .then(([row, mine]) => {
        if (!active) return;
        setSession(row);
        setMissing(!row);
        setStars(mine?.stars ?? 0);
        setComment(mine?.comment ?? '');
      })
      .catch((cause) => {
        if (active) setLoadError(authErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, [sessionId, attempt]);

  async function save() {
    if (stars === 0) {
      setError(t('rating.pickStars'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveMyRating(sessionId, stars, comment);
      setDone(true);
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  if (loadError && !session) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('rating.title')} />
        <ErrorState text={loadError} onRetry={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }
  if (missing) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('rating.title')} />
        <EmptyState icon={<Feather name="calendar" size={size.iconMd} color={colors.ink} />} text={t('rating.missing')} action={t('common.back')} onAction={leaveScreen} />
      </Screen>
    );
  }
  if (!session) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('rating.title')} />
        <LoadingState />
      </Screen>
    );
  }
  if (done) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('rating.title')} />
        <EmptyState icon={<Feather name="check" size={size.iconMd} color={colors.ink} />} text={t('rating.thanks')} action={t('common.back')} onAction={leaveScreen} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ScreenHeader variant="stack" title={t('rating.title')} />
      <Text style={styles.title}>{session.title}</Text>
      {session.speakers.length > 0 ? <Text style={styles.meta}>{session.speakers.join(', ')}</Text> : null}
      <View style={styles.stars}>
        {scale.map((value) => (
          <Chip
            key={value}
            label={String(value)}
            selected={value <= stars}
            icon={<Feather name="star" size={size.iconSm} color={colors.ink} />}
            onPress={() => setStars(value)}
          />
        ))}
      </View>
      <TextField label={t('rating.comment')} value={comment} onChangeText={setComment} multiline maxLength={500} placeholder={t('rating.commentHint')} />
      <Text style={styles.meta}>{t('rating.private')}</Text>
      {error ? <InlineError text={error} /> : null}
      <Button label={t('rating.save')} loading={saving} onPress={() => void save()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  stars: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
});
