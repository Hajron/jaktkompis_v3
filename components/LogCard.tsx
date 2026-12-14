import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDateTime } from '../lib/format';
import { colors, spacing, typography, radius } from '../theme/theme';
import type { LogEntry } from '../types';

// Ett innlegg i logglista. Mottar innlegget og hva som skal skje ved trykk.
type LogCardProps = {
  entry: LogEntry;
  onPress: () => void;
  sharedBy?: string | null; // navnet på lagkameraten som delte innlegget
};

export default function LogCard({ entry, onPress, sharedBy }: LogCardProps) {
  const details = [sharedBy, formatDateTime(entry.time), entry.species]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>{entry.title}</Text>
          {entry.harvested ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Felt</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.detail}>{details}</Text>
      </View>

      {/* Små ikoner viser om innlegget er delt, og om det har posisjon og vær */}
      {entry.sharedWithTeam ? (
        <Ionicons name="people-outline" size={spacing.m} color={colors.textMuted} style={styles.icon} />
      ) : null}
      {entry.lat != null ? (
        <Ionicons name="location-outline" size={spacing.m} color={colors.textMuted} style={styles.icon} />
      ) : null}
      {entry.weather ? (
        <Ionicons name="partly-sunny-outline" size={spacing.m} color={colors.textMuted} style={styles.icon} />
      ) : null}
      <Ionicons name="chevron-forward" size={spacing.m} color={colors.border} style={styles.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.m,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cardPressed: {
    backgroundColor: colors.accentLight,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    ...typography.heading,
    color: colors.text,
    flexShrink: 1,
  },
  badge: {
    marginLeft: spacing.s,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs / 2,
    backgroundColor: colors.accentLight,
    borderRadius: radius.s,
  },
  badgeText: {
    ...typography.small,
    color: colors.accent,
    fontWeight: '600',
  },
  detail: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  icon: {
    marginLeft: spacing.s,
  },
});
