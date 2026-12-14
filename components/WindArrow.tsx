import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Pila viser hvor vinden blåser: MET oppgir FRA, så den roteres 180°.
type WindArrowProps = {
  from: number | null;
  size: number;
  color: string;
};

export default function WindArrow({ from, size, color }: WindArrowProps) {
  if (from == null) return null;

  return (
    <View style={{ transform: [{ rotate: `${(from + 180) % 360}deg` }] }}>
      <Ionicons name="arrow-up" size={size} color={color} />
    </View>
  );
}
