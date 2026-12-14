import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/theme';
import type { IconName } from '../types';

// DEL 6: Egen visning når det ikke finnes data. Brukes som ListEmptyComponent.
type EmptyStateProps = {
  text: string;
  icon?: IconName;
};

export default function EmptyState({ text: message, icon }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {icon ? <Ionicons name={icon} size={spacing.xl} color={colors.border} /> : null}
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  text: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.s,
  },
});
