import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { farger, rom, tekst, radius } from '../theme/theme';

// Rad med knapper der ett valg er aktivt, f.eks. «Nå / Timer / Dager».
// <T extends string> gjør komponenten generisk: den som bruker den, bestemmer
// hvilke verdier som finnes, og kompilatoren sjekker at onEndre får en av dem.
type Valg<T extends string> = {
  verdi: T;
  tekst: string;
};

type SegmentvelgerProps<T extends string> = {
  valg: Valg<T>[];
  valgt: T;
  onEndre: (verdi: T) => void;
  style?: StyleProp<ViewStyle>;
};

export default function Segmentvelger<T extends string>({
  valg,
  valgt,
  onEndre,
  style,
}: SegmentvelgerProps<T>) {
  return (
    <View style={[styles.rad, style]}>
      {valg.map((v) => {
        const aktiv = v.verdi === valgt;
        return (
          <Pressable
            key={v.verdi}
            style={[styles.valg, aktiv && styles.valgAktiv]}
            onPress={() => onEndre(v.verdi)}
            accessibilityRole="button"
            accessibilityState={{ selected: aktiv }}
          >
            <Text style={[styles.tekst, aktiv && styles.tekstAktiv]}>{v.tekst}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rad: {
    flexDirection: 'row',
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
    padding: rom.xs,
  },
  valg: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: rom.s,
    borderRadius: radius.s,
  },
  valgAktiv: {
    backgroundColor: farger.aksent,
  },
  tekst: {
    ...tekst.smatekst,
    color: farger.tekst,
    fontWeight: '600',
  },
  tekstAktiv: {
    color: farger.flate,
  },
});
