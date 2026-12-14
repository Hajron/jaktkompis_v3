import * as Location from 'expo-location';
import type { GpsPosition } from '../types';

// DEL 3/6: egen GPS-posisjon, med tydelig feil hvis tillatelse mangler.
export async function getMyPosition(): Promise<GpsPosition> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error(
      'Appen har ikke tilgang til posisjonen din. Gi tilgang under Innstillinger → Expo Go → Sted.'
    );
  }

  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracy: position.coords.accuracy,
    };
  } catch {
    throw new Error('Fant ikke posisjonen din. Prøv igjen, gjerne utendørs.');
  }
}
