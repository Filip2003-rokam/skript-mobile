import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { ScreenHeader } from '../ui/ScreenHeader';
import { VoiceNote } from './VoiceNote';
import { VoiceResult } from './VoiceResult';
import { colors, size } from '../../constants/theme';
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
      <ScreenHeader variant="stack" title={draft ? t('voice.reviewTitle') : t('contact.voiceTitle')} />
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
