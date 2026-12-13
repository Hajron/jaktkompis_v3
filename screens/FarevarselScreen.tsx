import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Linking } from 'react-native';
import { hentFarevarsler, nivaaTekst } from '../lib/farevarsler';
import { feilmelding } from '../lib/feilmeldinger';
import { formatDatoTid } from '../lib/format';
import Laster from '../components/Laster';
import FeilBoks from '../components/FeilBoks';
import TomTilstand from '../components/TomTilstand';
import { farger, farenivaa, rom, tekst, radius } from '../theme/theme';
import type { Farevarsel } from '../typer';
import type { VaerSkjermProps } from '../navigation/typer';

// Alle aktive farevarsler for en posisjon, med beskrivelse og råd fra MET.
export default function FarevarselScreen({ route }: VaerSkjermProps<'Farevarsler'>) {
  const { lat, lng } = route.params;
  const [varsler, setVarsler] = useState<Farevarsel[] | null>(null);
  const [laster, setLaster] = useState(true);
  const [feil, setFeil] = useState('');

  const hent = useCallback(async () => {
    setFeil('');
    try {
      const svar = await hentFarevarsler({ lat, lng });
      setVarsler(svar.varsler);
    } catch (e) {
      setFeil(feilmelding(e));
    } finally {
      setLaster(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    hent();
  }, [hent]);

  if (laster) {
    return <Laster />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.innhold}>
      <FeilBoks melding={feil} onProvIgjen={hent} />

      {varsler && varsler.length === 0 ? (
        <TomTilstand ikon="checkmark-circle-outline" tekst="Ingen aktive farevarsler fra MET her." />
      ) : null}

      {varsler?.map((v) => (
        <VarselKort key={v.id} varsel={v} />
      ))}

      <Text style={styles.kilde}>Farevarsler fra MET Norway · lisens CC BY 4.0</Text>
    </ScrollView>
  );
}

function VarselKort({ varsel }: { varsel: Farevarsel }) {
  const farge = farenivaa[varsel.nivaa];

  return (
    <View style={[styles.kort, { borderColor: farge.kant }]}>
      <View style={[styles.kortTopp, { backgroundColor: farge.bakgrunn }]}>
        <Text style={[styles.nivaa, { color: farge.tekst }]}>
          {nivaaTekst[varsel.nivaa]} nivå · {varsel.navn}
        </Text>
        {varsel.omrade ? <Text style={[styles.omrade, { color: farge.tekst }]}>{varsel.omrade}</Text> : null}
      </View>

      <View style={styles.kortInnhold}>
        {varsel.fra && varsel.til ? (
          <Text style={styles.tid}>
            {formatDatoTid(varsel.fra)} – {formatDatoTid(varsel.til)}
          </Text>
        ) : null}
        {varsel.alvor ? <Text style={styles.alvor}>{varsel.alvor}</Text> : null}
        <Avsnitt tittel="Varsel" tekst={varsel.beskrivelse} />
        <Avsnitt tittel="Konsekvenser" tekst={varsel.konsekvenser} />
        <Avsnitt tittel="Råd" tekst={varsel.rad} />
        {varsel.lenke ? (
          <Pressable onPress={() => Linking.openURL(varsel.lenke as string)} hitSlop={rom.s}>
            <Text style={styles.lenke}>Les mer hos MET</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Avsnitt({ tittel, tekst: innhold }: { tittel: string; tekst: string | null }) {
  if (!innhold) return null;
  return (
    <View style={styles.avsnitt}>
      <Text style={styles.avsnittTittel}>{tittel}</Text>
      <Text style={styles.avsnittTekst}>{innhold}</Text>
    </View>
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
  kort: {
    marginBottom: rom.m,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderLeftWidth: rom.xs,
    borderRadius: radius.m,
    overflow: 'hidden',
  },
  kortTopp: {
    padding: rom.m,
  },
  nivaa: {
    ...tekst.overskrift,
  },
  omrade: {
    ...tekst.smatekst,
    marginTop: rom.xs,
  },
  kortInnhold: {
    padding: rom.m,
  },
  tid: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
  },
  alvor: {
    ...tekst.brodtekst,
    color: farger.tekst,
    fontWeight: '600',
    marginTop: rom.s,
  },
  avsnitt: {
    marginTop: rom.m,
  },
  avsnittTittel: {
    ...tekst.etikett,
    color: farger.tekstSvak,
    marginBottom: rom.xs,
  },
  avsnittTekst: {
    ...tekst.brodtekst,
    color: farger.tekst,
  },
  lenke: {
    ...tekst.brodtekst,
    color: farger.aksent,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginTop: rom.m,
  },
  kilde: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    textAlign: 'center',
    marginTop: rom.m,
  },
});
