import { View, Text, Pressable, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatTime, formatTimeAgo } from '../lib/format';
import { colors, spacing, typography, radius } from '../theme/theme';
import type { SharedPosition } from '../types';

type SharePositionPanelProps = {
  myShare: SharedPosition | null;
  otherCount: number;
  submitting: boolean;
  onShare: () => void;
  onStop: () => void;
  onRefresh: () => void;
  style?: StyleProp<ViewStyle>;
};

// Del egen posisjon med laget, og en fast advarsel om at delte posisjoner er gamle.
export default function SharePositionPanel({
  myShare,
  otherCount,
  submitting,
  onShare,
  onStop,
  onRefresh,
  style,
}: SharePositionPanelProps) {
  return (
    <View style={[styles.panel, style]}>
      <View style={styles.row}>
        <Ionicons name="people" size={spacing.m + spacing.xs} color={colors.team} />
        <Text style={styles.status} numberOfLines={2}>
          {myShare
            ? `Du delte kl. ${formatTime(myShare.sharedAt)} (${formatTimeAgo(myShare.sharedAt)})`
            : 'Du deler ikke posisjonen din'}
          {otherCount > 0 ? ` · ${otherCount} i laget har delt` : ''}
        </Text>
        <Pressable onPress={onRefresh} hitSlop={spacing.s} accessibilityLabel="Oppdater lagets posisjoner">
          <Ionicons name="refresh" size={spacing.m + spacing.xs} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.buttons}>
        <Pressable
          style={({ pressed }) => [styles.button, styles.buttonPrimary, pressed && styles.pressed]}
          onPress={onShare}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.buttonTextPrimary}>{myShare ? 'Del på nytt' : 'Del posisjon'}</Text>
          )}
        </Pressable>
        {myShare ? (
          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            onPress={onStop}
            disabled={submitting}
          >
            <Text style={styles.buttonText}>Slutt å dele</Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.warning}>
        Delte posisjoner er øyeblikksbilder og kan være feil. Bruk dem aldri til å avgjøre
        skuddretning eller om det er trygt å skyte.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: spacing.s + spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  status: {
    ...typography.small,
    color: colors.text,
    flex: 1,
    marginHorizontal: spacing.s,
  },
  buttons: {
    flexDirection: 'row',
    marginTop: spacing.s,
  },
  button: {
    paddingVertical: spacing.s,
    paddingHorizontal: spacing.m,
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: colors.team,
    marginRight: spacing.s,
    minWidth: 110,
    alignItems: 'center',
  },
  buttonPrimary: {
    backgroundColor: colors.team,
  },
  buttonText: {
    ...typography.small,
    color: colors.team,
    fontWeight: '600',
  },
  buttonTextPrimary: {
    ...typography.small,
    color: colors.surface,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
  warning: {
    ...typography.small,
    color: colors.danger,
    marginTop: spacing.s,
  },
});
