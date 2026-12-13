import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDesimal, formatKlokkeslett } from '../lib/format';
import { farger, rom, tekst, radius } from '../theme/theme';
import type { Nedborvarsel } from '../typer';

type NedborKortProps = {
  nedbor: Nedborvarsel;
  style?: StyleProp<ViewStyle>;
};

// Stolpene skaleres mot minst 2 mm/t, så litt yr ikke ser ut som styrtregn.
const MIN_SKALA = 2;
const STOLPEHOYDE = 56;

// «Nedbør neste 2 timer»: en setning og en stolpe per 5. minutt.
export default function NedborKort({ nedbor, style }: NedborKortProps) {
  if (nedbor.dekning !== 'ok') {
    return (
      <View style={[styles.kort, style]}>
        <Text style={styles.etikett}>Nedbør neste 2 timer</Text>
        <Text style={styles.svak}>
          {nedbor.dekning === 'midlertidig'
            ? 'Nedbørsradaren er midlertidig utilgjengelig.'
            : 'Ingen radardekning her. Se timesvarselet i stedet.'}
        </Text>
      </View>
    );
  }

  const skala = Math.max(nedbor.maks, MIN_SKALA);
  const harNedbor = nedbor.maks >= 0.1;

  return (
    <View style={[styles.kort, style]}>
      <Text style={styles.etikett}>Nedbør neste 2 timer</Text>
      <View style={styles.oppsummering}>
        <Ionicons
          name={harNedbor ? 'rainy-outline' : 'checkmark-circle-outline'}
          size={rom.l}
          color={farger.aksent}
        />
        <Text style={styles.oppsummeringTekst}>{nedbor.oppsummering}</Text>
      </View>

      {harNedbor ? (
        <>
          <View style={styles.stolper} accessibilityLabel={nedbor.oppsummering}>
            {nedbor.punkter.map((p) => (
              <View key={p.tidspunkt} style={styles.stolpeBoks}>
                <View
                  style={[
                    styles.stolpe,
                    { height: Math.max(2, (Math.min(p.mmPerTime, skala) / skala) * STOLPEHOYDE) },
                    p.mmPerTime < 0.1 && styles.stolpeTom,
                  ]}
                />
              </View>
            ))}
          </View>
          <View style={styles.akse}>
            <Text style={styles.svak}>Nå</Text>
            <Text style={styles.svak}>
              kl. {formatKlokkeslett(nedbor.punkter[nedbor.punkter.length - 1].tidspunkt)}
            </Text>
          </View>
          <Text style={styles.svak}>Opptil {formatDesimal(nedbor.maks)} mm/t</Text>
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
  etikett: {
    ...tekst.etikett,
    color: farger.tekstSvak,
  },
  oppsummering: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rom.s,
  },
  oppsummeringTekst: {
    ...tekst.brodtekst,
    color: farger.tekst,
    fontWeight: '600',
    marginLeft: rom.s,
    flex: 1,
  },
  stolper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: STOLPEHOYDE,
    marginTop: rom.m,
  },
  stolpeBoks: {
    flex: 1,
    alignItems: 'center',
  },
  stolpe: {
    width: '70%',
    backgroundColor: farger.aksent,
    borderTopLeftRadius: radius.s,
    borderTopRightRadius: radius.s,
  },
  stolpeTom: {
    backgroundColor: farger.linje,
  },
  akse: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: rom.xs,
    marginBottom: rom.xs,
  },
  svak: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginTop: rom.xs,
  },
});
