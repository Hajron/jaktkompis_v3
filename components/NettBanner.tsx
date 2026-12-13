import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { farger, rom, tekst, radius } from '../theme/theme';

type NettBannerProps = {
  style?: StyleProp<ViewStyle>;
};

// Vises bare når telefonen er uten nett. isConnected er null før netinfo vet
// svaret – da vises ingenting, så banneret ikke blinker ved oppstart.
export default function NettBanner({ style }: NettBannerProps) {
  const { isConnected } = useNetInfo();
  if (isConnected !== false) return null;

  return (
    <View style={[styles.banner, style]} accessibilityRole="alert">
      <Ionicons name="cloud-offline-outline" size={rom.l} color={farger.tekst} />
      <Text style={styles.tekst}>Du er uten nett. Appen viser det som sist ble hentet.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: rom.m,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
  },
  tekst: {
    ...tekst.smatekst,
    color: farger.tekst,
    marginLeft: rom.s,
    flex: 1,
  },
});
