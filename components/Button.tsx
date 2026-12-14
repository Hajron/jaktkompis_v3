import {
  Pressable, Text, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle,
} from 'react-native';
import { colors, spacing, typography, radius, sizes } from '../theme/theme';

// Felles knapp: primary, secondary, outline og danger. Spinner mens loading.
type Variant = 'primary' | 'secondary' | 'outline' | 'danger';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.surface : colors.accent} />
      ) : (
        <Text style={[styles.text, styles[`${variant}Text` as const]]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: sizes.button,
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.m,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.m,
  },
  primary: {
    backgroundColor: colors.accent,
  },
  secondary: {
    backgroundColor: 'transparent',
  },
  outline: {
    borderWidth: 1,
    borderColor: colors.accent,
  },
  danger: {
    borderWidth: 1,
    borderColor: colors.danger,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    ...typography.body,
    fontWeight: '600',
  },
  primaryText: {
    color: colors.surface,
  },
  secondaryText: {
    color: colors.accent,
  },
  outlineText: {
    color: colors.accent,
  },
  dangerText: {
    color: colors.danger,
  },
});
