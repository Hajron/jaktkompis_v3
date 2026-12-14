import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDecimal, formatTime } from '../lib/format';
import { colors, spacing, typography, radius } from '../theme/theme';
import type { PrecipitationForecast } from '../types';

type PrecipitationCardProps = {
  precipitation: PrecipitationForecast;
  style?: StyleProp<ViewStyle>;
};

// Stolpene skaleres mot minst 2 mm/t, så litt yr ikke ser ut som styrtregn.
const MIN_SCALE = 2;
const BAR_HEIGHT = 56;

// «Nedbør neste 2 timer»: en setning og en stolpe per 5. minutt.
export default function PrecipitationCard({ precipitation, style }: PrecipitationCardProps) {
  if (precipitation.coverage !== 'ok') {
    return (
      <View style={[styles.card, style]}>
        <Text style={styles.label}>Nedbør neste 2 timer</Text>
        <Text style={styles.muted}>
          {precipitation.coverage === 'unavailable'
            ? 'Nedbørsradaren er midlertidig utilgjengelig.'
            : 'Ingen radardekning her. Se timesvarselet i stedet.'}
        </Text>
      </View>
    );
  }

  const scale = Math.max(precipitation.max, MIN_SCALE);
  const hasPrecipitation = precipitation.max >= 0.1;

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.label}>Nedbør neste 2 timer</Text>
      <View style={styles.summary}>
        <Ionicons
          name={hasPrecipitation ? 'rainy-outline' : 'checkmark-circle-outline'}
          size={spacing.l}
          color={colors.accent}
        />
        <Text style={styles.summaryText}>{precipitation.summary}</Text>
      </View>

      {hasPrecipitation ? (
        <>
          <View style={styles.bars} accessibilityLabel={precipitation.summary}>
            {precipitation.points.map((p) => (
              <View key={p.time} style={styles.barBox}>
                <View
                  style={[
                    styles.bar,
                    { height: Math.max(2, (Math.min(p.mmPerHour, scale) / scale) * BAR_HEIGHT) },
                    p.mmPerHour < 0.1 && styles.barEmpty,
                  ]}
                />
              </View>
            ))}
          </View>
          <View style={styles.axis}>
            <Text style={styles.muted}>Nå</Text>
            <Text style={styles.muted}>
              kl. {formatTime(precipitation.points[precipitation.points.length - 1].time)}
            </Text>
          </View>
          <Text style={styles.muted}>Opptil {formatDecimal(precipitation.max)} mm/t</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    padding: spacing.m,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.s,
  },
  summaryText: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginLeft: spacing.s,
    flex: 1,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: BAR_HEIGHT,
    marginTop: spacing.m,
  },
  barBox: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: '70%',
    backgroundColor: colors.accent,
    borderTopLeftRadius: radius.s,
    borderTopRightRadius: radius.s,
  },
  barEmpty: {
    backgroundColor: colors.border,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  muted: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
