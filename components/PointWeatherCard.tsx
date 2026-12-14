import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, Pressable, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchWeather, windDirectionLabel } from '../lib/weather';
import { fetchAlerts } from '../lib/alerts';
import { getErrorMessage } from '../lib/errors';
import { formatDecimal, formatTime, formatPosition } from '../lib/format';
import WeatherIcon, { weatherLabel } from './WeatherIcon';
import AlertBanner from './AlertBanner';
import ErrorBox from './ErrorBox';
import Button from './Button';
import { colors, spacing, typography, radius, sizes } from '../theme/theme';
import type { WeatherAlert, Position, WeatherData } from '../types';

type PointWeatherCardProps = {
  point: Position;
  onClose: () => void;
  onShowMore: () => void; // fullt varsel i Vær-fanen
  onAlerts: () => void;
  style?: StyleProp<ViewStyle>;
};

// Været for punktet brukeren holdt fingeren på, med farevarsler.
export default function PointWeatherCard({
  point,
  onClose,
  onShowMore,
  onAlerts,
  style,
}: PointWeatherCardProps) {
  const { lat, lng } = point;
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [newWeather, fetchedAlerts] = await Promise.all([
        fetchWeather(lat, lng),
        fetchAlerts({ lat, lng })
          .then((response) => response.alerts)
          .catch(() => []),
      ]);
      setWeather(newWeather);
      setAlerts(fetchedAlerts);
    } catch (e) {
      setWeather(null);
      setErrorMessage(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  // Nytt punkt = ny henting.
  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Valgt punkt</Text>
          <Text style={styles.muted}>{formatPosition(lat, lng)}</Text>
        </View>
        <Pressable
          onPress={onClose}
          style={styles.close}
          accessibilityRole="button"
          accessibilityLabel="Lukk"
        >
          <Ionicons name="close" size={spacing.l} color={colors.textMuted} />
        </Pressable>
      </View>

      {loading ? <ActivityIndicator color={colors.accent} style={styles.loading} /> : null}

      <ErrorBox message={loading ? '' : errorMessage} onRetry={load} style={styles.section} />

      {!loading && weather ? (
        <>
          <AlertBanner alerts={alerts} onPress={onAlerts} style={styles.section} />

          <View style={[styles.now, styles.section]}>
            <WeatherIcon symbol={weather.now.symbol} size={spacing.xl + spacing.s} color={colors.accent} />
            <View style={styles.nowText}>
              <Text style={styles.temperature}>{Math.round(weather.now.temperature)}°</Text>
              <Text style={styles.muted}>
                {weatherLabel(weather.now.symbol)} · {formatDecimal(weather.now.windSpeed)} m/s fra{' '}
                {windDirectionLabel(weather.now.windFrom)}
              </Text>
            </View>
          </View>

          <View style={[styles.hours, styles.section]}>
            {weather.hours.slice(0, 6).map((t) => (
              <View key={t.time} style={styles.time}>
                <Text style={styles.muted}>{formatTime(t.time).slice(0, 2)}</Text>
                <WeatherIcon symbol={t.symbol} size={spacing.l} color={colors.accent} />
                <Text style={styles.hourTemp}>{Math.round(t.temperature)}°</Text>
              </View>
            ))}
          </View>

          <Button title="Vis fullt varsel" variant="outline" onPress={onShowMore} style={styles.section} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    padding: spacing.m,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...typography.heading,
    color: colors.text,
  },
  muted: {
    ...typography.small,
    color: colors.textMuted,
  },
  close: {
    width: sizes.iconButton,
    height: sizes.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    marginVertical: spacing.l,
  },
  section: {
    marginTop: spacing.s,
  },
  now: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nowText: {
    flex: 1,
    marginLeft: spacing.m,
  },
  temperature: {
    ...typography.heading,
    color: colors.text,
  },
  hours: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  time: {
    alignItems: 'center',
  },
  hourTemp: {
    ...typography.body,
    color: colors.text,
  },
});
