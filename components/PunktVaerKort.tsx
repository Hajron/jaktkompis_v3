import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, Pressable, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hentVaer, vindretningTekst } from '../lib/vaer';
import { hentFarevarsler } from '../lib/farevarsler';
import { feilmelding } from '../lib/feilmeldinger';
import { formatDesimal, formatKlokkeslett, formatPosisjon } from '../lib/format';
import VaerIkon, { vaerTekst } from './VaerIkon';
import FarevarselBanner from './FarevarselBanner';
import FeilBoks from './FeilBoks';
import Knapp from './Knapp';
import { farger, rom, tekst, radius, hoyde } from '../theme/theme';
import type { Farevarsel, Posisjon, Vaerdata } from '../typer';

type PunktVaerKortProps = {
  punkt: Posisjon;
  onLukk: () => void;
  onVisMer: () => void; // fullt varsel i Vær-fanen
  onFarevarsler: () => void;
  style?: StyleProp<ViewStyle>;
};

// Kort nederst på kartet: været akkurat nå og de neste timene for et punkt
// brukeren har holdt fingeren på, og eventuelle farevarsler der.
export default function PunktVaerKort({
  punkt,
  onLukk,
  onVisMer,
  onFarevarsler,
  style,
}: PunktVaerKortProps) {
  const { lat, lng } = punkt;
  const [vaer, setVaer] = useState<Vaerdata | null>(null);
  const [farevarsler, setFarevarsler] = useState<Farevarsel[]>([]);
  const [laster, setLaster] = useState(true);
  const [feil, setFeil] = useState('');

  const hent = useCallback(async () => {
    setLaster(true);
    setFeil('');
    try {
      const [nyttVaer, varsler] = await Promise.all([
        hentVaer(lat, lng),
        hentFarevarsler({ lat, lng })
          .then((svar) => svar.varsler)
          .catch(() => []),
      ]);
      setVaer(nyttVaer);
      setFarevarsler(varsler);
    } catch (e) {
      setVaer(null);
      setFeil(feilmelding(e));
    } finally {
      setLaster(false);
    }
  }, [lat, lng]);

  // Nytt punkt = ny henting.
  useEffect(() => {
    hent();
  }, [hent]);

  return (
    <View style={[styles.kort, style]}>
      <View style={styles.hode}>
        <View style={styles.hodeTekst}>
          <Text style={styles.tittel}>Valgt punkt</Text>
          <Text style={styles.svak}>{formatPosisjon(lat, lng)}</Text>
        </View>
        <Pressable
          onPress={onLukk}
          style={styles.lukk}
          accessibilityRole="button"
          accessibilityLabel="Lukk"
        >
          <Ionicons name="close" size={rom.l} color={farger.tekstSvak} />
        </Pressable>
      </View>

      {laster ? <ActivityIndicator color={farger.aksent} style={styles.laster} /> : null}

      <FeilBoks melding={laster ? '' : feil} onProvIgjen={hent} style={styles.seksjon} />

      {!laster && vaer ? (
        <>
          <FarevarselBanner varsler={farevarsler} onTrykk={onFarevarsler} style={styles.seksjon} />

          <View style={[styles.naa, styles.seksjon]}>
            <VaerIkon symbol={vaer.naa.symbol} size={rom.xl + rom.s} color={farger.aksent} />
            <View style={styles.naaTekst}>
              <Text style={styles.temperatur}>{Math.round(vaer.naa.temperatur)}°</Text>
              <Text style={styles.svak}>
                {vaerTekst(vaer.naa.symbol)} · {formatDesimal(vaer.naa.vindstyrke)} m/s fra{' '}
                {vindretningTekst(vaer.naa.vindFra)}
              </Text>
            </View>
          </View>

          <View style={[styles.timer, styles.seksjon]}>
            {vaer.timer.slice(0, 6).map((t) => (
              <View key={t.tidspunkt} style={styles.time}>
                <Text style={styles.svak}>{formatKlokkeslett(t.tidspunkt).slice(0, 2)}</Text>
                <VaerIkon symbol={t.symbol} size={rom.l} color={farger.aksent} />
                <Text style={styles.timeTemp}>{Math.round(t.temperatur)}°</Text>
              </View>
            ))}
          </View>

          <Knapp tittel="Vis fullt varsel" variant="omriss" onPress={onVisMer} style={styles.seksjon} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kort: {
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
    padding: rom.m,
  },
  hode: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hodeTekst: {
    flex: 1,
  },
  tittel: {
    ...tekst.overskrift,
    color: farger.tekst,
  },
  svak: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
  },
  lukk: {
    width: hoyde.ikonknapp,
    height: hoyde.ikonknapp,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laster: {
    marginVertical: rom.l,
  },
  seksjon: {
    marginTop: rom.s,
  },
  naa: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  naaTekst: {
    flex: 1,
    marginLeft: rom.m,
  },
  temperatur: {
    ...tekst.overskrift,
    color: farger.tekst,
  },
  timer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  time: {
    alignItems: 'center',
  },
  timeTemp: {
    ...tekst.brodtekst,
    color: farger.tekst,
  },
});
