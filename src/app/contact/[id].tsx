import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ContactFacts } from '../../../components/contact/ContactFacts';
import { FollowUpCard } from '../../../components/contact/FollowUpCard';
import { NoteCard, type NoteSave } from '../../../components/contact/NoteCard';
import { ReminderCard } from '../../../components/contact/ReminderCard';
import { ContactEditModal } from '../../../components/ContactEditModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Screen } from '../../../components/ui/Screen';
import { leaveScreen, ScreenHeader } from '../../../components/ui/ScreenHeader';
import { ErrorState, InlineError, LoadingState } from '../../../components/ui/State';
import { colors, fontSize, fonts, size, space } from '../../../constants/theme';
import { authErrorMessage } from '../../../lib/services/authService';
import { deleteContact, getContact, updateContact, type Contact, type ContactWrite } from '../../../lib/services/contactService';
import { saveToPhoneContacts } from '../../../lib/services/deviceService';
import { t } from '../../../lib/i18n';

export default function ContactScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const contactId = typeof id === 'string' ? id : '';
  const [contact, setContact] = useState<Contact | null>(null);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setContact(null);
    setReady(false);
    setMissing(false);
    setError(null);
  }, [contactId]);

  const load = useCallback(() => {
    let active = true;
    getContact(contactId)
      .then((row) => {
        if (!active) return;
        setContact(row);
        setMissing(!row);
        setError(null);
      })
      .catch((cause) => {
        if (active) setError(authErrorMessage(cause));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [contactId, attempt]);

  useFocusEffect(load);

  async function save(data: ContactWrite) {
    setSaving(true);
    setFormError(null);
    try {
      await updateContact(contactId, data);
      setContact(await getContact(contactId));
      setEditing(false);
      setNotice(t('common.edited'));
    } catch (cause) {
      setFormError(authErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function patch(value: Partial<ContactWrite>) {
    try {
      await updateContact(contactId, value);
      setContact(await getContact(contactId));
    } catch (cause) {
      throw new Error(authErrorMessage(cause));
    }
  }

  async function toggleSent(done: boolean) {
    setError(null);
    try {
      await updateContact(contactId, { followUpDone: done });
      setContact((current) => (current ? { ...current, followUpDone: done } : current));
    } catch (cause) {
      setError(authErrorMessage(cause));
    }
  }

  async function saveToPhone() {
    if (!contact) return;
    setNotice(null);
    try {
      const saved = await saveToPhoneContacts({
        fullName: contact.fullName,
        company: contact.company,
        role: contact.jobTitle,
        email: contact.email,
        phone: contact.phone,
        linkedin: contact.linkedinUrl,
        note: contact.eventName ? t('device.metAt', { event: contact.eventName }) : null,
      });
      if (saved) setNotice(t('device.contactSaved'));
    } catch {
      setError(t('device.contactFailed'));
    }
  }

  function confirmDelete() {
    Alert.alert(t('contact.deleteTitle'), t('contact.deleteBody'), [
      { text: t('common.notNow'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteContact(contactId)
            .then(() => router.replace({ pathname: '/people', params: { notice: 'deleted' } }))
            .catch((cause) => setError(authErrorMessage(cause)));
        },
      },
    ]);
  }

  if (!ready && !contact) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('tabs.people')} />
        <LoadingState />
      </Screen>
    );
  }
  if (error && !contact) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('tabs.people')} />
        <ErrorState text={error} onRetry={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }
  if (missing || !contact) {
    return (
      <Screen>
        <ScreenHeader variant="stack" title={t('tabs.people')} />
        <EmptyState
          icon={<Feather name="user" size={size.iconMd} color={colors.ink} />}
          text={t('contact.notFound')}
          action={t('common.back')}
          onAction={leaveScreen}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ScreenHeader variant="stack" title={contact.fullName} />
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <ContactFacts contact={contact} />
      <NoteCard note={contact.note} onSave={(value: NoteSave) => patch(value)} />
      <FollowUpCard
        note={contact.note}
        draft={contact.followUpDraft}
        name={contact.fullName}
        company={contact.company}
        eventName={contact.eventName}
        email={contact.email}
        done={contact.followUpDone}
        onDraft={(followUpDraft) => patch({ followUpDraft })}
        onDone={toggleSent}
      />
      <ReminderCard name={contact.fullName} date={contact.followUpDate} done={contact.followUpDone} onPick={(followUpDate) => patch({ followUpDate })} />
      {error ? <InlineError text={error} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      <View style={styles.actions}>
        <Button label={t('device.saveContact')} size="sm" variant="ghost" onPress={() => void saveToPhone()}>
          <Feather name="user-plus" size={size.iconSm} color={colors.ink} />
        </Button>
        <Button label={t('common.edit')} size="sm" variant="ghost" onPress={() => setEditing(true)} />
        <Button label={t('common.delete')} size="sm" variant="ghost" onPress={confirmDelete} />
      </View>
      {editing ? (
        <ContactEditModal contact={contact} saving={saving} error={formError} onClose={() => setEditing(false)} onSubmit={(data) => void save(data)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.tight },
});
