import { View, Text, StyleSheet } from 'react-native';
import WeatherIcon from './WeatherIcon';
import WindArrow from './WindArrow';
import { formatDecimal, formatTime } from '../lib/format';
import { colors, spacing, typography } from '../theme/theme';
import type { WeatherPoint } from '../types';

// Én time i varselet: klokkeslett, vær, temperatur, vind og nedbør.
export default function HourRow({ point }: { point: WeatherPoint }) {
  return (
    <View style={styles.row}>
      <Text style={styles.hourLabel}>{formatTime(point.time).slice(0, 2)}</Text>
      <WeatherIcon symbol={point.symbol} size={spacing.l} color={colors.accent} />
      <Text style={styles.temp}>{Math.round(point.temperature)}°</Text>
      <View style={styles.wind}>
        <WindArrow from={point.windFrom} size={spacing.m} color={colors.textMuted} />
        <Text style={styles.value}>{Math.round(point.windSpeed)} m/s</Text>
      </View>
      <Text style={[styles.value, styles.precipitation]}>
        {point.precipitation ? `${formatDecimal(point.precipitation)} mm` : '–'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  hourLabel: {
    ...typography.body,
    color: colors.textMuted,
    width: spacing.xl,
  },
  temp: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    width: spacing.xl + spacing.m,
    textAlign: 'right',
  },
  wind: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    ...typography.small,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  precipitation: {
    width: spacing.xl + spacing.l,
    textAlign: 'right',
  },
});
