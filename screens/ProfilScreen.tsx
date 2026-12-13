import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { hentLogg } from '../lib/logg';
import { formatDato } from '../lib/format';
import { feilmelding } from '../lib/feilmeldinger';
import type { LoggInnlegg } from '../typer';
import InfoRad from '../components/InfoRad';
import Knapp from '../components/Knapp';
import FeilBoks from '../components/FeilBoks';
import { farger, rom, tekst, radius } from '../theme/theme';

// Konto, en liten oppsummering av jaktloggen og utlogging.
export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const { bruker, loggUt } = useAuth();
  const [innlegg, setInnlegg] = useState<LoggInnlegg[] | null>(null);
  const [feil, setFeil] = useState('');

  const hentInnlegg = useCallback(async () => {
    setFeil('');
    try {
      // Loggen inneholder også innlegg delt av laget. Her telles bare egne.
      const alle = await hentLogg();
      setInnlegg(alle.filter((i) => i.eierId === bruker?.id));
    } catch (e) {
      setFeil(feilmelding(e));
    }
  }, [bruker?.id]);

  useFocusEffect(
    useCallback(() => {
      hentInnlegg();
    }, [hentInnlegg])
  );

  async function haandterLoggUt() {
    try {
      await loggUt();
    } catch (e) {
      Alert.alert('Noe gikk galt', feilmelding(e));
    }
  }

  // Oppsummeringen regnes ut fra loggen. hentLogg sorterer nyeste først.
  const antallFelt = innlegg?.filter((i) => i.felt).length ?? 0;
  const sisteInnlegg = innlegg?.[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.innhold, { paddingTop: insets.top + rom.l }]}
    >
      <Text style={styles.tittel}>Profil</Text>
      <Text style={styles.undertittel}>{bruker?.email}</Text>

      <Text style={[styles.etikett, styles.seksjon]}>Jaktloggen din</Text>
      <FeilBoks melding={feil} onProvIgjen={hentInnlegg} style={styles.feil} />
      {innlegg ? (
        <View style={styles.kort}>
          <InfoRad etikett="Innlegg" verdi={String(innlegg.length)} />
          <InfoRad etikett="Felt vilt" verdi={String(antallFelt)} />
          <InfoRad
            etikett="Siste innlegg"
            verdi={sisteInnlegg ? formatDato(sisteInnlegg.tidspunkt) : 'Ingen ennå'}
          />
        </View>
      ) : null}

      <Text style={[styles.etikett, styles.seksjon]}>Datakilder</Text>
      <Text style={styles.kilder}>
        Værdata fra MET Norway og kart fra Kartverket, begge lisensiert CC BY 4.0.
      </Text>

      <Knapp tittel="Logg ut" variant="fare" onPress={haandterLoggUt} style={styles.loggUt} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farger.bakgrunn,
  },
  innhold: {
    paddingHorizontal: rom.m,
    paddingBottom: rom.xl,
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
  etikett: {
    ...tekst.etikett,
    color: farger.tekstSvak,
  },
  seksjon: {
    marginTop: rom.l,
  },
  feil: {
    marginTop: rom.s,
  },
  kort: {
    marginTop: rom.s,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
    paddingHorizontal: rom.m,
  },
  kilder: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginTop: rom.s,
  },
  loggUt: {
    marginTop: rom.xl,
  },
});
