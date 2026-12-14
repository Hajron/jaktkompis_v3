import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radius } from '../theme/theme';

type OfflineBannerProps = {
  style?: StyleProp<ViewStyle>;
};

// Vises bare uten nett (null = ukjent ennå, da vises ingenting).
export default function OfflineBanner({ style }: OfflineBannerProps) {
  const { isConnected } = useNetInfo();
  if (isConnected !== false) return null;

  return (
    <View style={[styles.banner, style]} accessibilityRole="alert">
      <Ionicons name="cloud-offline-outline" size={spacing.l} color={colors.text} />
      <Text style={styles.text}>Du er uten nett. Appen viser det som sist ble hentet.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.m,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
  },
  text: {
    ...typography.small,
    color: colors.text,
    marginLeft: spacing.s,
    flex: 1,
  },
});
