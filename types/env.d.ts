// Miljøvariablene appen leser fra .env. Bare EXPO_PUBLIC_-variabler
// blir med i appen.
declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_SUPABASE_URL?: string;
    EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
    EXPO_PUBLIC_MET_URL?: string;
    EXPO_PUBLIC_MET_USER_AGENT?: string;
    EXPO_PUBLIC_KART_URL?: string;
  }
}
