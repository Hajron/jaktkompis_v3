import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors } from '../theme/theme';

// Lasteindikator som fyller hele skjermen. Brukes mens data hentes første gang.
export default function Loading() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
