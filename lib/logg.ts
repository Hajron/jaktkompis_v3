import { supabase } from './supabase';
import { tilNorskFeil } from './feilmeldinger';
import type { LoggInnData, LoggInnlegg, VaerOyeblikk } from '../typer';

// DEL 2: Datalaget for jaktloggen. Skjermene kaller bare disse funksjonene
// og vet ikke at dataene kommer fra Supabase.
//
// Supabase kaster ikke feil, men returnerer { data, error }. Her gjøres det om
// til exceptions med norsk melding, slik at skjermene kan bruke try/catch.

// Slik ser en rad ut i tabellen logg (snake_case, som i databasen).
type LoggRad = {
  id: string;
  user_id: string;
  tittel: string;
  tidspunkt: string;
  art: string | null;
  felt: boolean;
  antall: number | null;
  notat: string | null;
  lat: number | null;
  lng: number | null;
  vaer: VaerOyeblikk | null;
  delt_med_lag: boolean;
  opprettet: string;
};

// Det som sendes til databasen ved insert/update.
type LoggRadInn = Omit<LoggRad, 'id' | 'user_id' | 'opprettet' | 'tidspunkt'> & {
  tidspunkt?: string;
};

// Database (snake_case) → app (camelCase)
function tilAppFormat(rad: LoggRad): LoggInnlegg {
  return {
    id: rad.id,
    eierId: rad.user_id,
    tittel: rad.tittel,
    tidspunkt: rad.tidspunkt,
    art: rad.art,
    felt: rad.felt,
    antall: rad.antall,
    notat: rad.notat,
    lat: rad.lat,
    lng: rad.lng,
    vaer: rad.vaer,
    deltMedLag: rad.delt_med_lag ?? false,
  };
}

// App → database. Bare feltene skjemaet kan endre; id og user_id settes av databasen.
// || null gjør tom tekst om til null. ?? null beholder false og 0.
// Er tidspunkt undefined, sendes det ikke, og databasen bruker now().
function tilDbFormat(innlegg: LoggInnData): LoggRadInn {
  return {
    tittel: innlegg.tittel,
    tidspunkt: innlegg.tidspunkt,
    art: innlegg.art || null,
    felt: innlegg.felt ?? false,
    antall: innlegg.antall ?? null,
    notat: innlegg.notat || null,
    lat: innlegg.lat ?? null,
    lng: innlegg.lng ?? null,
    vaer: innlegg.vaer ?? null,
    delt_med_lag: innlegg.deltMedLag ?? false,
  };
}

// Read: alle innlegg brukeren har lov til å se – egne, og det lagkameratene har
// delt. RLS filtrerer, ikke appen.
export async function hentLogg(): Promise<LoggInnlegg[]> {
  const { data, error } = await supabase
    .from('logg')
    .select('*')
    .order('tidspunkt', { ascending: false });

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente loggen.'));
  // Klienten kjenner ikke tabellene våre, så vi forteller selv hvilken form radene har.
  // (Neste steg: generere typer fra databasen med «supabase gen types».)
  return ((data ?? []) as LoggRad[]).map(tilAppFormat);
}

// Read: ett innlegg. .single() gir feil (PGRST116) hvis raden ikke finnes
// eller RLS skjuler den.
export async function hentLoggInnlegg(id: string): Promise<LoggInnlegg> {
  const { data, error } = await supabase
    .from('logg')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente innlegget.'));
  return tilAppFormat(data as LoggRad);
}

// Create. .select() trengs for å få den nye raden tilbake (med id og standardverdier).
export async function opprettLogg(innlegg: LoggInnData): Promise<LoggInnlegg> {
  const { data, error } = await supabase
    .from('logg')
    .insert(tilDbFormat(innlegg))
    .select()
    .single();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke lagre innlegget.'));
  return tilAppFormat(data as LoggRad);
}

// Update. Treffer ikke RLS noen rad, gir .single() feil i stedet for stille suksess.
export async function oppdaterLogg(id: string, innlegg: LoggInnData): Promise<LoggInnlegg> {
  const { data, error } = await supabase
    .from('logg')
    .update(tilDbFormat(innlegg))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke lagre endringene.'));
  return tilAppFormat(data as LoggRad);
}

// Delete. RLS gir ikke feil når du prøver å slette noe du ikke eier – den
// sletter bare 0 rader. .select() returnerer de slettede radene, så vi kan sjekke.
export async function slettLogg(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('logg')
    .delete()
    .eq('id', id)
    .select();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke slette innlegget.'));
  if (!data || data.length === 0) {
    throw new Error('Fant ikke innlegget, eller du har ikke tilgang til å slette det.');
  }
}
