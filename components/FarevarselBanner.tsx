import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { nivaaTekst } from '../lib/farevarsler';
import { farenivaa, rom, tekst, radius } from '../theme/theme';
import type { Farevarsel } from '../typer';

type FarevarselBannerProps = {
  varsler: Farevarsel[]; // mest alvorlige først
  onTrykk?: () => void;
  style?: StyleProp<ViewStyle>;
};

// Viser det mest alvorlige farevarselet, og hvor mange flere som finnes.
// Fargen følger nivået (gult, oransje, rødt). Ingen varsler = ingenting vises.
export default function FarevarselBanner({ varsler, onTrykk, style }: FarevarselBannerProps) {
  if (varsler.length === 0) return null;

  const forste = varsler[0];
  const farge = farenivaa[forste.nivaa];
  const flere = varsler.length - 1;

  return (
    <Pressable
      onPress={onTrykk}
      disabled={!onTrykk}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: farge.bakgrunn, borderColor: farge.kant },
        pressed && styles.trykket,
        style,
      ]}
    >
      <Ionicons name="warning" size={rom.l} color={farge.kant} />
      <View style={styles.tekstboks}>
        <Text style={[styles.tittel, { color: farge.tekst }]}>
          {nivaaTekst[forste.nivaa]} farevarsel: {forste.navn}
        </Text>
        <Text style={[styles.under, { color: farge.tekst }]} numberOfLines={1}>
          {forste.omrade}
          {flere > 0 ? ` · ${flere} til` : ''}
        </Text>
      </View>
      {onTrykk ? <Ionicons name="chevron-forward" size={rom.m} color={farge.tekst} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: rom.m,
    borderWidth: 1,
    borderLeftWidth: rom.xs,
    borderRadius: radius.m,
  },
  trykket: {
    opacity: 0.7,
  },
  tekstboks: {
    flex: 1,
    marginHorizontal: rom.s,
  },
  tittel: {
    ...tekst.brodtekst,
    fontWeight: '600',
  },
  under: {
    ...tekst.smatekst,
    marginTop: rom.xs / 2,
  },
});
