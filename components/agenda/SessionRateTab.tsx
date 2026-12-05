import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { colors, fontSize, fonts, size, space } from '../../constants/theme';
import { getMyRating, saveMyRating } from '../../lib/services/ratingService';
import { authErrorMessage } from '../../lib/services/authService';
import { t } from '../../lib/i18n';

// Ocena u panelu, kao u demou: pet zvezdica, komentar po želji, jedan dodir čuva. Ocenu vidi samo organizator.
export function SessionRateTab({ sessionId }: { sessionId: string }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMyRating(sessionId)
      .then((mine) => {
        if (!active || !mine) return;
        setStars(mine.stars);
        setComment(mine.comment ?? '');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [sessionId]);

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

  return (
    <View style={styles.wrap}>
      <Text style={styles.question}>{t('rating.title')}</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`${value}/5`}
            hitSlop={space.tight}
            onPress={() => {
              setStars(value);
              setDone(false);
            }}
          >
            <Ionicons name={value <= stars ? 'star' : 'star-outline'} size={size.iconMd * 1.6} color={value <= stars ? colors.ink : colors.text3} />
          </Pressable>
        ))}
      </View>
      <TextField label={t('rating.comment')} hideLabel value={comment} onChangeText={(text) => { setComment(text); setDone(false); }} multiline maxLength={500} placeholder={t('rating.commentHint')} />
      <Text style={styles.meta}>{t('rating.private')}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {done ? <Text style={styles.done}>{t('rating.thanks')}</Text> : <Button label={t('rating.save')} loading={saving} onPress={() => void save()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.gap },
  question: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.text2 },
  stars: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.gap },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
  done: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink, textAlign: 'center' },
});
