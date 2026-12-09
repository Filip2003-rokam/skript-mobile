import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { colors, fontSize, fonts, radius, size, space, trackingWide } from '../../constants/theme';
import { toDisplayDate } from '../../lib/contactDates';
import type { ContactListItem } from '../../lib/services/contactService';
import type { VoiceDraft } from '../../lib/services/voiceNoteService';
import { t } from '../../lib/i18n';

type VoiceResultProps = {
  draft: VoiceDraft;
  /** Postojeći kontakti čije ime liči na izgovoreno. */
  matches: ContactListItem[];
  busy: boolean;
  error: string | null;
  onSave: () => void;
  onAddTo: (contactId: string) => void;
  onEdit: () => void;
  onAgain: () => void;
};

// Šta je glas doneo, pre čuvanja: jedan dodir čuva kontakt, a forma se otvara samo za izmenu.
export function VoiceResult({ draft, matches, busy, error, onSave, onAddTo, onEdit, onAgain }: VoiceResultProps) {
  const name = draft.fullName.trim();
  const work = [draft.jobTitle, draft.company].map((part) => part.trim()).filter(Boolean).join(' · ');
  const reach = [draft.email, draft.phone].map((part) => part.trim()).filter(Boolean).join(' · ');
  const date = toDisplayDate(draft.followUpDate);

  return (
    <Card variant="surface" style={styles.card}>
      <Text style={styles.kicker}>{t('voice.whoLabel')}</Text>
      {name ? <Text style={styles.name}>{name}</Text> : <Text style={styles.missing}>{t('voice.noName')}</Text>}
      {work ? <Text style={styles.meta}>{work}</Text> : null}
      {reach ? <Text style={styles.meta}>{reach}</Text> : null}
      {draft.note.trim() ? (
        <View style={styles.said}>
          <Text style={styles.kicker}>{t('voice.whatLabel')}</Text>
          <Text style={styles.note}>{draft.note.trim()}</Text>
        </View>
      ) : null}
      {draft.topic.trim() ? <Text style={styles.meta}>{`${t('voice.topicPrefix')}: ${draft.topic.trim()}`}</Text> : null}
      {date ? <Text style={styles.meta}>{t('voice.followUpOn', { date })}</Text> : null}

      {matches.length > 0 ? (
        <View style={styles.known}>
          <Text style={styles.hint}>{t('voice.maybeKnown')}</Text>
          {matches.map((contact) => (
            <Button key={contact.id} label={t('voice.addTo', { name: contact.fullName })} size="sm" variant="secondary" disabled={busy} onPress={() => onAddTo(contact.id)}>
              <Feather name="user-check" size={size.iconSm} color={colors.ink} />
            </Button>
          ))}
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.row}>
        {name ? (
          <Button label={matches.length > 0 ? t('voice.saveNew') : t('voice.saveContact')} size="sm" loading={busy} onPress={onSave}>
            <Feather name="user-plus" size={size.iconSm} color={colors.onInk} />
          </Button>
        ) : null}
        <Button label={t('common.edit')} size="sm" variant={name ? 'secondary' : 'primary'} disabled={busy} onPress={onEdit} />
        <Button label={t('voice.again')} size="sm" variant="ghost" disabled={busy} onPress={onAgain}>
          <Feather name="mic" size={size.iconSm} color={colors.ink} />
        </Button>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.tight * 2 },
  said: { gap: space.tight, marginTop: space.gap },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  name: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink },
  missing: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  note: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
  known: { gap: space.tight * 2, padding: space.gap, borderRadius: radius.control, backgroundColor: colors.skriptYellowSoft, alignItems: 'flex-start' },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2, marginTop: space.tight },
  error: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.destructive },
});
