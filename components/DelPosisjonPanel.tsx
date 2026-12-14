import { View, Text, Pressable, ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatKlokkeslett, formatSiden } from '../lib/format';
import { farger, rom, tekst, radius } from '../theme/theme';
import type { DeltPosisjon } from '../typer';

type DelPosisjonPanelProps = {
  minDeling: DeltPosisjon | null;
  antallAndre: number;
  sender: boolean;
  onDel: () => void;
  onSlutt: () => void;
  onOppdater: () => void;
  style?: StyleProp<ViewStyle>;
};

// Del egen posisjon med laget, og en fast advarsel om at delte posisjoner er gamle.
export default function DelPosisjonPanel({
  minDeling,
  antallAndre,
  sender,
  onDel,
  onSlutt,
  onOppdater,
  style,
}: DelPosisjonPanelProps) {
  return (
    <View style={[styles.panel, style]}>
      <View style={styles.rad}>
        <Ionicons name="people" size={rom.m + rom.xs} color={farger.lag} />
        <Text style={styles.status} numberOfLines={2}>
          {minDeling
            ? `Du delte kl. ${formatKlokkeslett(minDeling.delt)} (${formatSiden(minDeling.delt)})`
            : 'Du deler ikke posisjonen din'}
          {antallAndre > 0 ? ` · ${antallAndre} i laget har delt` : ''}
        </Text>
        <Pressable onPress={onOppdater} hitSlop={rom.s} accessibilityLabel="Oppdater lagets posisjoner">
          <Ionicons name="refresh" size={rom.m + rom.xs} color={farger.tekstSvak} />
        </Pressable>
      </View>

      <View style={styles.knapper}>
        <Pressable
          style={({ pressed }) => [styles.knapp, styles.knappPrimar, pressed && styles.trykket]}
          onPress={onDel}
          disabled={sender}
        >
          {sender ? (
            <ActivityIndicator color={farger.flate} />
          ) : (
            <Text style={styles.knappTekstPrimar}>{minDeling ? 'Del på nytt' : 'Del posisjon'}</Text>
          )}
        </Pressable>
        {minDeling ? (
          <Pressable
            style={({ pressed }) => [styles.knapp, pressed && styles.trykket]}
            onPress={onSlutt}
            disabled={sender}
          >
            <Text style={styles.knappTekst}>Slutt å dele</Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.advarsel}>
        Delte posisjoner er øyeblikksbilder og kan være feil. Bruk dem aldri til å avgjøre
        skuddretning eller om det er trygt å skyte.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: rom.s + rom.xs,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
  },
  rad: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  status: {
    ...tekst.smatekst,
    color: farger.tekst,
    flex: 1,
    marginHorizontal: rom.s,
  },
  knapper: {
    flexDirection: 'row',
    marginTop: rom.s,
  },
  knapp: {
    paddingVertical: rom.s,
    paddingHorizontal: rom.m,
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: farger.lag,
    marginRight: rom.s,
    minWidth: 110,
    alignItems: 'center',
  },
  knappPrimar: {
    backgroundColor: farger.lag,
  },
  knappTekst: {
    ...tekst.smatekst,
    color: farger.lag,
    fontWeight: '600',
  },
  knappTekstPrimar: {
    ...tekst.smatekst,
    color: farger.flate,
    fontWeight: '600',
  },
  trykket: {
    opacity: 0.7,
  },
  advarsel: {
    ...tekst.smatekst,
    color: farger.varsel,
    marginTop: rom.s,
  },
});
