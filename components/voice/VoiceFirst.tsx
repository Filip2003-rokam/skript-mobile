import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { VoiceNote } from './VoiceNote';
import { VoiceResult } from './VoiceResult';
import { colors, fontSize, fonts, size } from '../../constants/theme';
import type { ContactListItem } from '../../lib/services/contactService';
import type { VoiceDraft } from '../../lib/services/voiceNoteService';
import { t } from '../../lib/i18n';

type VoiceFirstProps = {
  draft: VoiceDraft | null;
  matches: ContactListItem[];
  saving: boolean;
  error: string | null;
  recordKey: number;
  autoRecord: boolean;
  eventId: string | null;
  onResult: (draft: VoiceDraft) => void;
  onSave: (draft: VoiceDraft) => void;
  onAddTo: (draft: VoiceDraft, contactId: string) => void;
  onEdit: () => void;
  onAgain: () => void;
  onType: () => void;
};

// Mikrofon na traci: ceo ekran je snimač. Tek posle snimka se vidi šta je rečeno i za koga, pa jedan dodir čuva kontakt.
export function VoiceFirst(props: VoiceFirstProps) {
  const { draft } = props;
  return (
    <Screen scroll>
      <View style={styles.top}>
        <Button variant="icon" accessibilityLabel={t('common.close')} onPress={() => router.back()}>
          <Feather name="x" size={size.iconMd} color={colors.ink} />
        </Button>
        <Text style={styles.title}>{draft ? t('voice.reviewTitle') : t('contact.voiceTitle')}</Text>
        <View style={styles.side} />
      </View>
      {draft ? (
        <VoiceResult
          draft={draft}
          matches={props.matches}
          busy={props.saving}
          error={props.error}
          onSave={() => props.onSave(draft)}
          onAddTo={(id) => props.onAddTo(draft, id)}
          onEdit={props.onEdit}
          onAgain={props.onAgain}
        />
      ) : (
        <>
          <VoiceNote key={props.recordKey} stage autoStart={props.autoRecord} eventId={props.eventId} onResult={props.onResult} />
          <Button label={t('contact.typeInstead')} variant="ghost" onPress={props.onType}>
            <Feather name="edit-3" size={size.iconSm} color={colors.ink} />
          </Button>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: fontSize.fs17, color: colors.ink },
  side: { width: size.buttonSm },
});
