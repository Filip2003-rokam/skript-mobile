import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { colors, fontSize, fonts, pressScale, radius, shadow, size, space } from '../../constants/theme';
import { t } from '../../lib/i18n';

export type TabItem = {
  key: string;
  label: string;
  icon: ComponentProps<typeof Feather>['name'];
};

// Visina lebdeće trake, da poslednji red liste stane iznad nje.
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return size.nav + space.gap * 2 + Math.max(insets.bottom, space.gap);
}

// Stavke dolaze spolja, jer će event režim imati drugu traku. Mikrofon je opcioni.
export function TabBar({
  items,
  activeKey,
  onPress,
  onMic,
  bottom = 0,
}: {
  items: TabItem[];
  activeKey: string;
  onPress: (key: string) => void;
  onMic?: () => void;
  bottom?: number;
}) {
  const mid = Math.ceil(items.length / 2);
  const left = onMic ? items.slice(0, mid) : items;
  const right = onMic ? items.slice(mid) : [];
  const renderTab = (item: TabItem) => {
    const active = item.key === activeKey;
    return (
      <Pressable
        key={item.key}
        accessibilityRole="button"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: active }}
        onPress={() => onPress(item.key)}
        style={({ pressed }) => [styles.tab, active && styles.tabOn, pressed && { transform: [{ scale: pressScale }] }]}
      >
        <Feather name={item.icon} size={size.iconMd} color={active ? colors.ink : colors.text3} />
        <Text style={[styles.label, { color: active ? colors.ink : colors.textMuted }, active && styles.labelOn]}>{item.label}</Text>
      </Pressable>
    );
  };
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
    height: size.nav, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.tight,
    borderRadius: radius.pill, backgroundColor: colors.surface, ...shadow.navigation,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.tight / 2,
    marginVertical: space.tight,
    borderRadius: radius.pill,
  },
  tabOn: { backgroundColor: colors.skriptYellowSoft },
  label: { fontFamily: fonts.medium, fontSize: fontSize.fs11 },
  labelOn: { fontFamily: fonts.semibold },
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
