import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { colors, fontSize, fonts, radius, size, space } from '../../constants/theme';
import type { SessionNote } from '../../lib/services/sessionNoteService';
import { t } from '../../lib/i18n';

type SessionNoteTabProps = {
  note: SessionNote | null;
  onRecord: () => void;
  onOpenNotes?: () => void;
};

// Beleška sa predavanja u panelu: ako postoji, sažetak i stavke; ako ne, jedno veliko dugme za snimanje.
export function SessionNoteTab({ note, onRecord, onOpenNotes }: SessionNoteTabProps) {
  if (!note) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.lead}>{t('sessionNote.lead')}</Text>
        <Button label={t('session.recordNote')} size="lg" onPress={onRecord}>
          <Feather name="mic" size={size.iconMd} color={colors.onInk} />
        </Button>
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.summary}>{note.summary}</Text>
        {note.takeaways.length ? (
          <View style={styles.list}>
            <Text style={styles.kicker}>{t('sessionNote.takeaways')}</Text>
            {note.takeaways.map((item) => (
              <View key={item} style={styles.item}>
                <Feather name="check" size={size.iconSm} color={colors.ink} />
                <Text style={styles.itemText}>{item}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <View style={styles.row}>
        <Button label={t('session.newNote')} size="sm" variant="secondary" onPress={onRecord}>
          <Feather name="mic" size={size.iconSm} color={colors.ink} />
        </Button>
        {onOpenNotes ? <Button label={t('session.allNotes')} size="sm" variant="ghost" onPress={onOpenNotes} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.gap },
  lead: { fontFamily: fonts.regular, fontSize: fontSize.fs13, lineHeight: fontSize.fs22 - size.ring, color: colors.text2 },
  card: { gap: space.gap, padding: space.card, borderRadius: radius.control, backgroundColor: colors.skriptYellowSoft },
  summary: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
  list: { gap: space.tight },
  kicker: { fontFamily: fonts.bold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase' },
  item: { flexDirection: 'row', gap: space.tight * 2, alignItems: 'flex-start' },
  itemText: { flex: 1, fontFamily: fonts.medium, fontSize: fontSize.fs13, color: colors.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tight * 2 },
});
