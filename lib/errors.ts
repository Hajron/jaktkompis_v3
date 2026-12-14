// DEL 1/6: feil fra Supabase og nettverket oversatt til forståelig norsk.

// Feil fra Supabase (Auth og database). Alle felt er valgfrie.
export type SupabaseError = {
  code?: string;
  name?: string;
  status?: number;
  message?: string;
};

// Feilkoder fra Supabase Auth (error.code) og Postgres/PostgREST (error.code).
const messagesByCode: Record<string, string> = {
  // Auth
  invalid_credentials: 'Feil e-post eller passord.',
  user_already_exists: 'Det finnes allerede en bruker med denne e-postadressen. Prøv å logge inn.',
  email_exists: 'Det finnes allerede en bruker med denne e-postadressen. Prøv å logge inn.',
  email_not_confirmed: 'E-postadressen er ikke bekreftet ennå. Sjekk innboksen din.',
  email_address_invalid: 'E-postadressen er ugyldig.',
  weak_password: 'Passordet er for svakt. Bruk minst 8 tegn.',
  over_request_rate_limit: 'For mange forsøk. Vent litt og prøv igjen.',
  over_email_send_rate_limit: 'For mange forsøk. Vent litt og prøv igjen.',
  // Postgres
  42501: 'Du har ikke tilgang til å gjøre dette.', // brudd på RLS
  23514: 'Noen av verdiene er ugyldige.', // brudd på check-constraint
  23502: 'Et påkrevd felt mangler.', // not null
  // PostgREST
  PGRST116: 'Fant ikke det du lette etter. Det kan være slettet.',
};

// Reserve: kjenner vi ikke koden, ser vi etter kjente ord i den engelske teksten.
const messagesByText: { pattern: RegExp; message: string }[] = [
  { pattern: /invalid login credentials/i, message: messagesByCode.invalid_credentials },
  { pattern: /already registered|already exists/i, message: messagesByCode.user_already_exists },
  { pattern: /email.*invalid|unable to validate email/i, message: messagesByCode.email_address_invalid },
  { pattern: /password should be at least/i, message: messagesByCode.weak_password },
  { pattern: /rate limit|too many requests/i, message: messagesByCode.over_request_rate_limit },
  {
    pattern: /network request failed|failed to fetch|fetch failed|network/i,
    message: 'Får ikke kontakt med serveren. Sjekk nettforbindelsen og prøv igjen.',
  },
];

export function toNorwegianError(
  error: SupabaseError | null | undefined,
  fallback = 'Noe gikk galt. Prøv igjen.'
): string {
  if (!error) return fallback;

  if (error.code && messagesByCode[error.code]) {
    return messagesByCode[error.code];
  }

  // Supabase Auth gir status 0 når forespørselen aldri nådde serveren.
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return 'Får ikke kontakt med serveren. Sjekk nettforbindelsen og prøv igjen.';
  }

  const match = messagesByText.find((m) => m.pattern.test(error.message ?? ''));
  return match ? match.message : fallback;
}

// Feil fra egne databasefunksjoner (P0001) er allerede norske og vises direkte.
export function toNorwegianRpcError(error: SupabaseError | null | undefined): string {
  if (error?.code === 'P0001' && error.message) return error.message;
  return toNorwegianError(error);
}

// catch (e) gir unknown. Denne gir alltid en tekst som kan vises.
export function getErrorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return 'Noe gikk galt. Prøv igjen.';
}
