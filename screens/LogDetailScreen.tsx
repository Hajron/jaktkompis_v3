import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { fetchLogEntry, deleteLog } from '../lib/log';
import { getErrorMessage } from '../lib/errors';
import type { LogEntry } from '../types';
import type { LogScreenProps } from '../navigation/types';
import { formatDateTime, formatPosition } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/TeamContext';
import InfoRow from '../components/InfoRow';
import WeatherCard from '../components/WeatherCard';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBox from '../components/ErrorBox';
import { colors, spacing, typography, radius } from '../theme/theme';

// DEL 2: Read (ett innlegg) og Delete. Bare id sendes i navigasjonen.
export default function LogDetailScreen({ route, navigation }: LogScreenProps<'LogDetail'>) {
  const { id } = route.params;
  const { user } = useAuth();
  const { nameFor } = useJaktlag();
  const [entry, setEntry] = useState<LogEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadEntry = useCallback(async () => {
    setErrorMessage('');
    try {
      setEntry(await fetchLogEntry(id));
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadEntry();
    }, [loadEntry])
  );

  // Spør før sletting – det kan ikke angres.
  function confirmDelete() {
    Alert.alert(
      'Slette innlegget?',
      `«${entry?.title ?? ''}» slettes for godt.`,
      [
        { text: 'Avbryt', style: 'cancel' },
        { text: 'Slett', style: 'destructive', onPress: handleDelete },
      ]
    );
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteLog(id);
      navigation.goBack();
    } catch (e) {
      setDeleting(false);
      Alert.alert('Kunne ikke slette', getErrorMessage(e));
    }
  }

  if (loading) {
    return <Loading />;
  }

  if (!entry) {
    return (
      <View style={styles.container}>
        <ErrorBox message={errorMessage} onRetry={loadEntry} style={styles.errorBox} />
      </View>
    );
  }

  // Delte innlegg kan bare leses. RLS stopper endring uansett.
  const isOwner = entry.ownerId === user?.id;
  const visibility = isOwner
    ? entry.sharedWithTeam
      ? 'Delt med laget'
      : 'Privat'
    : `Delt av ${nameFor(entry.ownerId) ?? 'en i laget'}`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ErrorBox message={errorMessage} onRetry={loadEntry} style={styles.errorBox} />

      <Text style={styles.title}>{entry.title}</Text>
      {entry.harvested ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Felt vilt</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <InfoRow label="Tidspunkt" value={formatDateTime(entry.time)} />
        <InfoRow label="Synlig for" value={visibility} />
        <InfoRow label="Art" value={entry.species} />
        <InfoRow label="Antall" value={entry.count} />
        <InfoRow
          label="Posisjon"
          value={
            entry.lat != null && entry.lng != null
              ? formatPosition(entry.lat, entry.lng)
              : null
          }
        />
      </View>

      {entry.weather ? (
        <View style={styles.weatherSection}>
          <Text style={styles.label}>Været da innlegget ble lagret</Text>
          <WeatherCard weather={entry.weather} />
        </View>
      ) : null}

      {entry.note ? (
        <View style={styles.noteBox}>
          <Text style={styles.label}>Notat</Text>
          <Text style={styles.note}>{entry.note}</Text>
        </View>
      ) : null}

      {isOwner ? (
        <View style={styles.buttons}>
          <Button
            title="Rediger"
            variant="outline"
            onPress={() => navigation.navigate('LogForm', { id })}
            disabled={deleting}
          />
          <Button
            title="Slett innlegget"
            variant="danger"
            onPress={confirmDelete}
            loading={deleting}
            style={styles.deleteButton}
          />
        </View>
      ) : null}
    </ScrollView>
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
  errorBox: {
    margin: spacing.m,
  },
  title: {
    ...typography.title,
    color: colors.text,
    marginTop: spacing.s,
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: spacing.s,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs,
    backgroundColor: colors.accentLight,
    borderRadius: radius.s,
  },
  badgeText: {
    ...typography.small,
    color: colors.accent,
    fontWeight: '600',
  },
  card: {
    marginTop: spacing.l,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m,
  },
  weatherSection: {
    marginTop: spacing.m,
  },
  noteBox: {
    marginTop: spacing.m,
    padding: spacing.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.s,
  },
  note: {
    ...typography.body,
    color: colors.text,
  },
  buttons: {
    marginTop: spacing.l,
  },
  deleteButton: {
    marginTop: spacing.s,
  },
});
