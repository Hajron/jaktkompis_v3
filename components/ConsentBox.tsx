import { View, Text, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radius } from '../theme/theme';

type ConsentBoxProps = {
  accepted: boolean;
  onChange: (accepted: boolean) => void;
  error?: string;
  style?: StyleProp<ViewStyle>;
};

// Advarsel om hva som deles, og avkrysning. Databasen avviser uten samtykke.
export default function ConsentBox({ accepted, onChange, error: errorMessage, style }: ConsentBoxProps) {
  return (
    <View style={[styles.box, errorMessage ? styles.boxError : null, style]}>
      <View style={styles.warning}>
        <Ionicons name="alert-circle-outline" size={spacing.l} color={colors.danger} />
        <Text style={styles.warningTitle}>Dette deles med laget</Text>
      </View>
      <Text style={styles.text}>
        • Navnet ditt, og at du er med i laget.{'\n'}
        • Logginnlegg du selv velger å dele, med tid, art og eventuelt posisjon.{'\n'}
        • Posisjonen din, men bare når du selv trykker «Del posisjon», med tidspunkt.{'\n'}
        • Private innlegg er fortsatt bare dine.{'\n'}
        Du kan forlate laget når som helst. Da blir alle innleggene dine private igjen.
      </Text>

      <Pressable
        style={styles.checkbox}
        onPress={() => onChange(!accepted)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: accepted }}
        hitSlop={spacing.s}
      >
        <Ionicons
          name={accepted ? 'checkbox' : 'square-outline'}
          size={spacing.l}
          color={accepted ? colors.accent : colors.textMuted}
        />
        <Text style={styles.checkboxText}>Jeg forstår og godtar dette</Text>
      </Pressable>
      {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: spacing.m,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerLight,
    borderRadius: radius.m,
  },
  boxError: {
    borderColor: colors.danger,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  warningTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    marginLeft: spacing.s,
  },
  text: {
    ...typography.small,
    color: colors.text,
    marginTop: spacing.s,
    lineHeight: 20,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.m,
  },
  checkboxText: {
    ...typography.body,
    color: colors.text,
    marginLeft: spacing.s,
  },
  errorMessage: {
    ...typography.small,
    color: colors.danger,
    marginTop: spacing.s,
  },
});
