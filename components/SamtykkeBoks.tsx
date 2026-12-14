import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { farger, rom, tekst, radius } from '../theme/theme';

type SamtykkeBoksProps = {
  godtatt: boolean;
  onEndre: (godtatt: boolean) => void;
  feil?: string;
  style?: StyleProp<ViewStyle>;
};

// Advarsel om hva som deles med laget, og en avkrysning brukeren må trykke på.
// Samtykket sendes også til databasen, som avviser uten.
export default function SamtykkeBoks({ godtatt, onEndre, feil, style }: SamtykkeBoksProps) {
  return (
    <View style={[styles.boks, feil ? styles.boksFeil : null, style]}>
      <View style={styles.advarsel}>
        <Ionicons name="alert-circle-outline" size={rom.l} color={farger.varsel} />
        <Text style={styles.advarselTittel}>Dette deles med laget</Text>
      </View>
      <Text style={styles.tekst}>
        • Navnet ditt, og at du er med i laget.{'\n'}
        • Logginnlegg du selv velger å dele, med tid, art og eventuelt posisjon.{'\n'}
        • Posisjonen din, men bare når du selv trykker «Del posisjon», med tidspunkt.{'\n'}
        • Private innlegg er fortsatt bare dine.{'\n'}
        Du kan forlate laget når som helst. Da blir alle innleggene dine private igjen.
      </Text>

      <Pressable
        style={styles.avkrysning}
        onPress={() => onEndre(!godtatt)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: godtatt }}
        hitSlop={rom.s}
      >
        <Ionicons
          name={godtatt ? 'checkbox' : 'square-outline'}
          size={rom.l}
          color={godtatt ? farger.aksent : farger.tekstSvak}
        />
        <Text style={styles.avkrysningTekst}>Jeg forstår og godtar dette</Text>
      </Pressable>
      {feil ? <Text style={styles.feil}>{feil}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  boks: {
    padding: rom.m,
    backgroundColor: farger.varselSvak,
    borderWidth: 1,
    borderColor: farger.varselSvak,
    borderRadius: radius.m,
  },
  boksFeil: {
    borderColor: farger.varsel,
  },
  advarsel: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  advarselTittel: {
    ...tekst.brodtekst,
    fontWeight: '600',
    color: farger.tekst,
    marginLeft: rom.s,
  },
  tekst: {
    ...tekst.smatekst,
    color: farger.tekst,
    marginTop: rom.s,
    lineHeight: 20,
  },
  avkrysning: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rom.m,
  },
  avkrysningTekst: {
    ...tekst.brodtekst,
    color: farger.tekst,
    marginLeft: rom.s,
  },
  feil: {
    ...tekst.smatekst,
    color: farger.varsel,
    marginTop: rom.s,
  },
});
