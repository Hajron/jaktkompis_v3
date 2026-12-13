import { View, Text, StyleSheet } from 'react-native';
import VaerIkon from './VaerIkon';
import VindPil from './VindPil';
import { formatDesimal, formatKlokkeslett } from '../lib/format';
import { farger, rom, tekst } from '../theme/theme';
import type { VaerPunkt } from '../typer';

// Én time i varselet: klokkeslett, vær, temperatur, vind og nedbør.
export default function TimeRad({ punkt }: { punkt: VaerPunkt }) {
  return (
    <View style={styles.rad}>
      <Text style={styles.klokke}>{formatKlokkeslett(punkt.tidspunkt).slice(0, 2)}</Text>
      <VaerIkon symbol={punkt.symbol} size={rom.l} color={farger.aksent} />
      <Text style={styles.temp}>{Math.round(punkt.temperatur)}°</Text>
      <View style={styles.vind}>
        <VindPil fra={punkt.vindFra} size={rom.m} color={farger.tekstSvak} />
        <Text style={styles.verdi}>{Math.round(punkt.vindstyrke)} m/s</Text>
      </View>
      <Text style={[styles.verdi, styles.nedbor]}>
        {punkt.nedbor ? `${formatDesimal(punkt.nedbor)} mm` : '–'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rom.s,
    borderBottomWidth: 1,
    borderBottomColor: farger.linje,
  },
  klokke: {
    ...tekst.brodtekst,
    color: farger.tekstSvak,
    width: rom.xl,
  },
  temp: {
    ...tekst.brodtekst,
    color: farger.tekst,
    fontWeight: '600',
    width: rom.xl + rom.m,
    textAlign: 'right',
  },
  vind: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verdi: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginLeft: rom.xs,
  },
  nedbor: {
    width: rom.xl + rom.l,
    textAlign: 'right',
  },
});
