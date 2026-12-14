import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, Pressable, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetInfo } from '@react-native-community/netinfo';
import { fetchWeather, fetchSun } from '../lib/weather';
import { fetchAlerts } from '../lib/alerts';
import { fetchPrecipitation } from '../lib/nowcast';
import { loadLocal, saveLocal, type Stored } from '../lib/storage';
import { getMyPosition } from '../lib/location';
import { getErrorMessage } from '../lib/errors';
import type { WeatherAlert, PrecipitationForecast, Position, SunTimes, WeatherData } from '../types';
import type { WeatherScreenProps } from '../navigation/types';
import { formatDayName, formatDateTime, formatTime, formatPosition, localDate } from '../lib/format';
import WeatherCard from '../components/WeatherCard';
import SegmentedControl from '../components/SegmentedControl';
import HourRow from '../components/HourRow';
import DayRow from '../components/DayRow';
import WeatherIcon from '../components/WeatherIcon';
import InfoRow from '../components/InfoRow';
import Loading from '../components/Loading';
import ErrorBox from '../components/ErrorBox';
import AlertBanner from '../components/AlertBanner';
import PrecipitationCard from '../components/PrecipitationCard';
import OfflineBanner from '../components/OfflineBanner';
import { colors, spacing, typography, radius } from '../theme/theme';

type ViewMode = 'now' | 'hours' | 'days';

// Lagres for bruk uten dekning. Live nedbør lagres ikke.
type StoredWeather = {
  position: Position;
  weather: WeatherData;
  sun: SunTimes | null;
  alerts: WeatherAlert[] | null;
};

const WEATHER_KEY = 'weather';

// Fjerner passerte timer, dager og utløpte farevarsler fra lagrede data.
function removePast(stored: StoredWeather): StoredWeather {
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  const today = localDate(new Date().toISOString());
  return {
    ...stored,
    weather: {
      ...stored.weather,
      hours: stored.weather.hours.filter((t) => Date.parse(t.time) >= oneHourAgo),
      days: stored.weather.days.filter((d) => d.date >= today),
    },
    alerts:
      stored.alerts?.filter((v) => !v.to || Date.parse(v.to) > Date.now()) ?? null,
  };
}

const viewModes: { value: ViewMode; label: string }[] = [
  { value: 'now', label: 'Nå' },
  { value: 'hours', label: 'Timer' },
  { value: 'days', label: 'Dager' },
];

// DEL 3: Været der du står, eller for et punkt valgt på kartet, hentet fra MET Norway.
export default function WeatherScreen({ navigation, route }: WeatherScreenProps<'WeatherMain'>) {
  const insets = useSafeAreaInsets();
  // Punkt fra kartet. Tallene, ikke objektet, er avhengigheter.
  const pointLat = route.params?.point?.lat;
  const pointLng = route.params?.point?.lng;
  const isSelectedPoint = pointLat != null && pointLng != null;
  const [position, setPosition] = useState<Position | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [sun, setSun] = useState<SunTimes | null>(null);
  // null = kunne ikke hentes, tom liste = ingen varsler.
  const [alerts, setAlerts] = useState<WeatherAlert[] | null>(null);
  const [precipitation, setPrecipitation] = useState<PrecipitationForecast | null>(null);
  // Når dataene kommer fra lagringen på telefonen: tidspunktet de ble lagret.
  const [fromStorage, setFromStorage] = useState<number | null>(null);
  const network = useNetInfo();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('now');

  const loadWeather = useCallback(async () => {
    setErrorMessage('');
    const selected: Position | null =
      pointLat != null && pointLng != null ? { lat: pointLat, lng: pointLng } : null;
    try {
      const pos: Position = selected ?? (await getMyPosition());
      // Hentes samtidig. Feiler sol, farevarsler eller nedbør, vises været likevel.
      const [newWeather, newSun, newAlerts, newPrecipitation] = await Promise.all([
        fetchWeather(pos.lat, pos.lng),
        fetchSun(pos.lat, pos.lng).catch(() => null),
        fetchAlerts(pos)
          .then((response) => response.alerts)
          .catch(() => null),
        fetchPrecipitation(pos).catch(() => null),
      ]);
      setPosition(pos);
      setWeather(newWeather);
      setSun(newSun);
      setAlerts(newAlerts);
      setPrecipitation(newPrecipitation);
      setFromStorage(null);
      // Bare været der du står lagres til bruk uten dekning.
      if (!selected) {
        saveLocal<StoredWeather>(WEATHER_KEY, {
          position: pos,
          weather: newWeather,
          sun: newSun,
          alerts: newAlerts,
        });
      }
    } catch (e) {
      // Uten dekning: vis siste lagrede vær der du står i stedet for bare en feilmelding.
      const stored = selected ? null : await loadLocal<StoredWeather>(WEATHER_KEY);
      if (stored) {
        showStored(stored);
      } else {
        setErrorMessage(getErrorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  }, [pointLat, pointLng]);

  function showStored({ data, savedAt: stored }: Stored<StoredWeather>) {
    const cleaned = removePast(data);
    setPosition(cleaned.position);
    setWeather(cleaned.weather);
    setSun(cleaned.sun);
    setAlerts(cleaned.alerts);
    setPrecipitation(null);
    setFromStorage(stored);
  }

  // Når nettet kommer tilbake og skjermen viser lagrede data, hentes nye.
  useEffect(() => {
    if (network.isConnected && fromStorage !== null) {
      loadWeather();
    }
  }, [network.isConnected, loadWeather]);

  // Hentes ved åpning eller nytt punkt, ellers bare på forespørsel (MET-vilkår).
  useEffect(() => {
    setLoading(true);
    loadWeather();
  }, [loadWeather]);

  function showMyLocation() {
    navigation.setParams({ point: undefined });
  }

  async function dragForAOppdatere() {
    setRefreshing(true);
    await loadWeather();
    setRefreshing(false);
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.l }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={dragForAOppdatere} tintColor={colors.accent} />
      }
    >
      <Text style={styles.title}>Været</Text>
      <Text style={styles.subtitle}>
        {isSelectedPoint ? 'Valgt punkt på kartet' : 'Der du står'}
        {position ? ` · ${formatPosition(position.lat, position.lng)}` : ''}
      </Text>
      {isSelectedPoint ? (
        <Pressable onPress={showMyLocation} hitSlop={spacing.s}>
          <Text style={styles.link}>Vis været der du står</Text>
        </Pressable>
      ) : null}

      <OfflineBanner style={styles.section} />

      {weather && fromStorage !== null ? (
        <Text style={[styles.freshness, styles.stored]}>
          Fikk ikke kontakt med MET. Viser været slik det var {formatDateTime(fromStorage)}.
          Dra ned for å prøve igjen.
        </Text>
      ) : null}

      {/* Viser hvor ferske dataene er. */}
      {weather && fromStorage === null ? (
        <Text style={styles.freshness}>
          Hentet fra MET kl. {formatTime(weather.fetchedAt)}
          {weather.fromCache ? ` · nye data tidligst kl. ${formatTime(weather.expiresAt)}` : ''}
        </Text>
      ) : null}

      <ErrorBox message={errorMessage} onRetry={loadWeather} style={styles.section} />

      {weather && position && alerts && alerts.length > 0 ? (
        <AlertBanner
          alerts={alerts}
          onPress={() => navigation.navigate('Alerts', { lat: position.lat, lng: position.lng })}
          style={styles.section}
        />
      ) : null}
      {weather && alerts && alerts.length === 0 ? (
        <Text style={styles.freshness}>
          Ingen farevarsler fra MET {isSelectedPoint ? 'for punktet' : 'der du står'}.
        </Text>
      ) : null}
      {weather && !alerts ? (
        <Text style={styles.freshness}>Farevarsler kunne ikke hentes. Dra ned for å prøve igjen.</Text>
      ) : null}

      {weather ? (
        <SegmentedControl
          options={viewModes}
          selected={viewMode}
          onChange={setViewMode}
          style={styles.section}
        />
      ) : null}

      {weather && viewMode === 'now' ? (
        <>
          <WeatherCard weather={weather.now} style={styles.section} />

          {precipitation ? <PrecipitationCard precipitation={precipitation} style={styles.section} /> : null}

          {sun ? (
            <View style={[styles.card, styles.section]}>
              <InfoRow
                label="Soloppgang"
                value={sun.sunrise ? formatTime(sun.sunrise) : 'Ingen i dag'}
              />
              <InfoRow
                label="Solnedgang"
                value={sun.sunset ? formatTime(sun.sunset) : 'Ingen i dag'}
              />
            </View>
          ) : null}

          <Text style={[styles.label, styles.section]}>Neste timer</Text>
          <View style={styles.hours}>
            {weather.hours.slice(0, 6).map((t) => (
              <View key={t.time} style={styles.time}>
                <Text style={styles.hourLabel}>{formatTime(t.time).slice(0, 2)}</Text>
                <WeatherIcon symbol={t.symbol} size={spacing.l} color={colors.accent} />
                <Text style={styles.hourTemp}>{Math.round(t.temperature)}°</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* Time for time. En overskrift settes inn hver gang datoen skifter. */}
      {weather && viewMode === 'hours' ? (
        <View style={[styles.card, styles.section]}>
          {weather.hours.map((t, i) => {
            const date = localDate(t.time);
            const newDay = i === 0 || date !== localDate(weather.hours[i - 1].time);
            return (
              <View key={t.time}>
                {newDay ? <Text style={styles.dayHeading}>{formatDayName(date)}</Text> : null}
                <HourRow point={t} />
              </View>
            );
          })}
        </View>
      ) : null}

      {weather && viewMode === 'days' ? (
        <View style={[styles.card, styles.section]}>
          <View style={styles.dayHeader}>
            <Text style={[styles.headerText, styles.headerDay]}>Dag</Text>
            <Text style={styles.headerText}>Min / maks · nedbør · vind m/s</Text>
          </View>
          {weather.days.map((d) => (
            <DayRow key={d.date} day={d} />
          ))}
        </View>
      ) : null}

      {/* Kreditering kreves av lisensen (CC BY 4.0) */}
      <Pressable onPress={() => Linking.openURL('https://creativecommons.org/licenses/by/4.0/')}>
        <Text style={styles.attribution}>Værdata fra MET Norway · lisens CC BY 4.0</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  link: {
    ...typography.small,
    color: colors.accent,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginTop: spacing.xs,
  },
  freshness: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  section: {
    marginTop: spacing.m,
  },
  stored: {
    color: colors.danger,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
  },
  hours: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.s,
    padding: spacing.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
  },
  time: {
    alignItems: 'center',
  },
  hourLabel: {
    ...typography.small,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  hourTemp: {
    ...typography.small,
    color: colors.text,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  dayHeading: {
    ...typography.label,
    color: colors.textMuted,
    marginTop: spacing.m,
    marginBottom: spacing.xs,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.m,
    paddingBottom: spacing.xs,
  },
  headerText: {
    ...typography.small,
    color: colors.textMuted,
  },
  headerDay: {
    flex: 1,
  },
  attribution: {
    ...typography.small,
    color: colors.textMuted,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: spacing.l,
  },
});
