import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { levelLabel } from '../lib/alerts';
import { alertLevels, spacing, typography, radius } from '../theme/theme';
import type { WeatherAlert } from '../types';

type AlertBannerProps = {
  alerts: WeatherAlert[]; // mest alvorlige først
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

// Mest alvorlige farevarsel og antall flere. Ingen varsler = ingenting.
export default function AlertBanner({ alerts, onPress, style }: AlertBannerProps) {
  if (alerts.length === 0) return null;

  const first = alerts[0];
  const color = alertLevels[first.level];
  const more = alerts.length - 1;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: color.background, borderColor: color.border },
        pressed && styles.pressed,
        style,
      ]}
    >
      <Ionicons name="warning" size={spacing.l} color={color.border} />
      <View style={styles.textBox}>
        <Text style={[styles.title, { color: color.text }]}>
          {levelLabel[first.level]} farevarsel: {first.name}
        </Text>
        <Text style={[styles.subtitle, { color: color.text }]} numberOfLines={1}>
          {first.area}
          {more > 0 ? ` · ${more} til` : ''}
        </Text>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={spacing.m} color={color.text} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.m,
    borderWidth: 1,
    borderLeftWidth: spacing.xs,
    borderRadius: radius.m,
  },
  pressed: {
    opacity: 0.7,
  },
  textBox: {
    flex: 1,
    marginHorizontal: spacing.s,
  },
  title: {
    ...typography.body,
    fontWeight: '600',
  },
  subtitle: {
    ...typography.small,
    marginTop: spacing.xs / 2,
  },
});
