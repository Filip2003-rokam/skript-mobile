import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, fonts, radius, space } from '../../constants/theme';
import { needOptions, offerOptions, type Choice } from '../../constants/options';
import { Kicker } from './personBits';
import { t } from '../../lib/i18n';

// Šta osoba nudi i šta traži, iz njenog profila za event. Kao „Looking for / Can offer“ u demou.
function labels(keys: string[], options: Choice[]): string {
  return keys.map((key) => options.find((option) => option.key === key)?.label ?? key).join(', ');
}

export function OffersNeeds({ offers, needs }: { offers: string[]; needs: string[] }) {
  if (offers.length === 0 && needs.length === 0) return null;
  return (
    <View style={styles.row}>
      {needs.length > 0 ? (
        <View style={styles.tile}>
          <Kicker text={t('match.theyNeed')} />
          <Text style={styles.text}>{labels(needs, needOptions)}</Text>
        </View>
      ) : null}
      {offers.length > 0 ? (
        <View style={styles.tile}>
          <Kicker text={t('match.theyOffer')} />
          <Text style={styles.text}>{labels(offers, offerOptions)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.tight * 2 },
  tile: { flex: 1, gap: space.tight, padding: space.gap - space.tight, borderRadius: radius.control, backgroundColor: colors.fillSubtle },
  text: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.ink },
});
