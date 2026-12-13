import AsyncStorage from '@react-native-async-storage/async-storage';

// Lagrer siste vellykkede data på telefonen (AsyncStorage), så appen har noe å
// vise uten dekning – også etter at appen er lukket og åpnet igjen.
// Lagring er en ekstra tjeneste: feiler den, skal appen virke som før. Derfor
// kaster ingen av funksjonene feil.

// Alle nøkler får samme prefiks, så vi kan slette våre egne uten å røre
// Supabase-innloggingen, som også ligger i AsyncStorage.
const PREFIKS = 'jaktkompis:';

export type Lagret<T> = {
  data: T;
  lagret: number; // tidspunkt i millisekunder
};

export async function lagre<T>(nokkel: string, data: T): Promise<void> {
  try {
    const verdi: Lagret<T> = { data, lagret: Date.now() };
    await AsyncStorage.setItem(PREFIKS + nokkel, JSON.stringify(verdi));
  } catch {
    // Ikke kritisk: neste vellykkede henting prøver igjen.
  }
}

export async function hente<T>(nokkel: string): Promise<Lagret<T> | null> {
  try {
    const tekst = await AsyncStorage.getItem(PREFIKS + nokkel);
    return tekst ? (JSON.parse(tekst) as Lagret<T>) : null;
  } catch {
    return null;
  }
}

// Kalles ved utlogging, så neste bruker på telefonen ikke ser din logg.
export async function tomLager(): Promise<void> {
  try {
    const alle = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(alle.filter((n) => n.startsWith(PREFIKS)));
  } catch {
    // Ikke kritisk.
  }
}
