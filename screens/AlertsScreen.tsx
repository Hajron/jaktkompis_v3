import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Linking } from 'react-native';
import { fetchAlerts, levelLabel } from '../lib/alerts';
import { getErrorMessage } from '../lib/errors';
import { formatDateTime } from '../lib/format';
import Loading from '../components/Loading';
import ErrorBox from '../components/ErrorBox';
import EmptyState from '../components/EmptyState';
import { colors, alertLevels, spacing, typography, radius } from '../theme/theme';
import type { WeatherAlert } from '../types';
import type { WeatherScreenProps } from '../navigation/types';

// Alle aktive farevarsler for en posisjon, med beskrivelse og råd fra MET.
export default function AlertsScreen({ route }: WeatherScreenProps<'Alerts'>) {
  const { lat, lng } = route.params;
  const [alerts, setAlerts] = useState<WeatherAlert[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const load = useCallback(async () => {
    setErrorMessage('');
    try {
      const response = await fetchAlerts({ lat, lng });
      setAlerts(response.alerts);
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <Loading />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ErrorBox message={errorMessage} onRetry={load} />

      {alerts && alerts.length === 0 ? (
        <EmptyState icon="checkmark-circle-outline" text="Ingen aktive farevarsler fra MET her." />
      ) : null}

      {alerts?.map((v) => (
        <AlertCard key={v.id} alert={v} />
      ))}

      <Text style={styles.attribution}>Farevarsler fra MET Norway · lisens CC BY 4.0</Text>
    </ScrollView>
  );
}

function AlertCard({ alert }: { alert: WeatherAlert }) {
  const color = alertLevels[alert.level];

  return (
    <View style={[styles.card, { borderColor: color.border }]}>
      <View style={[styles.cardTop, { backgroundColor: color.background }]}>
        <Text style={[styles.level, { color: color.text }]}>
          {levelLabel[alert.level]} nivå · {alert.name}
        </Text>
        {alert.area ? <Text style={[styles.area, { color: color.text }]}>{alert.area}</Text> : null}
      </View>

      <View style={styles.cardContent}>
        {alert.from && alert.to ? (
          <Text style={styles.time}>
            {formatDateTime(alert.from)} – {formatDateTime(alert.to)}
          </Text>
        ) : null}
        {alert.severity ? <Text style={styles.severity}>{alert.severity}</Text> : null}
        <Section title="Varsel" text={alert.description} />
        <Section title="Konsekvenser" text={alert.consequences} />
        <Section title="Råd" text={alert.row} />
        {alert.link ? (
          <Pressable onPress={() => Linking.openURL(alert.link as string)} hitSlop={spacing.s}>
            <Text style={styles.link}>Les mer hos MET</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Section({ title, text: content }: { title: string; text: string | null }) {
  if (!content) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionText}>{content}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.m,
    paddingBottom: spacing.xl,
  },
  card: {
    marginBottom: spacing.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderLeftWidth: spacing.xs,
    borderRadius: radius.m,
    overflow: 'hidden',
  },
  cardTop: {
    padding: spacing.m,
  },
  level: {
    ...typography.heading,
  },
  area: {
    ...typography.small,
    marginTop: spacing.xs,
  },
  cardContent: {
    padding: spacing.m,
  },
  time: {
    ...typography.small,
    color: colors.textMuted,
  },
  severity: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginTop: spacing.s,
  },
  section: {
    marginTop: spacing.m,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  sectionText: {
    ...typography.body,
    color: colors.text,
  },
  link: {
    ...typography.body,
    color: colors.accent,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginTop: spacing.m,
  },
  attribution: {
    ...typography.small,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.m,
  },
});
