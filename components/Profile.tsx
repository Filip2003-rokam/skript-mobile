import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { colors, fontSize, fonts, size, space, trackingTight } from '../constants/theme';
import { useCurrentEvent } from '../lib/currentEvent';
import { authErrorMessage, signOut } from '../lib/services/authService';
import { getEventBySlug } from '../lib/services/eventService';
import { guestMatchingOn } from '../lib/web/eventFeatures';
import { getMyEventProfile } from '../lib/services/attendeeService';
import { getMyProfile, updateMyProfile, type MyProfile } from '../lib/services/profileService';
import { SaveEmail } from './auth/SaveEmail';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Screen } from './ui/Screen';
import { SkriptMark } from './ui/SkriptMark';
import { ErrorState, InlineError, LoadingState } from './ui/State';
import { ReminderSetting } from './profile/ReminderSetting';
import { EditProfile } from './profile/EditProfile';
import { t } from '../lib/i18n';
import { LanguageSetting } from './profile/LanguageSetting';
import { roleLabel } from './people/personBits';

// Podešavanja (zupčanik na Moj Skript): nalog, profil za trenutni event, podsetnik, jezik, odjava.
// Eventi su u tabu Eventi, kontakti u tabu Ljudi.
export function Profile() {
  const { slug } = useCurrentEvent();
  const [account, setAccount] = useState<MyProfile | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [matchingOn, setMatchingOn] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMyProfile()
        .then((profile) => {
          if (!active) return;
          setAccount(profile);
          setError(null);
        })
        .catch((cause) => {
          if (active) setError(authErrorMessage(cause));
        })
        .finally(() => {
          if (!active) return;
          setReady(true);
          setVersion((value) => value + 1);
        });
      return () => {
        active = false;
      };
    }, [attempt]),
  );

  useEffect(() => {
    if (!slug) {
      setNetwork(null);
      setMatchingOn(false);
      setNetworkError(null);
      return;
    }
    let active = true;
    getEventBySlug(slug)
      .then(async (event) => {
        if (!active) return null;
        const on = event ? guestMatchingOn(event.features, event.access_mode) : false;
        setMatchingOn(on);
        return on && event ? getMyEventProfile(event.id) : null;
      })
      .then((profile) => {
        if (!active) return;
        const line = [roleLabel(profile?.role ?? null), profile?.company].filter(Boolean).join(' · ');
        setNetwork(line);
        setNetworkError(null);
      })
      .catch((cause) => {
        if (active) setNetworkError(authErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, [slug, version]);

  async function save(fullName: string, phone: string, linkedinUrl: string) {
    setSaving(true);
    setEditError(null);
    try {
      await updateMyProfile({ fullName, phone, linkedinUrl });
      setAccount(await getMyProfile());
      setEditing(false);
      setMessage(t('common.saved'));
    } catch (cause) {
      setEditError(authErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function leave() {
    setLeaving(true);
    setError(null);
    try {
      await signOut();
    } catch (cause) {
      setError(authErrorMessage(cause));
      setLeaving(false);
    }
  }

  if (!ready && !account) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (error && !account) {
    return (
      <Screen>
        <ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }

  const name = account?.fullName?.trim() || t('profile.noName');

  return (
    <Screen scroll>
      <View style={styles.top}>
        <Button variant="icon" accessibilityLabel={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Feather name="chevron-left" size={size.iconMd} color={colors.ink} />
        </Button>
        <Text accessibilityRole="header" style={styles.title}>{t('mySkript.settings')}</Text>
      </View>
      <SaveEmail />
      {message ? <Text style={styles.notice}>{message}</Text> : null}
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      <View style={styles.header}>
        <Avatar name={name} size={size.avatarLg} source={account?.avatarUrl} />
        <View style={styles.identity}>
          <Text style={styles.name}>{name}</Text>
          {account?.email ? <Text style={styles.email}>{account.email}</Text> : null}
        </View>
      </View>
      <View style={styles.actions}>
        <Button label={t('profile.edit')} variant="secondary" onPress={() => setEditing(true)}>
          <Feather name="edit-2" size={size.iconSm} color={colors.ink} />
        </Button>
      </View>
      {matchingOn ? (
        <View style={styles.block}>
          <Text style={styles.section}>{t('profile.networking')}</Text>
          <Text style={styles.meta}>{network || t('profile.noEventProfile')}</Text>
          {networkError ? <InlineError text={networkError} /> : null}
          {slug ? (
            <Button label={t('profile.editSteps')} size="sm" variant="secondary" onPress={() => router.push({ pathname: '/event/[slug]/profile', params: { slug } })} style={styles.update} />
          ) : null}
        </View>
      ) : null}
      <View style={styles.block}>
        <Text style={styles.section}>{t('profile.reminder')}</Text>
        <ReminderSetting />
      </View>
      <View style={styles.block}>
        <Text style={styles.section}>{t('language.title')}</Text>
        <LanguageSetting />
      </View>
      <Button label={t('profile.signOut')} variant="ghost" loading={leaving} onPress={() => void leave()}>
        <Feather name="log-out" size={size.iconSm} color={colors.ink} />
      </Button>
      <View style={styles.sign}>
        <Text style={styles.by}>by</Text>
        <SkriptMark size={fontSize.fs12} />
      </View>
      {account && editing ? (
        <EditProfile profile={account} open={editing} saving={saving} error={editError} onClose={() => setEditing(false)} onSave={(fullName, phone, linkedin) => void save(fullName, phone, linkedin)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2, paddingTop: space.gap },
  title: { flex: 1, fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  notice: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.card },
  identity: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink },
  email: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
  block: { gap: space.tight * 2 },
  section: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  update: { alignSelf: 'flex-start', height: size.emptyIcon },
  sign: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: space.tight },
  by: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
});
