import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ContactForm } from '../../../components/ContactForm';
import { Button } from '../../../components/ui/Button';
import { Screen } from '../../../components/ui/Screen';
import { ErrorState, LoadingState } from '../../../components/ui/State';
import { VoiceNote } from '../../../components/voice/VoiceNote';
import { VoiceResult } from '../../../components/voice/VoiceResult';
import { VoiceFirst } from '../../../components/voice/VoiceFirst';
import { similarContacts } from '../../../lib/contactMatch';
import { colors, fontSize, fonts, space } from '../../../constants/theme';
import { useCurrentEvent } from '../../../lib/currentEvent';
import { authErrorMessage } from '../../../lib/services/authService';
import { addVoiceToContact, createContact, createContactFromVoice, listContacts, type Contact, type ContactListItem, type ContactWrite } from '../../../lib/services/contactService';
import { getEventBySlug } from '../../../lib/services/eventService';
import { noteWithTopic, type VoiceDraft } from '../../../lib/services/voiceNoteService';
import { t } from '../../../lib/i18n';

// Mikrofon na traci otvara ovaj ekran sa ?voice=1: snimanje kreće odmah, a forma se otvara samo za izmenu.
export default function NewContactScreen() {
  const { slug } = useCurrentEvent();
  const { voice } = useLocalSearchParams<{ voice?: string }>();
  const voiceFirst = voice === '1';
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [matches, setMatches] = useState<ContactListItem[]>([]);
  const [recordKey, setRecordKey] = useState(0);
  const [showForm, setShowForm] = useState(!voiceFirst);
  // Snimanje kreće samo pri otvaranju sa mikrofona i na „Snimi ponovo“, ne posle Izmeni.
  const [autoRecord, setAutoRecord] = useState(voiceFirst);
  const [eventId, setEventId] = useState<string | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(Boolean(slug));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [seed, setSeed] = useState<Partial<Contact> | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setEventId(null);
      setLoadError(null);
      setLoadingEvent(false);
      return;
    }
    let active = true;
    setLoadingEvent(true);
    setLoadError(null);
    getEventBySlug(slug)
      .then((event) => {
        if (!active) return;
        if (!event) {
          setEventId(null);
          setLoadError(t('errors.eventMissingScan'));
          return;
        }
        setEventId(event.id);
      })
      .catch((cause) => {
        if (active) setLoadError(authErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoadingEvent(false);
      });
    return () => {
      active = false;
    };
  }, [slug, attempt]);

  function onVoice(result: VoiceDraft) {
    setAutoRecord(false);
    setDraft(result);
    setError(null);
    setMatches([]);
    // Ako ime liči na nekog koga već imaš, nudi se beleška na tom kontaktu umesto duplikata.
    listContacts()
      .then((list) => setMatches(similarContacts(result.fullName, list, eventId)))
      .catch(() => setMatches([]));
  }

  function edit() {
    if (!draft) return;
    setVoiceNotice(draft.fullName ? t('voice.filled') : t('voice.filledNoName'));
    setSeed({
      fullName: draft.fullName,
      jobTitle: draft.jobTitle || null,
      company: draft.company || null,
      email: draft.email || null,
      phone: draft.phone || null,
      note: noteWithTopic(draft.note, draft.topic),
      followUpDate: draft.followUpDate,
      followUpDraft: draft.followUpDraft,
    });
    setFormKey((value) => value + 1);
    setDraft(null);
    setShowForm(true);
  }

  function again() {
    setDraft(null);
    setMatches([]);
    setError(null);
    setAutoRecord(true);
    setRecordKey((value) => value + 1);
  }

  async function run(action: () => Promise<string>) {
    setSaving(true);
    setError(null);
    try {
      const id = await action();
      router.replace({ pathname: '/contact/[id]', params: { id } });
    } catch (cause) {
      setError(authErrorMessage(cause));
      setSaving(false);
    }
  }

  const saveDraft = (value: VoiceDraft) => run(() => createContactFromVoice(value, eventId));
  const addTo = (value: VoiceDraft, id: string) => run(() => addVoiceToContact(id, value).then(() => id));

  async function save(data: ContactWrite) {
    setSaving(true);
    setError(null);
    try {
      await createContact({ ...data, eventId });
      router.replace({ pathname: '/people', params: { notice: 'saved' } });
    } catch (cause) {
      setError(authErrorMessage(cause));
      setSaving(false);
    }
  }

  if (loadingEvent && !eventId) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (loadError && !eventId) {
    return (
      <Screen>
        <Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />
        <ErrorState text={loadError} onRetry={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }

  // Sa mikrofona: ceo ekran je snimač. Tek posle snimka se vidi šta je rečeno i za koga, pa jedan dodir čuva kontakt.
  if (voiceFirst && !showForm) {
    return (
      <VoiceFirst
        draft={draft}
        matches={matches}
        saving={saving}
        error={error}
        recordKey={recordKey}
        autoRecord={autoRecord}
        onResult={onVoice}
        eventId={eventId}
        onSave={(value) => void saveDraft(value)}
        onAddTo={(value, id) => void addTo(value, id)}
        onEdit={edit}
        onAgain={again}
        onType={() => setShowForm(true)}
      />
    );
  }

  return (
    <Screen scroll>
      <Button label={t('common.back')} variant="ghost" onPress={() => router.back()} />
      <Text style={styles.title}>{t('contact.voiceTitle')}</Text>
      <Text style={styles.lead}>{t('contact.voiceLead')}</Text>
      {draft ? (
        <VoiceResult
          draft={draft}
          matches={matches}
          busy={saving}
          error={error}
          onSave={() => void saveDraft(draft)}
          onAddTo={(id) => void addTo(draft, id)}
          onEdit={edit}
          onAgain={again}
        />
      ) : (
        <VoiceNote key={recordKey} autoStart={autoRecord} onResult={onVoice} />
      )}
      {voiceNotice && showForm ? <Text style={styles.lead}>{voiceNotice}</Text> : null}
      {showForm && !draft ? (
        <>
          <Text style={styles.or}>{t('contact.orType')}</Text>
          <ContactForm key={formKey} contact={seed} saving={saving} error={error} onSubmit={(data) => void save(data)} />
        </>
      ) : draft ? null : (
        <Button label={t('contact.orType')} variant="ghost" onPress={() => setShowForm(true)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs22,
    color: colors.ink,
  },
  lead: {
    fontFamily: fonts.regular,
    fontSize: fontSize.fs15,
    color: colors.text2,
  },
  or: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs13,
    color: colors.ink,
    marginTop: space.gap,
  },
});
