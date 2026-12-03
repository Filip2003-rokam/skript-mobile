import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { colors, fontSize, fonts, size, space } from '../../constants/theme';
import type { SessionRow } from '../../lib/services/sessionService';
import { t } from '../../lib/i18n';

type MicChooserProps = {
  open: boolean;
  sessions: SessionRow[];
  onClose: () => void;
  onPerson: () => void;
  onSession: (session: SessionRow) => void;
};

// Dok predavanje traje, mikrofon pita šta snimaš: osobu (nov kontakt) ili belešku sa predavanja.
export function MicChooser({ open, sessions, onClose, onPerson, onSession }: MicChooserProps) {
  return (
    <Sheet open={open} onClose={onClose} title={t('sessionNote.micTitle')}>
      <View style={styles.list}>
        {sessions.map((session) => (
          <Button key={session.id} variant="secondary" label={t('sessionNote.micSession', { title: session.title })} onPress={() => onSession(session)}>
            <Feather name="radio" size={size.iconSm} color={colors.ink} />
          </Button>
        ))}
        <Button variant="secondary" label={t('sessionNote.micPerson')} onPress={onPerson}>
          <Feather name="user-plus" size={size.iconSm} color={colors.ink} />
        </Button>
        <Text style={styles.hint}>{t('sessionNote.lead')}</Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.tight * 2 },
  hint: { fontFamily: fonts.regular, fontSize: fontSize.fs12, color: colors.text2 },
});
