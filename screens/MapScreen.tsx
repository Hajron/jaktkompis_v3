import { useCallback, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { fetchLog } from '../lib/log';
import { getMyPosition } from '../lib/location';
import { fetchAlerts } from '../lib/alerts';
import { shareMyPosition, fetchSharedPositions, deleteMyPosition } from '../lib/sharedPositions';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/TeamContext';
import { formatDateTime, formatTime, formatTimeAgo } from '../lib/format';
import { getErrorMessage } from '../lib/errors';
import { LOG_KEY, loadLocal } from '../lib/storage';
import type { SharedPosition, WeatherAlert, GpsPosition, LogEntry, Position } from '../types';
import type { TabScreenProps } from '../navigation/types';
import ErrorBox from '../components/ErrorBox';
import AlertBanner from '../components/AlertBanner';
import OfflineBanner from '../components/OfflineBanner';
import PointWeatherCard from '../components/PointWeatherCard';
import SharePositionPanel from '../components/SharePositionPanel';
import { colors, spacing, typography, radius, sizes } from '../theme/theme';

const MAP_TILE_URL = process.env.EXPO_PUBLIC_KART_URL;

// Før posisjonen er kjent: hele Sør-Norge.
const NORWAY = { latitude: 61.5, longitude: 9.5, latitudeDelta: 8, longitudeDelta: 8 };
const ZOOM_CLOSE = { latitudeDelta: 0.05, longitudeDelta: 0.05 };

// Eldre enn dette vises som grå markør.
const STALE_MINUTES = 30;

function isStale(p: SharedPosition): boolean {
  return Date.now() - Date.parse(p.sharedAt) > STALE_MINUTES * 60 * 1000;
}

// Et innlegg der kompilatoren vet at lat og lng ikke er null.
type EntryWithPosition = LogEntry & { lat: number; lng: number };

// Type guard: når funksjonen svarer true, vet TypeScript at innlegget har posisjon.
function hasPosition(i: LogEntry): i is EntryWithPosition {
  return i.lat != null && i.lng != null;
}

// Kart med Kartverket-topo, egen posisjon, logginnlegg og lagets delte posisjoner.
export default function MapScreen({ navigation }: TabScreenProps<'MapTab'>) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const hasCentered = useRef(false); // kartet sentreres på deg bare første gang
  const [entries, setEntries] = useState<EntryWithPosition[]>([]);
  const [myPosition, setMyPosition] = useState<GpsPosition | null>(null);
  const [alerts, setAlerts] = useState<WeatherAlert[]>([]);
  // Punktet brukeren har holdt fingeren på, for å se været der.
  const [selectedPoint, setSelectedPoint] = useState<Position | null>(null);
  const { user } = useAuth();
  const { team, nameFor } = useJaktlag();
  const [sharedPositions, setSharedPositions] = useState<SharedPosition[]>([]);
  const [sharing, setSharing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadData = useCallback(async () => {
    setErrorMessage('');
    const messages: string[] = [];

    // Hentes hver for seg: feiler én, vises den andre.
    const [position, log] = await Promise.allSettled([getMyPosition(), fetchLog()]);

    if (position.status === 'fulfilled') {
      setMyPosition(position.value);
      // Farevarsler der du står. Feil gir bare ingen banner.
      fetchAlerts(position.value)
        .then((response) => setAlerts(response.alerts))
        .catch(() => setAlerts([]));
      if (!hasCentered.current) {
        centerOn(position.value);
        hasCentered.current = true;
      }
    } else {
      messages.push(getErrorMessage(position.reason));
    }

    if (log.status === 'fulfilled') {
      setEntries(log.value.filter(hasPosition));
    } else {
      // Uten dekning: loggen som sist ble lagret.
      const stored = await loadLocal<LogEntry[]>(LOG_KEY);
      if (stored) {
        setEntries(stored.data.filter(hasPosition));
      } else {
        messages.push(getErrorMessage(log.reason));
      }
    }

    setErrorMessage(messages.join('\n'));
  }, []);

  const loadPositions = useCallback(async () => {
    if (!team) {
      setSharedPositions([]);
      return;
    }
    try {
      setSharedPositions(await fetchSharedPositions());
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    }
  }, [team]);

  // Henter på nytt hver gang fanen åpnes, så nye logginnlegg kommer med.
  useFocusEffect(
    useCallback(() => {
      loadData();
      loadPositions();
    }, [loadData, loadPositions])
  );

  // Bekreftelse med advarsel hver gang, så deling alltid er et bevisst valg.
  function confirmShare() {
    if (!team) return;
    Alert.alert(
      'Del posisjonen din?',
      `Alle i «${team.name}» ser hvor du er nå, med tidspunkt. Posisjonen følger ikke med når ` +
        'du flytter deg, og GPS kan bomme med mange meter.\n\nBruk aldri delte posisjoner til ' +
        'å avgjøre skuddretning eller om det er trygt å skyte. Avtal poster og hold kontakt med laget.',
      [
        { text: 'Avbryt', style: 'cancel' },
        { text: 'Del posisjon', onPress: sharePosition },
      ]
    );
  }

  async function sharePosition() {
    if (!user) return;
    setSharing(true);
    try {
      await shareMyPosition(user.id);
      await loadPositions();
    } catch (e) {
      Alert.alert('Kunne ikke dele posisjonen', getErrorMessage(e));
    } finally {
      setSharing(false);
    }
  }

  async function stopSharing() {
    if (!user) return;
    setSharing(true);
    try {
      await deleteMyPosition(user.id);
      await loadPositions();
    } catch (e) {
      Alert.alert('Noe gikk galt', getErrorMessage(e));
    } finally {
      setSharing(false);
    }
  }

  const myShare = sharedPositions.find((p) => p.userId === user?.id) ?? null;
  const otherPositions = sharedPositions.filter((p) => p.userId !== user?.id);

  // Farevarsler i Vær-fanen. initial: false legger værskjermen under.
  function openAlerts(position: Position) {
    navigation.navigate('WeatherTab', {
      screen: 'Alerts',
      params: { lat: position.lat, lng: position.lng },
      initial: false,
    });
  }

  // Vær-fanen med fullt varsel for punktet.
  function showWeatherFor(point: Position) {
    navigation.navigate('WeatherTab', { screen: 'WeatherMain', params: { point } });
  }

  function centerOn(position: Position) {
    mapRef.current?.animateToRegion({
      latitude: position.lat,
      longitude: position.lng,
      ...ZOOM_CLOSE,
    });
  }

  function goToMyPosition() {
    if (myPosition) centerOn(myPosition);
  }

  // Detalj i Logg-fanen. initial: false legger lista under.
  function openEntry(id: string) {
    navigation.navigate('LogTab', { screen: 'LogDetail', params: { id }, initial: false });
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={NORWAY}
        showsUserLocation
        onLongPress={(e) =>
          setSelectedPoint({
            lat: e.nativeEvent.coordinate.latitude,
            lng: e.nativeEvent.coordinate.longitude,
          })
        }
      >
        {MAP_TILE_URL ? <UrlTile urlTemplate={MAP_TILE_URL} maximumZ={18} tileSize={256} /> : null}

        {entries.map((i) => (
          <Marker
            key={i.id}
            coordinate={{ latitude: i.lat, longitude: i.lng }}
            title={i.title}
            description={[formatDateTime(i.time), i.species].filter(Boolean).join(' · ')}
            pinColor={i.harvested ? colors.accent : colors.textMuted}
            onCalloutPress={() => openEntry(i.id)}
          />
        ))}

        {sharedPositions.map((p) => (
          <Marker
            key={`pos-${p.userId}`}
            coordinate={{ latitude: p.lat, longitude: p.lng }}
            title={p.userId === user?.id ? 'Din delte posisjon' : nameFor(p.userId) ?? 'En i laget'}
            description={
              `Delt kl. ${formatTime(p.sharedAt)} (${formatTimeAgo(p.sharedAt)})` +
              (p.accuracy != null ? ` · ±${Math.round(p.accuracy)} m` : '') +
              ' · Kan være feil'
            }
            pinColor={isStale(p) ? colors.textMuted : colors.team}
          />
        ))}

        {selectedPoint ? (
          <Marker
            coordinate={{ latitude: selectedPoint.lat, longitude: selectedPoint.lng }}
            pinColor={colors.danger}
          />
        ) : null}
      </MapView>

      <View style={[styles.overlayTop, { paddingTop: insets.top + spacing.s }]} pointerEvents="box-none">
        <OfflineBanner style={styles.banner} />
        <ErrorBox message={errorMessage} onRetry={loadData} />
        {team ? (
          <SharePositionPanel
            myShare={myShare}
            otherCount={otherPositions.length}
            submitting={sharing}
            onShare={confirmShare}
            onStop={stopSharing}
            onRefresh={loadPositions}
            style={styles.banner}
          />
        ) : null}
        {myPosition ? (
          <AlertBanner
            alerts={alerts}
            onPress={() => openAlerts(myPosition)}
            style={styles.banner}
          />
        ) : null}
        {!errorMessage && entries.length === 0 ? (
          <View style={styles.info}>
            <Text style={styles.infoText}>
              Ingen logginnlegg med posisjon ennå. Trykk «Bruk min posisjon» når du skriver i loggen.
            </Text>
          </View>
        ) : null}
      </View>

      {selectedPoint ? (
        <PointWeatherCard
          point={selectedPoint}
          onClose={() => setSelectedPoint(null)}
          onShowMore={() => showWeatherFor(selectedPoint)}
          onAlerts={() => openAlerts(selectedPoint)}
          style={styles.pointCard}
        />
      ) : (
        <Text style={styles.hint}>Hold fingeren på kartet for å se været der</Text>
      )}

      {myPosition && !selectedPoint ? (
        <Pressable
          style={({ pressed }) => [styles.positionButton, pressed && styles.pressed]}
          onPress={goToMyPosition}
          accessibilityLabel="Gå til min posisjon"
        >
          <Ionicons name="locate" size={spacing.l} color={colors.accent} />
        </Pressable>
      ) : null}

      {/* Kreditering kreves av lisensen (CC BY 4.0) */}
      <Text style={styles.attribution}>© Kartverket</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pointCard: {
    position: 'absolute',
    left: spacing.m,
    right: spacing.m,
    bottom: spacing.xl,
  },
  hint: {
    ...typography.small,
    position: 'absolute',
    left: spacing.m,
    bottom: spacing.xl,
    color: colors.text,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs,
    borderRadius: radius.s,
    overflow: 'hidden',
  },
  banner: {
    marginBottom: spacing.s,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  overlayTop: {
    position: 'absolute',
    top: 0,
    left: spacing.m,
    right: spacing.m,
  },
  info: {
    padding: spacing.m,
    backgroundColor: colors.surface,
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    ...typography.small,
    color: colors.text,
  },
  positionButton: {
    position: 'absolute',
    right: spacing.m,
    bottom: spacing.xl,
    width: sizes.iconButton,
    height: sizes.iconButton,
    borderRadius: radius.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  attribution: {
    ...typography.small,
    position: 'absolute',
    left: spacing.s,
    bottom: spacing.s,
    color: colors.text,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
  },
});
