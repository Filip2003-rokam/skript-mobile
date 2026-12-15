import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

export type TabItem = { key: string; label: string; icon: keyof typeof Feather.glyphMap };

/** Visina lebdeće trake bez donjeg safe area: padding iznad + visina bara. */
export const TAB_BAR_HEIGHT = size.nav + space.gap;

export function tabBarBottomPad(safeBottom: number) {
  return Math.max(safeBottom, space.gap);
}

export function tabBarInset(safeBottom: number) {
  return TAB_BAR_HEIGHT + tabBarBottomPad(safeBottom);
}

// Visina lebdeće trake, da poslednji red liste stane iznad nje.
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return tabBarInset(insets.bottom);
}

// Stavke dolaze spolja. Mikrofon je opcioni: bez njega su sve stavke u jednom redu.
export function TabBar({ items, activeKey, onPress, onMic, bottom = 0, tone }: { items: TabItem[]; activeKey: string; onPress: (key: string) => void; onMic?: () => void; bottom?: number; tone?: { active: string; onActive: string } }) {
  const renderTab = (item: TabItem) => {
    const active = item.key === activeKey;
    const color = active ? (tone?.onActive ?? colors.ink) : colors.textMuted;
    const icon = active ? (tone?.onActive ?? colors.ink) : colors.text3;
    return (
      <Pressable
        key={item.key}
        accessibilityRole="button"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: active }}
        onPress={() => onPress(item.key)}
        style={({ pressed }) => [styles.tab, active && (tone ? { backgroundColor: tone.active } : styles.tabOn), pressed && { transform: [{ scale: pressScale }] }]}
      >
        <Feather name={item.icon} size={size.iconMd} color={icon} />
        <Text style={[styles.label, { color }, active && styles.labelOn]}>{item.label}</Text>
      </Pressable>
    );
  };
  const mid = Math.ceil(items.length / 2);
  const left = onMic ? items.slice(0, mid) : items;
  const right = onMic ? items.slice(mid) : [];
  return (
    <View style={[styles.wrap, { paddingBottom: bottom }]}>
      <View style={styles.bar}>
        {left.map(renderTab)}
        {onMic ? (
          <View style={styles.micSlot}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('voice.record')}
              onPress={onMic}
              style={({ pressed }) => [styles.mic, pressed && { transform: [{ scale: pressScale }] }]}
            >
              <Feather name="mic" size={size.iconMd} color={colors.nightInk} />
            </Pressable>
          </View>
        ) : null}
        {right.map(renderTab)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: space.gap, paddingHorizontal: space.edge, backgroundColor: colors.appBg },
  bar: {
    height: size.nav, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.tight, gap: space.tight / 2,
    borderRadius: radius.pill, backgroundColor: colors.surface, ...shadow.navigation,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.tight / 2, borderRadius: radius.pill, paddingVertical: space.tight },
  tabOn: { backgroundColor: colors.skriptYellowSoft },
  label: { fontFamily: fonts.medium, fontSize: fontSize.fs11 },
  labelOn: { fontFamily: fonts.semibold, color: colors.ink },
  micSlot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mic: {
    width: size.nav - space.tight * 2,
    height: size.nav - space.tight * 2,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.night,
  },
});
