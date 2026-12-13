import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { hentLoggInnlegg, slettLogg } from '../lib/logg';
import { feilmelding } from '../lib/feilmeldinger';
import type { LoggInnlegg } from '../typer';
import type { LoggSkjermProps } from '../navigation/typer';
import { formatDatoTid, formatPosisjon } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/JaktlagContext';
import InfoRad from '../components/InfoRad';
import VaerKort from '../components/VaerKort';
import Knapp from '../components/Knapp';
import Laster from '../components/Laster';
import FeilBoks from '../components/FeilBoks';
import { farger, rom, tekst, radius } from '../theme/theme';

// DEL 2: Read (ett innlegg) og Delete.
// Bare id sendes med i navigasjonen. Innlegget hentes på nytt hver gang
// skjermen får fokus, så endringer fra skjemaet vises med en gang.
export default function LoggDetaljScreen({ route, navigation }: LoggSkjermProps<'LoggDetalj'>) {
  const { id } = route.params;
  const { bruker } = useAuth();
  const { navnFor } = useJaktlag();
  const [innlegg, setInnlegg] = useState<LoggInnlegg | null>(null);
  const [laster, setLaster] = useState(true);
  const [feil, setFeil] = useState('');
  const [sletter, setSletter] = useState(false);

  const hentInnlegget = useCallback(async () => {
    setFeil('');
    try {
      setInnlegg(await hentLoggInnlegg(id));
    } catch (e) {
      setFeil(feilmelding(e));
    } finally {
      setLaster(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      hentInnlegget();
    }, [hentInnlegget])
  );

  // Spør før sletting – det kan ikke angres.
  function bekreftSletting() {
    Alert.alert(
      'Slette innlegget?',
      `«${innlegg?.tittel ?? ''}» slettes for godt.`,
      [
        { text: 'Avbryt', style: 'cancel' },
        { text: 'Slett', style: 'destructive', onPress: slett },
      ]
    );
  }

  async function slett() {
    setSletter(true);
    try {
      await slettLogg(id);
      navigation.goBack();
    } catch (e) {
      setSletter(false);
      Alert.alert('Kunne ikke slette', feilmelding(e));
    }
  }

  if (laster) {
    return <Laster />;
  }

  if (!innlegg) {
    return (
      <View style={styles.container}>
        <FeilBoks melding={feil} onProvIgjen={hentInnlegget} style={styles.feilBoks} />
      </View>
    );
  }

  // Innlegg delt av en lagkamerat kan leses, men bare eieren får endre og slette.
  // RLS stopper det uansett i databasen – dette skjuler bare knappene.
  const erEier = innlegg.eierId === bruker?.id;
  const deling = erEier
    ? innlegg.deltMedLag
      ? 'Delt med laget'
      : 'Privat'
    : `Delt av ${navnFor(innlegg.eierId) ?? 'en i laget'}`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.innhold}>
      <FeilBoks melding={feil} onProvIgjen={hentInnlegget} style={styles.feilBoks} />

      <Text style={styles.tittel}>{innlegg.tittel}</Text>
      {innlegg.felt ? (
        <View style={styles.merke}>
          <Text style={styles.merkeTekst}>Felt vilt</Text>
        </View>
      ) : null}

      <View style={styles.kort}>
        <InfoRad etikett="Tidspunkt" verdi={formatDatoTid(innlegg.tidspunkt)} />
        <InfoRad etikett="Synlig for" verdi={deling} />
        <InfoRad etikett="Art" verdi={innlegg.art} />
        <InfoRad etikett="Antall" verdi={innlegg.antall} />
        <InfoRad
          etikett="Posisjon"
          verdi={
            innlegg.lat != null && innlegg.lng != null
              ? formatPosisjon(innlegg.lat, innlegg.lng)
              : null
          }
        />
      </View>

      {innlegg.vaer ? (
        <View style={styles.vaerSeksjon}>
          <Text style={styles.etikett}>Været da innlegget ble lagret</Text>
          <VaerKort vaer={innlegg.vaer} />
        </View>
      ) : null}

      {innlegg.notat ? (
        <View style={styles.notatBoks}>
          <Text style={styles.etikett}>Notat</Text>
          <Text style={styles.notat}>{innlegg.notat}</Text>
        </View>
      ) : null}

      {erEier ? (
        <View style={styles.knapper}>
          <Knapp
            tittel="Rediger"
            variant="omriss"
            onPress={() => navigation.navigate('LoggSkjema', { id })}
            disabled={sletter}
          />
          <Knapp
            tittel="Slett innlegget"
            variant="fare"
            onPress={bekreftSletting}
            laster={sletter}
            style={styles.slettKnapp}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farger.bakgrunn,
  },
  innhold: {
    padding: rom.m,
    paddingBottom: rom.xl,
  },
  feilBoks: {
    margin: rom.m,
  },
  tittel: {
    ...tekst.tittel,
    color: farger.tekst,
    marginTop: rom.s,
  },
  merke: {
    alignSelf: 'flex-start',
    marginTop: rom.s,
    paddingHorizontal: rom.s,
    paddingVertical: rom.xs,
    backgroundColor: farger.aksentSvak,
    borderRadius: radius.s,
  },
  merkeTekst: {
    ...tekst.smatekst,
    color: farger.aksent,
    fontWeight: '600',
  },
  kort: {
    marginTop: rom.l,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
    paddingHorizontal: rom.m,
  },
  vaerSeksjon: {
    marginTop: rom.m,
  },
  notatBoks: {
    marginTop: rom.m,
    padding: rom.m,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
  },
  etikett: {
    ...tekst.etikett,
    color: farger.tekstSvak,
    marginBottom: rom.s,
  },
  notat: {
    ...tekst.brodtekst,
    color: farger.tekst,
  },
  knapper: {
    marginTop: rom.l,
  },
  slettKnapp: {
    marginTop: rom.s,
  },
});
