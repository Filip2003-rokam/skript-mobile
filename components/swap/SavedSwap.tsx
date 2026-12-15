import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { NoteCard, type NoteSave } from '../contact/NoteCard';
import { colors, fontSize, fonts, size, space, trackingTight } from '../../constants/theme';
import type { Contact } from '../../lib/services/contactService';
import { t } from '../../lib/i18n';

type SavedSwapProps = {
  contact: Contact;
  onLater: () => void;
  onSave: (value: NoteSave) => Promise<void>;
};

export function SavedSwap({ contact, onLater, onSave }: SavedSwapProps) {
  const [offer, setOffer] = useState(true);
  const role = [contact.jobTitle, contact.company].filter(Boolean).join(' · ');
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{t('request.savedToContacts')}</Text>
      <Card variant="surface" style={styles.person}>
        <Avatar name={contact.fullName} size={size.buttonSm} />
        <View style={styles.identity}>
          <Text numberOfLines={1} style={styles.name}>{contact.fullName}</Text>
          {role ? <Text numberOfLines={1} style={styles.role}>{role}</Text> : null}
        </View>
        <Feather name="check" size={size.iconMd} color={colors.ink} />
      </Card>
      {offer ? (
        <>
          <Text style={styles.body}>{t('swap.voicePrompt')}</Text>
          <Button label={t('voice.record')} onPress={() => setOffer(false)}>
            <Feather name="mic" size={size.iconMd} color={colors.onInk} />
          </Button>
          <Button label={t('common.later')} variant="ghost" onPress={onLater} />
        </>
      ) : (
        <>
          <NoteCard note={contact.note} eventId={contact.eventId} startRecording onSave={onSave} />
          <Button label={t('common.done')} variant="ghost" onPress={onLater} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.card },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.fs22,
    color: colors.ink,
    letterSpacing: fontSize.fs22 * trackingTight,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.gap, padding: space.gap },
  identity: { flex: 1, minWidth: space.none },
  name: { fontFamily: fonts.bold, fontSize: fontSize.fs15, color: colors.ink },
  role: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
  body: { fontFamily: fonts.regular, fontSize: fontSize.fs13, lineHeight: fontSize.fs22, color: colors.text2 },
});
