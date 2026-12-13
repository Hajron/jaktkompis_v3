import { View, Text, StyleSheet } from 'react-native';
import VaerIkon from './VaerIkon';
import VindPil from './VindPil';
import { formatDagNavn, formatDesimal } from '../lib/format';
import { farger, rom, tekst } from '../theme/theme';
import type { Dagsvarsel } from '../typer';

// Én dag i varselet: dag, vær, min/maks, nedbør og sterkeste vind.
export default function DagRad({ dag }: { dag: Dagsvarsel }) {
  return (
    <View style={styles.rad}>
      <Text style={styles.dag} numberOfLines={1}>{formatDagNavn(dag.dato)}</Text>
      <VaerIkon symbol={dag.symbol} size={rom.l} color={farger.aksent} />
      <Text style={styles.temp}>
        <Text style={styles.min}>{Math.round(dag.tempMin)}°</Text>
        {' / '}
        {Math.round(dag.tempMaks)}°
      </Text>
      <Text style={styles.verdi}>{dag.nedbor > 0 ? `${formatDesimal(dag.nedbor)} mm` : '–'}</Text>
      <View style={styles.vind}>
        <VindPil fra={dag.vindFra} size={rom.m} color={farger.tekstSvak} />
        <Text style={styles.vindTekst}>{Math.round(dag.vindMaks)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rom.m,
    borderBottomWidth: 1,
    borderBottomColor: farger.linje,
  },
  dag: {
    ...tekst.brodtekst,
    color: farger.tekst,
    flex: 1,
  },
  temp: {
    ...tekst.brodtekst,
    color: farger.tekst,
    fontWeight: '600',
    width: rom.xl * 2,
    textAlign: 'right',
  },
  min: {
    color: farger.tekstSvak,
    fontWeight: '400',
  },
  verdi: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    width: rom.xl + rom.l,
    textAlign: 'right',
  },
  vindTekst: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginLeft: rom.xs,
  },
  vind: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: rom.xl + rom.s,
  },
});
