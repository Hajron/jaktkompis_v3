import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '../theme/theme';

// Etikett og verdi. Tomme verdier skjules.
type InfoRowProps = {
  label: string;
  value: string | number | null | undefined;
};

export default function InfoRow({ label, value }: InfoRowProps) {
  if (value === null || value === undefined || value === '') return null;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: {
    ...typography.body,
    color: colors.textMuted,
  },
  value: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: spacing.m,
  },
});
