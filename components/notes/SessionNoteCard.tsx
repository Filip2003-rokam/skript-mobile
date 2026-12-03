import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { colors, fontSize, fonts, radius, size, space, trackingWide } from '../../constants/theme';
import { t } from '../../lib/i18n';

type SessionNoteCardProps = {
  summary: string;
  takeaways: string[];
  /** Naslov predavanja, kad se kartica prikazuje u Beleškama. */
  sessionTitle?: string;
  onDelete?: () => void;
  deleting?: boolean;
};

// Beleška sa predavanja: kratak sažetak i do tri stavke, kao lične beleške na webu.
export function SessionNoteCard({ summary, takeaways, sessionTitle, onDelete, deleting = false }: SessionNoteCardProps) {
  return (
    <Card variant="surface" style={styles.card}>
      {sessionTitle ? <Text numberOfLines={2} style={styles.session}>{sessionTitle}</Text> : null}
      <Text style={styles.summary}>{summary}</Text>
      {takeaways.length > 0 ? (
        <View style={styles.list}>
          <Text style={styles.kicker}>{t('sessionNote.takeaways')}</Text>
          {takeaways.map((item, index) => (
            <View key={`${index}:${item}`} style={styles.item}>
              <View style={styles.bullet} />
              <Text style={styles.itemText}>{item}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {onDelete ? (
        <Button label={t('common.delete')} size="sm" variant="ghost" loading={deleting} onPress={onDelete} style={styles.delete}>
          <Feather name="trash-2" size={size.iconSm} color={colors.ink} />
        </Button>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.tight * 2 },
  session: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
  summary: { fontFamily: fonts.regular, fontSize: fontSize.fs15, lineHeight: fontSize.fs22, color: colors.ink },
  list: { gap: space.tight },
  kicker: { fontFamily: fonts.semibold, fontSize: fontSize.fs11, color: colors.text2, textTransform: 'uppercase', letterSpacing: trackingWide },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: space.tight * 2 },
  bullet: { width: size.dot + space.tight / 2, height: size.dot + space.tight / 2, marginTop: space.tight + space.tight / 2, borderRadius: radius.pill, backgroundColor: colors.skriptYellow },
  itemText: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.fs13, lineHeight: fontSize.fs17 + space.tight / 2, color: colors.ink },
  delete: { alignSelf: 'flex-start' },
});
