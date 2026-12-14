import AsyncStorage from '@react-native-async-storage/async-storage';

// Siste vellykkede data på telefonen (AsyncStorage) for bruk uten dekning.
// Kaster aldri: feiler lagring, virker appen som før.

// Eget prefiks, så Supabase-økten i AsyncStorage ikke røres.
const PREFIX = 'jaktkompis:';

// Nøkkel for lagret logg (Logg og Kart).
export const LOG_KEY = 'log';

export type Stored<T> = {
  data: T;
  savedAt: number; // tidspunkt i millisekunder
};

export async function saveLocal<T>(key: string, data: T): Promise<void> {
  try {
    const value: Stored<T> = { data, savedAt: Date.now() };
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Ikke kritisk: neste vellykkede henting prøver igjen.
  }
}

export async function loadLocal<T>(key: string): Promise<Stored<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as Stored<T>) : null;
  } catch {
    return null;
  }
}

// Kalles ved utlogging, så neste bruker på telefonen ikke ser din logg.
export async function clearLocal(): Promise<void> {
  try {
    const all = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(all.filter((n) => n.startsWith(PREFIX)));
  } catch {
    // Ikke kritisk.
  }
}
