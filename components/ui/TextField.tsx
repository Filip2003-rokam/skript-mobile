import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fontSize, fonts, opacity, radius, shadow, size, space, touchInset } from '../../constants/theme';
import { t } from '../../lib/i18n';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  quiet?: boolean;
  hideLabel?: boolean;
};

export function TextField({ label, error, quiet = false, hideLabel = false, editable = true, secureTextEntry, style, ...props }: TextFieldProps) {
  const [secret, setSecret] = useState(Boolean(secureTextEntry));
  const reveal = Boolean(secureTextEntry) && !props.multiline;
  return (
    <View style={[styles.wrap, quiet && styles.quietWrap]}>
      {hideLabel ? null : <Text style={[styles.label, quiet && styles.quietLabel]}>{label}</Text>}
      <View>
        <TextInput
          accessibilityLabel={label}
          editable={editable}
          placeholderTextColor={colors.text3}
          underlineColorAndroid="transparent"
          secureTextEntry={reveal ? secret : secureTextEntry}
          style={[styles.input, props.multiline ? styles.area : null, reveal && styles.inputReveal, error ? styles.inputError : null, editable === false && styles.off, style]}
          {...props}
        />
        {reveal ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={secret ? t('fields.showPassword') : t('fields.hidePassword')}
            hitSlop={touchInset(size.iconMd)}
            onPress={() => setSecret((value) => !value)}
            style={styles.reveal}
          >
            <Feather name={secret ? 'eye' : 'eye-off'} size={size.iconMd} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.tight },
  quietWrap: { gap: space.tight * 2 },
  label: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.fs13,
    color: colors.ink,
  },
  quietLabel: {
    fontFamily: fonts.regular,
    color: colors.text2,
  },
  input: {
    height: size.field,
    paddingHorizontal: space.buttonMd,
    borderRadius: radius.pill,
    borderWidth: size.border,
    borderColor: colors.hairline,
    backgroundColor: colors.glass,
    fontFamily: fonts.regular,
    fontSize: fontSize.fs15,
    color: colors.ink,
    ...shadow.soft,
  },
  inputError: { borderColor: colors.destructive },
  area: {
    height: size.field * 2,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    textAlignVertical: 'top',
    paddingTop: space.gap,
  },
  inputReveal: { paddingRight: size.touch },
  reveal: {
    position: 'absolute',
    right: space.gap,
    top: 0,
    height: size.field,
    justifyContent: 'center',
  },
  off: { opacity: opacity.disabled },
  error: {
    fontFamily: fonts.regular,
    fontSize: fontSize.fs13,
    color: colors.destructive,
  },
});
