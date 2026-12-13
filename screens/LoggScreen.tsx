import { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/JaktlagContext';
import { View, Text, FlatList, StyleSheet, Pressable, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { hentLogg } from '../lib/logg';
import { feilmelding } from '../lib/feilmeldinger';
import { hente, lagre } from '../lib/lager';
import { formatDatoTid } from '../lib/format';
import type { LoggInnlegg } from '../typer';
import type { LoggSkjermProps } from '../navigation/typer';
import LoggKort from '../components/LoggKort';
import Laster from '../components/Laster';
import FeilBoks from '../components/FeilBoks';
import TomTilstand from '../components/TomTilstand';
import NettBanner from '../components/NettBanner';
import Segmentvelger from '../components/Segmentvelger';
import { farger, rom, tekst, radius, hoyde } from '../theme/theme';

type Visning = 'mine' | 'laget';

const visninger: { verdi: Visning; tekst: string }[] = [
  { verdi: 'mine', tekst: 'Mine' },
  { verdi: 'laget', tekst: 'Delt i laget' },
];

// DEL 2: Read – liste over brukerens logginnlegg, og det lagkameratene har delt.
export default function LoggScreen({ navigation }: LoggSkjermProps<'Logg'>) {
  const insets = useSafeAreaInsets();
  const [innlegg, setInnlegg] = useState<LoggInnlegg[]>([]);
  const [laster, setLaster] = useState(true);
  const [oppdaterer, setOppdaterer] = useState(false);
  const [feil, setFeil] = useState('');
  const [fraLager, setFraLager] = useState<number | null>(null);
  const [visning, setVisning] = useState<Visning>('mine');
  const { bruker } = useAuth();
  const { lag, navnFor } = useJaktlag();

  const hentInnlegg = useCallback(async () => {
    setFeil('');
    try {
      const liste = await hentLogg();
      setInnlegg(liste);
      setFraLager(null);
      lagre('logg', liste);
    } catch (e) {
      // Uten dekning: vis loggen slik den var sist, så den kan leses i skogen.
      const lagret = await hente<LoggInnlegg[]>('logg');
      if (lagret) {
        setInnlegg(lagret.data);
        setFraLager(lagret.lagret);
      } else {
        // DEL 6: feilen vises i FeilBoks, appen krasjer ikke
        setFeil(feilmelding(e));
      }
    } finally {
      setLaster(false);
    }
  }, []);

  // useFocusEffect kjører både første gang skjermen vises og hver gang man
  // kommer tilbake til den – f.eks. etter å ha lagret eller slettet et innlegg.
  useFocusEffect(
    useCallback(() => {
      hentInnlegg();
    }, [hentInnlegg])
  );

  async function dragForAOppdatere() {
    setOppdaterer(true);
    await hentInnlegg();
    setOppdaterer(false);
  }

  if (laster) {
    return <Laster />;
  }

  // Databasen gir både egne og delte innlegg. Lista deles i to her.
  const viserLaget = lag !== null && visning === 'laget';
  const synlige = innlegg.filter((i) =>
    viserLaget ? i.eierId !== bruker?.id : i.eierId === bruker?.id
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerTekst}>
          <Text style={styles.tittel}>Jaktlogg</Text>
          <Text style={styles.undertittel}>
            {synlige.length === 1 ? '1 innlegg' : `${synlige.length} innlegg`}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.leggTil, pressed && styles.leggTilTrykket]}
          onPress={() => navigation.navigate('LoggSkjema')}
          accessibilityLabel="Nytt logginnlegg"
        >
          <Ionicons name="add" size={rom.l} color={farger.flate} />
        </Pressable>
      </View>

      <NettBanner style={styles.feilBoks} />
      {fraLager !== null ? (
        <Text style={styles.lagret}>
          Viser loggen slik den var {formatDatoTid(fraLager)}. Endringer krever nett.
        </Text>
      ) : null}
      <FeilBoks melding={feil} onProvIgjen={hentInnlegg} style={styles.feilBoks} />

      {lag ? (
        <Segmentvelger
          valg={visninger}
          valgt={visning}
          onEndre={setVisning}
          style={styles.feilBoks}
        />
      ) : null}

      <FlatList
        data={synlige}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LoggKort
            innlegg={item}
            deltAv={viserLaget ? navnFor(item.eierId) : null}
            onTrykk={() => navigation.navigate('LoggDetalj', { id: item.id })}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={oppdaterer}
            onRefresh={dragForAOppdatere}
            tintColor={farger.aksent}
          />
        }
        ListEmptyComponent={
          // DEL 6: egen tilstand når det ikke finnes data
          feil ? null : viserLaget ? (
            <TomTilstand
              ikon="people-outline"
              tekst="Ingen i laget har delt innlegg ennå."
            />
          ) : (
            <TomTilstand
              ikon="book-outline"
              tekst="Ingen innlegg ennå. Trykk + for å skrive ditt første."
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
    backgroundColor: farger.bakgrunn,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rom.m,
    paddingTop: rom.l,
    paddingBottom: rom.m,
  },
  headerTekst: {
    flex: 1,
  },
  tittel: {
    ...tekst.tittel,
    color: farger.tekst,
  },
  undertittel: {
    ...tekst.brodtekst,
    color: farger.tekstSvak,
    marginTop: rom.xs,
  },
  leggTil: {
    width: hoyde.ikonknapp,
    height: hoyde.ikonknapp,
    borderRadius: radius.m,
    backgroundColor: farger.aksent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leggTilTrykket: {
    opacity: 0.7,
  },
  feilBoks: {
    marginHorizontal: rom.m,
    marginBottom: rom.s,
  },
  lagret: {
    ...tekst.smatekst,
    color: farger.varsel,
    marginHorizontal: rom.m,
    marginBottom: rom.s,
  },
});
