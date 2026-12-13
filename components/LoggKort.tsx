import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDatoTid } from '../lib/format';
import { farger, rom, tekst, radius } from '../theme/theme';
import type { LoggInnlegg } from '../typer';

// Ett innlegg i logglista. Mottar innlegget og hva som skal skje ved trykk.
type LoggKortProps = {
  innlegg: LoggInnlegg;
  onTrykk: () => void;
  deltAv?: string | null; // navnet på lagkameraten som delte innlegget
};

export default function LoggKort({ innlegg, onTrykk, deltAv }: LoggKortProps) {
  const detaljer = [deltAv, formatDatoTid(innlegg.tidspunkt), innlegg.art]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      style={({ pressed }) => [styles.kort, pressed && styles.kortTrykket]}
      onPress={onTrykk}
    >
      <View style={styles.innhold}>
        <View style={styles.tittelRad}>
          <Text style={styles.tittel} numberOfLines={1}>{innlegg.tittel}</Text>
          {innlegg.felt ? (
            <View style={styles.merke}>
              <Text style={styles.merkeTekst}>Felt</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.detalj}>{detaljer}</Text>
      </View>

      {/* Små ikoner viser om innlegget er delt, og om det har posisjon og vær */}
      {innlegg.deltMedLag ? (
        <Ionicons name="people-outline" size={rom.m} color={farger.tekstSvak} style={styles.ikon} />
      ) : null}
      {innlegg.lat != null ? (
        <Ionicons name="location-outline" size={rom.m} color={farger.tekstSvak} style={styles.ikon} />
      ) : null}
      {innlegg.vaer ? (
        <Ionicons name="partly-sunny-outline" size={rom.m} color={farger.tekstSvak} style={styles.ikon} />
      ) : null}
      <Ionicons name="chevron-forward" size={rom.m} color={farger.linje} style={styles.ikon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kort: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rom.m,
    paddingHorizontal: rom.m,
    backgroundColor: farger.flate,
    borderBottomWidth: 1,
    borderBottomColor: farger.linje,
  },
  kortTrykket: {
    backgroundColor: farger.aksentSvak,
  },
  innhold: {
    flex: 1,
  },
  tittelRad: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tittel: {
    ...tekst.overskrift,
    color: farger.tekst,
    flexShrink: 1,
  },
  merke: {
    marginLeft: rom.s,
    paddingHorizontal: rom.s,
    paddingVertical: rom.xs / 2,
    backgroundColor: farger.aksentSvak,
    borderRadius: radius.s,
  },
  merkeTekst: {
    ...tekst.smatekst,
    color: farger.aksent,
    fontWeight: '600',
  },
  detalj: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginTop: rom.xs,
  },
  ikon: {
    marginLeft: rom.s,
  },
});
