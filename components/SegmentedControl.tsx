import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography, radius } from '../theme/theme';

// Valg mellom faste verdier. <T extends string> sjekker at onChange får en av dem.
type Option<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  selected: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
};

export default function SegmentedControl<T extends string>({
  options,
  selected,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  return (
    <View style={[styles.row, style]}>
      {options.map((v) => {
        const active = v.value === selected;
        return (
          <Pressable
            key={v.value}
            style={[styles.options, active && styles.optionActive]}
            onPress={() => onChange(v.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.text, active && styles.textActive]}>{v.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    padding: spacing.xs,
  },
  options: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.s,
    borderRadius: radius.s,
  },
  optionActive: {
    backgroundColor: colors.accent,
  },
  text: {
    ...typography.small,
    color: colors.text,
    fontWeight: '600',
  },
  textActive: {
    color: colors.surface,
  },
});
