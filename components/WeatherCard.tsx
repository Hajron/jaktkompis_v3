import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import WeatherIcon, { weatherLabel } from './WeatherIcon';
import WindArrow from './WindArrow';
import { windDirectionLabel } from '../lib/weather';
import { formatDecimal } from '../lib/format';
import { colors, spacing, typography, radius } from '../theme/theme';
import type { WeatherValues } from '../types';

// Ett værpunkt. Brukes på værskjermen og logginnlegg.
type WeatherCardProps = {
  weather: WeatherValues;
  style?: StyleProp<ViewStyle>;
};

export default function WeatherCard({ weather, style }: WeatherCardProps) {
  const wind = `${formatDecimal(weather.windSpeed)} m/s fra ${windDirectionLabel(weather.windFrom)}`;

  return (
    <View style={[styles.card, style]}>
      <View style={styles.overlayTop}>
        <WeatherIcon symbol={weather.symbol} size={spacing.xl + spacing.m} color={colors.accent} />
        <View style={styles.topText}>
          <Text style={styles.temperature}>{Math.round(weather.temperature)}°</Text>
          <Text style={styles.description}>{weatherLabel(weather.symbol)}</Text>
        </View>
      </View>

      <View style={styles.row}>
        <WindArrow from={weather.windFrom} size={spacing.l} color={colors.accent} />
        <Text style={styles.rowText}>{wind}</Text>
      </View>

      {weather.precipitation != null ? (
        <Text style={styles.precipitation}>
          {weather.precipitation > 0 ? `${formatDecimal(weather.precipitation)} mm nedbør neste time` : 'Ingen nedbør neste time'}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
  },
  overlayTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topText: {
    marginLeft: spacing.m,
  },
  temperature: {
    ...typography.title,
    color: colors.text,
  },
  description: {
    ...typography.body,
    color: colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.m,
  },
  rowText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginLeft: spacing.s,
  },
  precipitation: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.s,
  },
});
