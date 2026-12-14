import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { fetchLog } from '../lib/log';
import { formatDate } from '../lib/format';
import { getErrorMessage } from '../lib/errors';
import type { LogEntry } from '../types';
import InfoRow from '../components/InfoRow';
import Button from '../components/Button';
import ErrorBox from '../components/ErrorBox';
import { colors, spacing, typography, radius } from '../theme/theme';

// Konto, en liten oppsummering av jaktloggen og utlogging.
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const [entries, setEntries] = useState<LogEntry[] | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const loadEntries = useCallback(async () => {
    setErrorMessage('');
    try {
      // Loggen inneholder også innlegg delt av laget. Her telles bare egne.
      const all = await fetchLog();
      setEntries(all.filter((i) => i.ownerId === user?.id));
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  async function handleSignOut() {
    try {
      await signOut();
    } catch (e) {
      Alert.alert('Noe gikk galt', getErrorMessage(e));
    }
  }

  // Oppsummeringen regnes ut fra loggen. fetchLog sorterer nyeste først.
  const harvestedCount = entries?.filter((i) => i.harvested).length ?? 0;
  const latestEntry = entries?.[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.l }]}
    >
      <Text style={styles.title}>Profil</Text>
      <Text style={styles.subtitle}>{user?.email}</Text>

      <Text style={[styles.label, styles.section]}>Jaktloggen din</Text>
      <ErrorBox message={errorMessage} onRetry={loadEntries} style={styles.errorMessage} />
      {entries ? (
        <View style={styles.card}>
          <InfoRow label="Innlegg" value={String(entries.length)} />
          <InfoRow label="Felt vilt" value={String(harvestedCount)} />
          <InfoRow
            label="Siste innlegg"
            value={latestEntry ? formatDate(latestEntry.time) : 'Ingen ennå'}
          />
        </View>
      ) : null}

      <Text style={[styles.label, styles.section]}>Datakilder</Text>
      <Text style={styles.sources}>
        Værdata fra MET Norway og kart fra Kartverket, begge lisensiert CC BY 4.0.
      </Text>

      <Button title="Logg ut" variant="danger" onPress={handleSignOut} style={styles.signOut} />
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
  label: {
    ...typography.label,
    color: colors.textMuted,
  },
  section: {
    marginTop: spacing.l,
  },
  errorMessage: {
    marginTop: spacing.s,
  },
  card: {
    marginTop: spacing.s,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m,
  },
  sources: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.s,
  },
  signOut: {
    marginTop: spacing.xl,
  },
});
