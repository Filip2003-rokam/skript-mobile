import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fontSize, fonts, radius, shadow, size, space } from '../../constants/theme';
import { useEventTheme } from '../event/EventTheme';
import { t } from '../../lib/i18n';

type Option = { value: string; label: string };

type AgendaFiltersProps = {
  days: number[];
  day: number;
  dayLabel: (day: number) => string;
  onDay: (day: number) => void;
  rooms: string[];
  room: string | null;
  onRoom: (room: string | null) => void;
  mine: boolean;
  onMine: (next: boolean) => void;
};

// Red filtera kao components/branded/AgendaFilterBar.tsx na webu: bele pilule sa strelicom za dan i salu,
// desno „Moja agenda“ (sačuvana predavanja i sastanci).
export function AgendaFilters({ days, day, dayLabel, onDay, rooms, room, onRoom, mine, onMine }: AgendaFiltersProps) {
  return (
    <View style={styles.row}>
      {days.length > 1 ? (
        <FilterSelect
          label={t('agenda.day')}
          value={dayLabel(day)}
          options={days.map((value) => ({ value: String(value), label: dayLabel(value) }))}
          selected={String(day)}
          onChange={(value) => onDay(Number(value))}
        />
      ) : (
        <View style={styles.trigger}>
          <Text style={styles.triggerText}>{dayLabel(day)}</Text>
        </View>
      )}
      {rooms.length < 2 || mine ? null : (
      <FilterSelect
        label={t('agenda.room')}
        value={room ?? t('agenda.allRooms')}
        options={[{ value: '', label: t('agenda.allRooms') }, ...rooms.map((name) => ({ value: name, label: name }))]}
        selected={room ?? ''}
        onChange={(value) => onRoom(value || null)}
      />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: mine }}
        onPress={() => onMine(!mine)}
        style={[styles.trigger, styles.mine, mine && styles.mineOn]}
      >
        <Feather name="bookmark" size={fontSize.fs13} color={mine ? colors.nightInk : colors.ink} />
        <Text style={[styles.triggerText, mine && styles.mineOnText]}>{t('agenda.viewMyDay')}</Text>
      </Pressable>
    </View>
  );
}

function FilterSelect({ label, value, options, selected, onChange }: { label: string; value: string; options: Option[]; selected: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const theme = useEventTheme();
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={() => setOpen(true)} style={styles.trigger}>
        <Text numberOfLines={1} style={styles.triggerText}>{value}</Text>
        <Feather name="chevron-down" size={fontSize.fs13} color={colors.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.modal}>
          <Pressable accessibilityLabel={t('common.close')} style={styles.scrim} onPress={() => setOpen(false)} />
          <View style={styles.menu}>
            {options.map((option) => (
              <Pressable
                key={option.value || 'all'}
                accessibilityRole="button"
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={styles.item}
              >
                <Text style={styles.itemText}>{option.label}</Text>
                {option.value === selected ? <Feather name="check" size={fontSize.fs12} color={theme?.accent ?? colors.ink} /> : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.tight * 2,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.tight,
    height: size.buttonHsm,
    paddingLeft: 14,
    paddingRight: space.gap,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: size.border,
    borderColor: colors.surfaceBorder,
    ...shadow.card,
  },
  mine: { marginLeft: 'auto', gap: 6, paddingLeft: space.gap },
  mineOn: { backgroundColor: colors.night, borderColor: colors.night },
  mineOnText: { color: colors.nightInk },
  triggerText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs13,
    color: colors.ink,
  },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  modal: { flex: 1, justifyContent: 'center' },
  menu: {
    marginHorizontal: space.edge,
    gap: space.tight,
    padding: space.tight * 2,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    ...shadow.lift,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.gap,
    paddingHorizontal: space.gap,
    paddingVertical: space.gap,
    borderRadius: radius.control,
  },
  itemText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs13,
    color: colors.ink,
  },
});
