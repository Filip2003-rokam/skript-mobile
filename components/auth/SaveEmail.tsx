import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';
import { isValidEmail } from '../../lib/validation';
import { authErrorMessage, confirmEmailLink, getSession, sendEmailLink } from '../../lib/services/authService';

// Anonimni nalog veže mejl kodom. Posle toga isti user id drži kontakte i beleške.
export function SaveEmail() {
  const [anonymous, setAnonymous] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSession()
      .then((session) => setAnonymous(Boolean(session?.user.is_anonymous)))
      .catch(() => setAnonymous(false));
  }, []);

  if (!anonymous || done) {
    return done ? <Text style={styles.done}>{t('saveEmail.done')}</Text> : null;
  }

  async function send() {
    if (!isValidEmail(email)) {
      setFieldError(t('errors.emailInvalid'));
      return;
    }
    setBusy(true);
    setError(null);
    setFieldError(null);
    try {
      await sendEmailLink(email);
      setSent(true);
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await confirmEmailLink(email, code);
      setDone(true);
      setAnonymous(false);
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('saveEmail.title')}</Text>
      <Text style={styles.body}>{t('saveEmail.body')}</Text>
      <TextField
        label={t('fields.email')}
        value={email}
        onChangeText={setEmail}
        error={fieldError ?? undefined}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        editable={!sent}
      />
      {sent ? <TextField label={t('saveEmail.code')} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" /> : null}
      {sent ? <Text style={styles.sent}>{t('saveEmail.sent')}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        label={sent ? t('saveEmail.confirm') : t('saveEmail.send')}
        size="sm"
        loading={busy}
        onPress={() => void (sent ? confirm() : send())}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.gap,
    padding: space.card,
    borderRadius: radius.card,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  title: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  sent: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
  done: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
});
