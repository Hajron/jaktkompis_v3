import { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/TeamContext';
import { View, Text, FlatList, StyleSheet, Pressable, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { fetchLog } from '../lib/log';
import { getErrorMessage } from '../lib/errors';
import { LOG_KEY, loadLocal, saveLocal } from '../lib/storage';
import { formatDateTime } from '../lib/format';
import type { LogEntry } from '../types';
import type { LogScreenProps } from '../navigation/types';
import LogCard from '../components/LogCard';
import Loading from '../components/Loading';
import ErrorBox from '../components/ErrorBox';
import EmptyState from '../components/EmptyState';
import OfflineBanner from '../components/OfflineBanner';
import SegmentedControl from '../components/SegmentedControl';
import { colors, spacing, typography, radius, sizes } from '../theme/theme';

type ViewMode = 'mine' | 'team';

const viewModes: { value: ViewMode; label: string }[] = [
  { value: 'mine', label: 'Mine' },
  { value: 'team', label: 'Delt i laget' },
];

// DEL 2: Read – liste over brukerens logginnlegg, og det lagkameratene har delt.
export default function LogScreen({ navigation }: LogScreenProps<'LogList'>) {
  const insets = useSafeAreaInsets();
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fromStorage, setFromStorage] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('mine');
  const { user } = useAuth();
  const { team, nameFor } = useJaktlag();

  const loadEntries = useCallback(async () => {
    setErrorMessage('');
    try {
      const list = await fetchLog();
      setEntries(list);
      setFromStorage(null);
      saveLocal(LOG_KEY, list);
    } catch (e) {
      // Uten dekning: vis loggen slik den var sist, så den kan leses i skogen.
      const stored = await loadLocal<LogEntry[]>(LOG_KEY);
      if (stored) {
        setEntries(stored.data);
        setFromStorage(stored.savedAt);
      } else {
        // DEL 6: feilen vises i ErrorBox, appen krasjer ikke
        setErrorMessage(getErrorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Henter ved første visning og hver gang skjermen får fokus igjen.
  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  async function dragForAOppdatere() {
    setRefreshing(true);
    await loadEntries();
    setRefreshing(false);
  }

  if (loading) {
    return <Loading />;
  }

  // Databasen gir både egne og delte innlegg. Lista deles i to her.
  const showingTeam = team !== null && viewMode === 'team';
  const visibleEntries = entries.filter((i) =>
    showingTeam ? i.ownerId !== user?.id : i.ownerId === user?.id
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Jaktlogg</Text>
          <Text style={styles.subtitle}>
            {visibleEntries.length === 1 ? '1 innlegg' : `${visibleEntries.length} innlegg`}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
          onPress={() => navigation.navigate('LogForm')}
          accessibilityLabel="Nytt logginnlegg"
        >
          <Ionicons name="add" size={spacing.l} color={colors.surface} />
        </Pressable>
      </View>

      <OfflineBanner style={styles.errorBox} />
      {fromStorage !== null ? (
        <Text style={styles.stored}>
          Viser loggen slik den var {formatDateTime(fromStorage)}. Endringer krever nett.
        </Text>
      ) : null}
      <ErrorBox message={errorMessage} onRetry={loadEntries} style={styles.errorBox} />

      {team ? (
        <SegmentedControl
          options={viewModes}
          selected={viewMode}
          onChange={setViewMode}
          style={styles.errorBox}
        />
      ) : null}

      <FlatList
        data={visibleEntries}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LogCard
            entry={item}
            sharedBy={showingTeam ? nameFor(item.ownerId) : null}
            onPress={() => navigation.navigate('LogDetail', { id: item.id })}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={dragForAOppdatere}
            tintColor={colors.accent}
          />
        }
        ListEmptyComponent={
          // DEL 6: egen tilstand når det ikke finnes data
          errorMessage ? null : showingTeam ? (
            <EmptyState
              icon="people-outline"
              text="Ingen i laget har delt innlegg ennå."
            />
          ) : (
            <EmptyState
              icon="book-outline"
              text="Ingen innlegg ennå. Trykk + for å skrive ditt første."
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.m,
    paddingTop: spacing.l,
    paddingBottom: spacing.m,
  },
  headerText: {
    flex: 1,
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
  addButton: {
    width: sizes.iconButton,
    height: sizes.iconButton,
    borderRadius: radius.m,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonPressed: {
    opacity: 0.7,
  },
  errorBox: {
    marginHorizontal: spacing.m,
    marginBottom: spacing.s,
  },
  stored: {
    ...typography.small,
    color: colors.danger,
    marginHorizontal: spacing.m,
    marginBottom: spacing.s,
  },
});
