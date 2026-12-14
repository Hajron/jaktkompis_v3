import { useEffect, useState } from 'react';
import {
  View, Text, Switch, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { fetchLogEntry, createLog, updateLog } from '../lib/log';
import { getMyPosition } from '../lib/location';
import { fetchWeather, createWeatherSnapshot } from '../lib/weather';
import { formatPosition } from '../lib/format';
import { getErrorMessage } from '../lib/errors';
import { useJaktlag } from '../context/TeamContext';
import type { LogEntryInput, LogEntry, Position, WeatherSnapshot } from '../types';
import type { LogScreenProps } from '../navigation/types';
import WeatherCard from '../components/WeatherCard';
import TextField from '../components/TextField';
import Button from '../components/Button';
import ErrorBox from '../components/ErrorBox';
import Loading from '../components/Loading';
import { colors, spacing, typography, radius } from '../theme/theme';

const MAX_TITLE = 80;
const MAX_SPECIES = 50;
const MAX_NOTE = 1000;

type FormErrors = { title?: string; species?: string; count?: string; note?: string };

// DEL 2 + 5: samme skjema for Create og Update. Med id = redigering.
export default function LogFormScreen({ route, navigation }: LogScreenProps<'LogForm'>) {
  const id = route.params?.id;
  const isEditing = Boolean(id);

  const [title, setTitle] = useState('');
  const [species, setSpecies] = useState('');
  const [harvested, setHarvested] = useState(false);
  const [sharedWithTeam, setSharedWithTeam] = useState(false);
  const { team } = useJaktlag();
  const [count, setCount] = useState(''); // tekst i feltet, gjøres om til tall ved lagring
  const [note, setNote] = useState('');

  // DEL 3: valgfri posisjon (GPS) og vær (MET) på innlegget
  const [position, setPosition] = useState<Position | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [fetchingPosition, setFetchingPosition] = useState(false);
  const [fetchingWeather, setFetchingWeather] = useState(false);
  const [extraError, setExtraError] = useState('');

  // Originalen beholdes, så felt skjemaet ikke viser ikke blir null.
  const [original, setOriginal] = useState<LogEntry | null>(null);

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);

  // Fyller skjemaet med eksisterende verdier ved redigering.
  useEffect(() => {
    // Sjekker id direkte (ikke isEditing): da vet TypeScript at id er string.
    if (!id) return;

    // id som parameter: funksjonen løftes (hoisting), så sjekken over gjelder ikke inni.
    async function loadExisting(entryId: string) {
      try {
        const entry = await fetchLogEntry(entryId);
        setOriginal(entry);
        setTitle(entry.title);
        setSpecies(entry.species ?? '');
        setHarvested(entry.harvested);
        setSharedWithTeam(entry.sharedWithTeam);
        setCount(entry.count != null ? String(entry.count) : '');
        setNote(entry.note ?? '');
        setPosition(
          entry.lat != null && entry.lng != null ? { lat: entry.lat, lng: entry.lng } : null
        );
        setWeather(entry.weather);
      } catch (e) {
        setServerError(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    }

    loadExisting(id);
  }, [id]);

  // DEL 5: validering før innsending. Reglene speiler check-reglene i databasen.
  function validateForm() {
    const newErrors: FormErrors = {};
    const t = title.trim();

    if (!t) {
      newErrors.title = 'Tittel må fylles ut';
    } else if (t.length < 2) {
      newErrors.title = 'Tittelen må være minst 2 tegn';
    } else if (t.length > MAX_TITLE) {
      newErrors.title = `Tittelen kan være maks ${MAX_TITLE} tegn`;
    }

    if (species.trim().length > MAX_SPECIES) {
      newErrors.species = `Art kan være maks ${MAX_SPECIES} tegn`;
    }

    const a = count.trim();
    if (a && (!/^\d+$/.test(a) || Number(a) < 1)) {
      newErrors.count = 'Antall må være et helt tall større enn 0';
    }

    if (note.length > MAX_NOTE) {
      newErrors.note = `Notatet kan være maks ${MAX_NOTE} tegn`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function applyMyPosition() {
    setFetchingPosition(true);
    setExtraError('');
    try {
      const pos = await getMyPosition();
      setPosition({ lat: pos.lat, lng: pos.lng });
    } catch (e) {
      setExtraError(getErrorMessage(e));
    } finally {
      setFetchingPosition(false);
    }
  }

  // Været trenger en posisjon. Er ingen valgt ennå, hentes GPS-posisjonen først.
  async function addWeather() {
    setFetchingWeather(true);
    setExtraError('');
    try {
      let pos = position;
      if (!pos) {
        const gps = await getMyPosition();
        pos = { lat: gps.lat, lng: gps.lng };
        setPosition(pos);
      }
      const { now } = await fetchWeather(pos.lat, pos.lng);
      setWeather(createWeatherSnapshot(now));
    } catch (e) {
      setExtraError(getErrorMessage(e));
    } finally {
      setFetchingWeather(false);
    }
  }

  async function save() {
    if (!validateForm()) return;

    setSaving(true);
    setServerError('');

    const entry: LogEntryInput = {
      ...original, // beholder tidspunkt, posisjon og vær ved redigering
      title: title.trim(),
      species: species.trim(),
      harvested,
      count: count.trim() ? Number(count.trim()) : null,
      note: note.trim(),
      lat: position?.lat ?? null,
      lng: position?.lng ?? null,
      weather,
      // Uten lag kan ingenting deles. Da lagres innlegget som privat.
      sharedWithTeam: team ? sharedWithTeam : false,
    };

    try {
      if (id) {
        await updateLog(id, entry);
      } else {
        await createLog(entry);
      }
      // Lista og detaljskjermen henter på nytt når de får fokus.
      navigation.goBack();
    } catch (e) {
      setServerError(getErrorMessage(e));
      setSaving(false);
    }
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Tittel"
          value={title}
          onChangeText={setTitle}
          error={errors.title}
          placeholder="F.eks. Morgenpost ved Storhaugen"
          maxLength={MAX_TITLE}
        />

        <TextField
          label="Art (valgfritt)"
          value={species}
          onChangeText={setSpecies}
          error={errors.species}
          placeholder="Elg, rådyr, rype …"
        />

        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>Felt vilt</Text>
            <Text style={styles.switchHint}>Slå på hvis du felte noe</Text>
          </View>
          <Switch
            value={harvested}
            onValueChange={setHarvested}
            trackColor={{ true: colors.accent, false: colors.border }}
          />
        </View>

        <TextField
          label="Antall (valgfritt)"
          value={count}
          onChangeText={setCount}
          error={errors.count}
          placeholder="1"
          keyboardType="number-pad"
        />

        <TextField
          label="Notat (valgfritt)"
          value={note}
          onChangeText={setNote}
          error={errors.note}
          placeholder="Vær, vind, observasjoner …"
          multiline
        />
        <Text style={styles.counter}>
          {note.length}/{MAX_NOTE}
        </Text>

        <Text style={styles.sectionLabel}>Posisjon og vær (valgfritt)</Text>

        {position ? (
          <View style={styles.selectedRow}>
            <Text style={styles.selectedText}>{formatPosition(position.lat, position.lng)}</Text>
            <Pressable onPress={() => setPosition(null)} hitSlop={spacing.s}>
              <Text style={styles.remove}>Fjern</Text>
            </Pressable>
          </View>
        ) : (
          <Button
            title="Bruk min posisjon"
            variant="outline"
            onPress={applyMyPosition}
            loading={fetchingPosition}
            style={styles.extraButton}
          />
        )}

        {weather ? (
          <View>
            <WeatherCard weather={weather} style={styles.weatherCard} />
            <Pressable onPress={() => setWeather(null)} hitSlop={spacing.s} style={styles.removeWeather}>
              <Text style={styles.remove}>Fjern været</Text>
            </Pressable>
          </View>
        ) : (
          <Button
            title="Legg til været nå"
            variant="outline"
            onPress={addWeather}
            loading={fetchingWeather}
            style={styles.extraButton}
          />
        )}

        <ErrorBox message={extraError} style={styles.serverError} />

        {/* Vises bare for den som er med i et lag. Standard er privat. */}
        {team ? (
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchTitle}>Del med laget</Text>
              <Text style={styles.switchHint}>
                {sharedWithTeam
                  ? `Alle i «${team.name}» kan lese innlegget. Bare du kan endre det.`
                  : 'Innlegget er privat. Bare du ser det.'}
              </Text>
            </View>
            <Switch
              value={sharedWithTeam}
              onValueChange={setSharedWithTeam}
              trackColor={{ true: colors.accent, false: colors.border }}
            />
          </View>
        ) : null}

        <ErrorBox message={serverError} style={styles.serverError} />

        <Button
          title={isEditing ? 'Lagre endringer' : 'Lagre innlegg'}
          onPress={save}
          loading={saving}
          style={styles.button}
        />
      </ScrollView>
    </KeyboardAvoidingView>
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.m,
    padding: spacing.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.s,
  },
  switchText: {
    flex: 1,
  },
  switchTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  switchHint: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.xs / 2,
  },
  counter: {
    ...typography.small,
    color: colors.textMuted,
    textAlign: 'right',
    marginTop: spacing.xs,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginTop: spacing.l,
  },
  extraButton: {
    marginTop: spacing.s,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.s,
    padding: spacing.m,
    backgroundColor: colors.accentLight,
    borderRadius: radius.s,
  },
  selectedText: {
    ...typography.body,
    color: colors.accent,
    fontWeight: '600',
  },
  remove: {
    ...typography.small,
    color: colors.danger,
    fontWeight: '600',
  },
  weatherCard: {
    marginTop: spacing.s,
  },
  removeWeather: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
  },
  serverError: {
    marginTop: spacing.m,
  },
  button: {
    marginTop: spacing.l,
  },
});
