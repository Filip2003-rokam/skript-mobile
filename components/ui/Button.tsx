import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fontSize, fonts, opacity, pressScale, radius, shadow, size, space, touchInset } from '../../constants/theme';
import { useEventTheme } from '../event/EventTheme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'icon';
type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label?: string;
  variant?: Variant;
  size?: ButtonSize;
  loading?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const height: Record<ButtonSize, number> = { sm: size.buttonHsm, md: size.buttonMd, lg: size.buttonLg };
const padX: Record<ButtonSize, number> = { sm: space.buttonSm, md: space.buttonMd, lg: space.buttonLg };
const labelSize: Record<ButtonSize, number> = { sm: fontSize.fs13, md: fontSize.fs15, lg: fontSize.fs17 };
const labelColor: Record<Variant, string> = {
  primary: colors.onInk,
  secondary: colors.ink,
  ghost: colors.ink,
  accent: colors.onSignal,
  icon: colors.ink,
};

export function Button({
  label,
  variant = 'primary',
  size: buttonSize = 'md',
  loading = false,
  disabled,
  children,
  style,
  ...props
}: ButtonProps) {
  const off = Boolean(disabled || loading);
  const theme = useEventTheme();
  const themed = Boolean(theme && (variant === 'primary' || variant === 'accent'));
  const labelInk = themed ? theme!.onAccent : labelColor[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={off}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        themed && { backgroundColor: theme!.accent },
        {
          height: height[buttonSize],
          paddingHorizontal: variant === 'icon' ? space.none : padX[buttonSize],
          width: variant === 'icon' ? height[buttonSize] : undefined,
          opacity: off ? opacity.disabled : 1,
        },
        pressed && !off && variant === 'ghost' && styles.ghostPressed,
        pressed && !off && { transform: [{ scale: pressScale }] },
        style,
      ]}
      {...props}
      hitSlop={touchInset(height[buttonSize])}
    >
      {loading ? <ActivityIndicator color={labelInk} /> : children}
      {!loading && label && variant !== 'icon' ? (
        <Text style={[styles.label, { color: labelInk, fontSize: labelSize[buttonSize] }]}>{label}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.tight * 2,
    borderRadius: radius.pill,
  },
  label: { fontFamily: fonts.semibold },
  primary: { backgroundColor: colors.ink },
  secondary: { backgroundColor: colors.glass, borderWidth: size.border, borderColor: colors.hairline, ...shadow.soft },
  ghost: {},
  ghostPressed: { backgroundColor: colors.fillSubtle },
  accent: { backgroundColor: colors.skriptYellow },
  icon: { backgroundColor: colors.glass, borderWidth: size.border, borderColor: colors.hairline, ...shadow.soft },
});
