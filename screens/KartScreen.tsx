import { useCallback, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { hentLogg } from '../lib/logg';
import { hentMinPosisjon } from '../lib/posisjon';
import { hentFarevarsler } from '../lib/farevarsler';
import { formatDatoTid } from '../lib/format';
import { feilmelding } from '../lib/feilmeldinger';
import { hente } from '../lib/lager';
import type { Farevarsel, GpsPosisjon, LoggInnlegg, Posisjon } from '../typer';
import type { FaneSkjermProps } from '../navigation/typer';
import FeilBoks from '../components/FeilBoks';
import FarevarselBanner from '../components/FarevarselBanner';
import NettBanner from '../components/NettBanner';
import PunktVaerKort from '../components/PunktVaerKort';
import { farger, rom, tekst, radius, hoyde } from '../theme/theme';

const KART_URL = process.env.EXPO_PUBLIC_KART_URL;

// Brukes til appen vet hvor du er: hele Sør-Norge.
const NORGE = { latitude: 61.5, longitude: 9.5, latitudeDelta: 8, longitudeDelta: 8 };
const ZOOM_NAER = { latitudeDelta: 0.05, longitudeDelta: 0.05 };

// Et innlegg der kompilatoren vet at lat og lng ikke er null.
type InnleggMedPosisjon = LoggInnlegg & { lat: number; lng: number };

// Type guard: når funksjonen svarer true, vet TypeScript at innlegget har posisjon.
function harPosisjon(i: LoggInnlegg): i is InnleggMedPosisjon {
  return i.lat != null && i.lng != null;
}

// Kart med topografisk kart fra Kartverket, egen posisjon og logginnlegg
// som har posisjon (f.eks. hvor vilt ble felt).
export default function KartScreen({ navigation }: FaneSkjermProps<'Kart'>) {
  const insets = useSafeAreaInsets();
  const kartRef = useRef<MapView>(null);
  const harSentrert = useRef(false); // kartet sentreres på deg bare første gang
  const [innlegg, setInnlegg] = useState<InnleggMedPosisjon[]>([]);
  const [minPosisjon, setMinPosisjon] = useState<GpsPosisjon | null>(null);
  const [farevarsler, setFarevarsler] = useState<Farevarsel[]>([]);
  // Punktet brukeren har holdt fingeren på, for å se været der.
  const [valgtPunkt, setValgtPunkt] = useState<Posisjon | null>(null);
  const [feil, setFeil] = useState('');

  const hentData = useCallback(async () => {
    setFeil('');
    const meldinger: string[] = [];

    // Posisjon og logg hentes hver for seg: feiler den ene, vises den andre likevel.
    const [posisjon, logg] = await Promise.allSettled([hentMinPosisjon(), hentLogg()]);

    if (posisjon.status === 'fulfilled') {
      setMinPosisjon(posisjon.value);
      // Farevarsler for der du står. Feiler det, vises kartet som vanlig uten banner.
      hentFarevarsler(posisjon.value)
        .then((svar) => setFarevarsler(svar.varsler))
        .catch(() => setFarevarsler([]));
      if (!harSentrert.current) {
        sentrerPa(posisjon.value);
        harSentrert.current = true;
      }
    } else {
      meldinger.push(feilmelding(posisjon.reason));
    }

    if (logg.status === 'fulfilled') {
      setInnlegg(logg.value.filter(harPosisjon));
    } else {
      // Uten dekning: bruk loggen som Logg-fanen lagret sist.
      const lagret = await hente<LoggInnlegg[]>('logg');
      if (lagret) {
        setInnlegg(lagret.data.filter(harPosisjon));
      } else {
        meldinger.push(feilmelding(logg.reason));
      }
    }

    setFeil(meldinger.join('\n'));
  }, []);

  // Henter på nytt hver gang fanen åpnes, så nye logginnlegg kommer med.
  useFocusEffect(
    useCallback(() => {
      hentData();
    }, [hentData])
  );

  // Åpner farevarslene i Vær-fanen. initial: false legger værskjermen under,
  // så tilbakeknappen fører dit.
  function apneFarevarsler(posisjon: Posisjon) {
    navigation.navigate('Vaer', {
      screen: 'Farevarsler',
      params: { lat: posisjon.lat, lng: posisjon.lng },
      initial: false,
    });
  }

  // Vær-fanen med fullt varsel for punktet.
  function visVaerFor(punkt: Posisjon) {
    navigation.navigate('Vaer', { screen: 'VaerHoved', params: { punkt } });
  }

  function sentrerPa(posisjon: Posisjon) {
    kartRef.current?.animateToRegion({
      latitude: posisjon.lat,
      longitude: posisjon.lng,
      ...ZOOM_NAER,
    });
  }

  function gaTilMinPosisjon() {
    if (minPosisjon) sentrerPa(minPosisjon);
  }

  // Detaljskjermen ligger i Logg-fanen. initial: false legger lista under,
  // så tilbakeknappen går til logglista.
  function apneInnlegg(id: string) {
    navigation.navigate('LoggFane', { screen: 'LoggDetalj', params: { id }, initial: false });
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={kartRef}
        style={StyleSheet.absoluteFill}
        initialRegion={NORGE}
        showsUserLocation
        onLongPress={(e) =>
          setValgtPunkt({
            lat: e.nativeEvent.coordinate.latitude,
            lng: e.nativeEvent.coordinate.longitude,
          })
        }
      >
        {KART_URL ? <UrlTile urlTemplate={KART_URL} maximumZ={18} tileSize={256} /> : null}

        {innlegg.map((i) => (
          <Marker
            key={i.id}
            coordinate={{ latitude: i.lat, longitude: i.lng }}
            title={i.tittel}
            description={[formatDatoTid(i.tidspunkt), i.art].filter(Boolean).join(' · ')}
            pinColor={i.felt ? farger.aksent : farger.tekstSvak}
            onCalloutPress={() => apneInnlegg(i.id)}
          />
        ))}

        {valgtPunkt ? (
          <Marker
            coordinate={{ latitude: valgtPunkt.lat, longitude: valgtPunkt.lng }}
            pinColor={farger.varsel}
          />
        ) : null}
      </MapView>

      <View style={[styles.topp, { paddingTop: insets.top + rom.s }]} pointerEvents="box-none">
        <NettBanner style={styles.banner} />
        <FeilBoks melding={feil} onProvIgjen={hentData} />
        {minPosisjon ? (
          <FarevarselBanner
            varsler={farevarsler}
            onTrykk={() => apneFarevarsler(minPosisjon)}
            style={styles.banner}
          />
        ) : null}
        {!feil && innlegg.length === 0 ? (
          <View style={styles.info}>
            <Text style={styles.infoTekst}>
              Ingen logginnlegg med posisjon ennå. Trykk «Bruk min posisjon» når du skriver i loggen.
            </Text>
          </View>
        ) : null}
      </View>

      {valgtPunkt ? (
        <PunktVaerKort
          punkt={valgtPunkt}
          onLukk={() => setValgtPunkt(null)}
          onVisMer={() => visVaerFor(valgtPunkt)}
          onFarevarsler={() => apneFarevarsler(valgtPunkt)}
          style={styles.punktKort}
        />
      ) : (
        <Text style={styles.hint}>Hold fingeren på kartet for å se været der</Text>
      )}

      {minPosisjon && !valgtPunkt ? (
        <Pressable
          style={({ pressed }) => [styles.posisjonKnapp, pressed && styles.trykket]}
          onPress={gaTilMinPosisjon}
          accessibilityLabel="Gå til min posisjon"
        >
          <Ionicons name="locate" size={rom.l} color={farger.aksent} />
        </Pressable>
      ) : null}

      {/* Kreditering kreves av lisensen (CC BY 4.0) */}
      <Text style={styles.kilde}>© Kartverket</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  punktKort: {
    position: 'absolute',
    left: rom.m,
    right: rom.m,
    bottom: rom.xl,
  },
  hint: {
    ...tekst.smatekst,
    position: 'absolute',
    left: rom.m,
    bottom: rom.xl,
    color: farger.tekst,
    backgroundColor: farger.flate,
    paddingHorizontal: rom.s,
    paddingVertical: rom.xs,
    borderRadius: radius.s,
    overflow: 'hidden',
  },
  banner: {
    marginBottom: rom.s,
  },
  container: {
    flex: 1,
    backgroundColor: farger.bakgrunn,
  },
  topp: {
    position: 'absolute',
    top: 0,
    left: rom.m,
    right: rom.m,
  },
  info: {
    padding: rom.m,
    backgroundColor: farger.flate,
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: farger.linje,
  },
  infoTekst: {
    ...tekst.smatekst,
    color: farger.tekst,
  },
  posisjonKnapp: {
    position: 'absolute',
    right: rom.m,
    bottom: rom.xl,
    width: hoyde.ikonknapp,
    height: hoyde.ikonknapp,
    borderRadius: radius.m,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trykket: {
    opacity: 0.7,
  },
  kilde: {
    ...tekst.smatekst,
    position: 'absolute',
    left: rom.s,
    bottom: rom.s,
    color: farger.tekst,
    backgroundColor: farger.flate,
    paddingHorizontal: rom.xs,
  },
});
