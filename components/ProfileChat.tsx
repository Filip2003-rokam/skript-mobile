import { StyleSheet, Text, View } from 'react-native';
import { Chip } from './ui/Chip';
import type { Choice } from '../constants/options';
import { colors, fontSize, fonts, space } from '../constants/theme';
import { t } from '../lib/i18n';

export function choiceLabels(options: Choice[], keys: string[]) {
  return options.filter((option) => keys.includes(option.key)).map((option) => option.label).join(', ');
}

export function StepHeading({ current, total, title }: { current: number; total: number; title: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.count}>{t('eventProfile.step', { current, total })}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

export function QuietLine({ text }: { text: string }) {
  return <Text style={styles.quiet}>{text}</Text>;
}

export function ChoiceChips({ options, selected, onPress }: { options: Choice[]; selected: string[]; onPress: (key: string) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((option) => (
        <Chip key={option.key} large label={option.label} selected={selected.includes(option.key)} onPress={() => onPress(option.key)} />
      ))}
    </View>
  );
}

export function StepLabel({ text }: { text: string }) {
  return <Text style={styles.group}>{text}</Text>;
}

const styles = StyleSheet.create({
  heading: { gap: space.tight },
  count: { fontFamily: fonts.semibold, fontSize: fontSize.fs13, color: colors.text2 },
  title: { fontFamily: fonts.bold, fontSize: fontSize.fs22, color: colors.ink },
  quiet: { fontFamily: fonts.regular, fontSize: fontSize.fs13, color: colors.text2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.gap },
  group: { fontFamily: fonts.semibold, fontSize: fontSize.fs15, color: colors.ink },
});
