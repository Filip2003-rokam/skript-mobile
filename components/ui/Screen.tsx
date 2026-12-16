import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '../../constants/theme';
import { useTabBarInset } from './TabBar';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  tabBar?: boolean;
  /** Povuci nadole za osvežavanje. Radi samo uz scroll. */
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Sadržaj ima svoj ScrollView koji sam ostavlja mesto za traku, pa ekran ne dodaje razmak na dnu. */
  flush?: boolean;
  onScroll?: (y: number) => void;
  /** Sloj iznad sadržaja, npr. plutajuće dugme iznad trake. */
  overlay?: ReactNode;
};

export const keyboardBehavior = Platform.OS === 'ios' ? 'padding' : undefined;

export function Screen({ children, scroll = false, tabBar = false, refreshing = false, onRefresh, flush = false, onScroll, overlay }: ScreenProps) {
  const tabInset = useTabBarInset();
  const content = [styles.content, { paddingBottom: flush ? space.none : tabBar ? tabInset : space.edge }];
  return (
    <SafeAreaView edges={tabBar ? ['top'] : ['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={keyboardBehavior}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={content}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={onScroll ? (event) => onScroll(event.nativeEvent.contentOffset.y) : undefined}
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} colors={[colors.ink]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[content, styles.fill]}>{children}</View>
        )}
      </KeyboardAvoidingView>
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.appBg,
  },
  fill: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.edge,
    paddingTop: space.gap,
    gap: space.gap,
  },
});
