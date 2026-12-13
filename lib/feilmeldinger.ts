// DEL 1/6: Oversetter feil fra Supabase og nettverket til forståelig norsk.
// Supabase sender feil på engelsk og med tekniske koder. Brukeren skal få en
// melding som sier hva som gikk galt og helst hva de kan gjøre.

// Formen på feil fra Supabase (både Auth og database). Alle feltene er valgfrie,
// fordi de to typene feil har litt ulike felt.
export type SupabaseFeil = {
  code?: string;
  name?: string;
  status?: number;
  message?: string;
};

// Feilkoder fra Supabase Auth (error.code) og Postgres/PostgREST (error.code).
const meldingerForKode: Record<string, string> = {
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
const meldingerForTekst: { monster: RegExp; melding: string }[] = [
  { monster: /invalid login credentials/i, melding: meldingerForKode.invalid_credentials },
  { monster: /already registered|already exists/i, melding: meldingerForKode.user_already_exists },
  { monster: /email.*invalid|unable to validate email/i, melding: meldingerForKode.email_address_invalid },
  { monster: /password should be at least/i, melding: meldingerForKode.weak_password },
  { monster: /rate limit|too many requests/i, melding: meldingerForKode.over_request_rate_limit },
  {
    monster: /network request failed|failed to fetch|fetch failed|network/i,
    melding: 'Får ikke kontakt med serveren. Sjekk nettforbindelsen og prøv igjen.',
  },
];

export function tilNorskFeil(
  error: SupabaseFeil | null | undefined,
  standard = 'Noe gikk galt. Prøv igjen.'
): string {
  if (!error) return standard;

  if (error.code && meldingerForKode[error.code]) {
    return meldingerForKode[error.code];
  }

  // Supabase Auth gir status 0 når forespørselen aldri nådde serveren.
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return 'Får ikke kontakt med serveren. Sjekk nettforbindelsen og prøv igjen.';
  }

  const treff = meldingerForTekst.find((m) => m.monster.test(error.message ?? ''));
  return treff ? treff.melding : standard;
}

// Feil fra egne databasefunksjoner (raise exception i SQL) har kode P0001 og
// en norsk melding skrevet for brukeren. Den vises som den er.
export function tilNorskRpcFeil(error: SupabaseFeil | null | undefined): string {
  if (error?.code === 'P0001' && error.message) return error.message;
  return tilNorskFeil(error);
}

// I TypeScript er feilen i catch (e) av typen unknown – den kan i prinsippet være
// hva som helst. Denne hjelperen gir alltid en tekst som kan vises.
export function feilmelding(e: unknown): string {
  if (e instanceof Error) return e.message;
  return 'Noe gikk galt. Prøv igjen.';
}
