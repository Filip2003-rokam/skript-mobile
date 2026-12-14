import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '../../../../components/ui/Button';
import { Screen } from '../../../../components/ui/Screen';
import { ErrorState, InlineError, LoadingState } from '../../../../components/ui/State';
import { SessionNoteCard } from '../../../../components/notes/SessionNoteCard';
import { VoiceNote } from '../../../../components/voice/VoiceNote';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../../../constants/theme';
import { authErrorMessage } from '../../../../lib/services/authService';
import { saveSessionNote } from '../../../../lib/services/sessionNoteService';
import { getSessionRow, type SessionRow } from '../../../../lib/services/sessionService';
import { transcribeSessionNote, type SessionNoteDraft } from '../../../../lib/services/voiceNoteService';
import { t } from '../../../../lib/i18n';

// Moja beleška sa predavanja: snimanje kreće odmah, AI sredi sažetak i do tri stavke, pa jedan dodir čuva.
// Otvara se sa kartice predavanja i sa mikrofona na traci dok predavanje traje.
export default function SessionNoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionId = typeof id === 'string' ? id : '';
  const [session, setSession] = useState<SessionRow | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<SessionNoteDraft | null>(null);
  const [recordKey, setRecordKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getSessionRow(sessionId)
      .then((row) => {
        if (!active) return;
        setSession(row);
        setLoadError(null);
      })
      .catch((cause) => {
        if (active) setLoadError(authErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, [sessionId, attempt]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function save(value: SessionNoteDraft) {
    setSaving(true);
    setError(null);
    try {
      await saveSessionNote(sessionId, value);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (cause) {
      setError(authErrorMessage(cause));
      setSaving(false);
    }
  }

  if (loadError && session === undefined) {
    return (
      <Screen>
        <ErrorState text={loadError} onRetry={() => setAttempt((value) => value + 1)} />
      </Screen>
    );
  }

  if (session === undefined) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={styles.top}>
        <Button variant="icon" accessibilityLabel={t('common.back')} onPress={close}>
          <Feather name="chevron-left" size={size.iconMd} color={colors.ink} />
        </Button>
        <Text accessibilityRole="header" style={styles.title}>{t('sessionNote.title')}</Text>
      </View>
      {session ? <Text style={styles.session}>{session.title}</Text> : <InlineError text={t('sessionNote.missing')} />}
      {session && !draft ? (
        <>
          <Text style={styles.lead}>{t('sessionNote.lead')}</Text>
          <VoiceNote<SessionNoteDraft>
            key={recordKey}
            autoStart
            label={t('sessionNote.open')}
            process={(audio, mime) => transcribeSessionNote(audio, mime, session.title)}
            onResult={setDraft}
          />
        </>
      ) : null}
      {session && draft ? (
        <>
          <SessionNoteCard summary={draft.summary} takeaways={draft.takeaways} />
          {error ? <InlineError text={error} /> : null}
          <View style={styles.row}>
            <Button label={t('sessionNote.save')} size="sm" loading={saving} onPress={() => void save(draft)}>
              <Feather name="check" size={size.iconSm} color={colors.onInk} />
            </Button>
            <Button
              label={t('voice.again')}
              size="sm"
              variant="ghost"
              disabled={saving}
              onPress={() => {
                setDraft(null);
                setError(null);
                setRecordKey((value) => value + 1);
              }}
            >
              <Feather name="mic" size={size.iconSm} color={colors.ink} />
            </Button>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.tight * 2, paddingTop: space.gap },
  title: { flex: 1, fontFamily: fonts.display, fontSize: fontSize.fs22, color: colors.ink, letterSpacing: fontSize.fs22 * trackingTight },
  session: { fontFamily: fonts.semibold, fontSize: fontSize.fs17, color: colors.ink },
  lead: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
});
