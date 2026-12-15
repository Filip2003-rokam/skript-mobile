import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TextField } from '../ui/TextField';
import { VoiceNote } from '../voice/VoiceNote';
import { colors, fontSize, fonts, radius, size, space, trackingWide } from '../../constants/theme';
import { toDisplayDate } from '../../lib/contactDates';
import { noteWithTopic, type VoiceDraft } from '../../lib/services/voiceNoteService';
import { t } from '../../lib/i18n';

export type NoteSave = { note: string | null; followUpDate?: string | null; followUpDraft?: string | null };

type NoteCardProps = {
  note: string | null;
  eventId?: string | null;
  startRecording?: boolean;
  onSave: (value: NoteSave) => Promise<void>;
};

type Mode = 'view' | 'write' | 'record' | 'review';

// Jedno mesto za belešku: pregled, pisanje i snimanje, sa ispravkom pre čuvanja.
export function NoteCard({ note, eventId, startRecording = false, onSave }: NoteCardProps) {
  const [mode, setMode] = useState<Mode>(startRecording ? 'record' : 'view');
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<VoiceDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = note?.trim() ?? '';

  function write() {
    setText(current);
    setVoice(null);
    setError(null);
    setMode('write');
  }

  function fromVoice(result: VoiceDraft) {
    setVoice(result);
    setText(noteWithTopic(result.note, result.topic, current) ?? '');
    setError(null);
    setMode('review');
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const value: NoteSave = { note: text.trim() || null };
      // Datum i nacrt iz snimka upisuju se samo kad ih je glas doneo.
      if (voice?.followUpDate) value.followUpDate = voice.followUpDate;
      if (voice?.followUpDraft) value.followUpDraft = voice.followUpDraft;
      await onSave(value);
      setVoice(null);
      setMode('view');
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : t('voice.contactNotSaved'));
    } finally {
      setSaving(false);
    }
  }

  function cancel() {
    setVoice(null);
    setError(null);
    setMode('view');
  }

  const editing = mode === 'write' || mode === 'review';

  return (
    <Card variant="surface" style={styles.card}>
      <Text style={styles.kicker}>{t('contact.noteTitle')}</Text>
      {editing ? (
        <>
          <TextField
            label={t('fields.note')}
            hideLabel
            value={text}
            onChangeText={setText}
            multiline
            autoFocus={mode === 'write'}
            placeholder={t('contact.notePlaceholder')}
            style={styles.field}
          />
          {mode === 'review' ? <ReviewHints voice={voice} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.row}>
            <Button label={t('common.save')} size="sm" loading={saving} onPress={() => void save()} />
            <Button label={mode === 'review' ? t('contact.discard') : t('common.cancel')} size="sm" variant="ghost" disabled={saving} onPress={cancel} />
          </View>
        </>
      ) : (
        <>
          {current ? <Text style={styles.note}>{current}</Text> : <Text style={styles.empty}>{t('contact.notePlaceholder')}</Text>}
          {mode === 'record' ? (
            <View style={styles.record}>
              <VoiceNote autoStart eventId={eventId} label={t('contact.record')} onResult={fromVoice} />
              <Button label={t('common.cancel')} size="sm" variant="ghost" onPress={cancel} />
            </View>
          ) : (
            <View style={styles.row}>
              <Button label={t('contact.record')} size="sm" variant="secondary" onPress={() => setMode('record')}>
                <Feather name="mic" size={size.iconSm} color={colors.ink} />
              </Button>
              <Button label={current ? t('common.edit') : t('contact.write')} size="sm" variant="secondary" onPress={write}>
                <Feather name="edit-2" size={size.iconSm} color={colors.ink} />
              </Button>
            </View>
          )}
        </>
      )}
    </Card>
  );
}

function ReviewHints({ voice }: { voice: VoiceDraft | null }) {
  if (!voice) return null;
  const date = toDisplayDate(voice.followUpDate);
  return (
    <View style={styles.hints}>
      <Text style={styles.hint}>{t('contact.reviewHint')}</Text>
      {date ? <Text style={styles.hint}>{t('contact.suggestedDate', { date })}</Text> : null}
      {voice.followUpDraft ? <Text style={styles.hint}>{t('contact.draftIncluded')}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.gap },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  note: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
  empty: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.textMuted },
  field: { minHeight: size.field * 2.5, borderRadius: radius.control, textAlignVertical: 'top', paddingTop: space.gap },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
  record: { gap: space.tight * 2 },
  hints: { gap: space.tight, padding: space.gap, borderRadius: radius.control, backgroundColor: colors.skriptYellowSoft },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.ink },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
});
