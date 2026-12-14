import { View, Text, StyleSheet } from 'react-native';
import WeatherIcon from './WeatherIcon';
import WindArrow from './WindArrow';
import { formatDayName, formatDecimal } from '../lib/format';
import { colors, spacing, typography } from '../theme/theme';
import type { DayForecast } from '../types';

// Én dag i varselet: dag, vær, min/maks, nedbør og sterkeste vind.
export default function DayRow({ day }: { day: DayForecast }) {
  return (
    <View style={styles.row}>
      <Text style={styles.day} numberOfLines={1}>{formatDayName(day.date)}</Text>
      <WeatherIcon symbol={day.symbol} size={spacing.l} color={colors.accent} />
      <Text style={styles.temp}>
        <Text style={styles.min}>{Math.round(day.tempMin)}°</Text>
        {' / '}
        {Math.round(day.tempMax)}°
      </Text>
      <Text style={styles.value}>{day.precipitation > 0 ? `${formatDecimal(day.precipitation)} mm` : '–'}</Text>
      <View style={styles.wind}>
        <WindArrow from={day.windFrom} size={spacing.m} color={colors.textMuted} />
        <Text style={styles.windText}>{Math.round(day.windMax)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  day: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  temp: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    width: spacing.xl * 2,
    textAlign: 'right',
  },
  min: {
    color: colors.textMuted,
    fontWeight: '400',
  },
  value: {
    ...typography.small,
    color: colors.textMuted,
    width: spacing.xl + spacing.l,
    textAlign: 'right',
  },
  windText: {
    ...typography.small,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  wind: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: spacing.xl + spacing.s,
  },
});
