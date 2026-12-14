import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import type { Ref } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radius, sizes } from '../theme/theme';

// Tekstfelt med etikett og feil. ...rest går videre til TextInput.
// secureToggle: passordfelt med øye-ikon.
type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  error?: string;
  style?: StyleProp<ViewStyle>;
  secureToggle?: boolean;
  ref?: Ref<TextInput>; // React 19: ref er en vanlig prop
};

export default function TextField({ label, error: errorMessage, style, multiline, secureToggle, ...rest }: TextFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={[styles.container, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View>
        <TextInput
          style={[
            styles.field,
            multiline && styles.inputLarge,
            secureToggle && styles.inputWithIcon,
            errorMessage && styles.inputError,
          ]}
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          {...rest}
          secureTextEntry={secureToggle ? !visible : rest.secureTextEntry}
        />
        {secureToggle ? (
          <Pressable
            style={styles.icon}
            onPress={() => setVisible(!visible)}
            hitSlop={spacing.s}
            accessibilityLabel={visible ? 'Skjul passord' : 'Vis passord'}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={spacing.l} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.m,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.s,
  },
  field: {
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.s,
    padding: spacing.m,
  },
  inputLarge: {
    height: sizes.textAreaLarge,
    textAlignVertical: 'top',
  },
  inputWithIcon: {
    paddingRight: spacing.xl + spacing.m,
  },
  inputError: {
    borderColor: colors.danger,
  },
  icon: {
    position: 'absolute',
    right: spacing.m,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  errorText: {
    ...typography.small,
    color: colors.danger,
    marginTop: spacing.xs,
  },
});
