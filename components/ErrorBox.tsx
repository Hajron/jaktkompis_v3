import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { colors, spacing, typography, radius } from '../theme/theme';

// DEL 6: feilmelding med valgfri «Prøv igjen». Tom melding = ingenting.
type ErrorBoxProps = {
  message: string;
  onRetry?: () => void; // valgfri: uten den vises ikke «Prøv igjen»
  style?: StyleProp<ViewStyle>;
};

export default function ErrorBox({ message, onRetry, style }: ErrorBoxProps) {
  if (!message) return null;

  return (
    <View style={[styles.box, style]}>
      <Text style={styles.text}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={spacing.s}>
          <Text style={styles.retry}>Prøv igjen</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: spacing.m,
    backgroundColor: colors.dangerLight,
    borderRadius: radius.s,
  },
  text: {
    ...typography.small,
    color: colors.danger,
  },
  retry: {
    ...typography.small,
    color: colors.danger,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginTop: spacing.s,
  },
});
