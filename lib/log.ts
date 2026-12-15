import { supabase } from './supabase';
import { toNorwegianError } from './errors';
import type { LogEntryInput, LogEntry, WeatherSnapshot } from '../types';

// DEL 2: datalaget for jaktloggen. Gjør Supabase sitt { data, error } om til norske Error.

// Værdata i kolonnen `vaer` (jsonb). Feltnavnene tilhører databasen og endres ikke.
type WeatherJson = {
  temperatur: number;
  vindstyrke: number;
  vindFra: number;
  nedbor: number | null;
  symbol: string | null;
  hentet: string;
};

function weatherFromDb(j: WeatherJson | null): WeatherSnapshot | null {
  if (!j) return null;
  return {
    temperature: j.temperatur,
    windSpeed: j.vindstyrke,
    windFrom: j.vindFra,
    precipitation: j.nedbor,
    symbol: j.symbol,
    fetchedAt: j.hentet,
  };
}

function weatherToDb(v: WeatherSnapshot | null | undefined): WeatherJson | null {
  if (!v) return null;
  return {
    temperatur: v.temperature,
    vindstyrke: v.windSpeed,
    vindFra: v.windFrom,
    nedbor: v.precipitation,
    symbol: v.symbol,
    hentet: v.fetchedAt,
  };
}

// Slik ser en rad ut i tabellen logg (snake_case, som i databasen).
type LogRow = {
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
  vaer: WeatherJson | null;
  delt_med_lag: boolean;
  opprettet: string;
};

// Det som sendes til databasen ved insert/update.
type LogRowInput = Omit<LogRow, 'id' | 'user_id' | 'opprettet' | 'tidspunkt'> & {
  tidspunkt?: string;
};

// Database (snake_case) → app (camelCase)
function toAppFormat(row: LogRow): LogEntry {
  return {
    id: row.id,
    ownerId: row.user_id,
    title: row.tittel,
    time: row.tidspunkt,
    species: row.art,
    harvested: row.felt,
    count: row.antall,
    note: row.notat,
    lat: row.lat,
    lng: row.lng,
    weather: weatherFromDb(row.vaer),
    sharedWithTeam: row.delt_med_lag ?? false,
  };
}

// App → database. || null gjør tom tekst til null, ?? beholder false og 0.
function toDbFormat(entry: LogEntryInput): LogRowInput {
  return {
    tittel: entry.title,
    tidspunkt: entry.time,
    art: entry.species || null,
    felt: entry.harvested ?? false,
    antall: entry.count ?? null,
    notat: entry.note || null,
    lat: entry.lat ?? null,
    lng: entry.lng ?? null,
    vaer: weatherToDb(entry.weather),
    delt_med_lag: entry.sharedWithTeam ?? false,
  };
}

// Read: egne innlegg og det laget har delt. RLS filtrerer.
export async function fetchLog(): Promise<LogEntry[]> {
  const { data, error } = await supabase
    .from('logg')
    .select('*')
    .order('tidspunkt', { ascending: false });

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente loggen.'));
  // Klienten kjenner ikke tabellene, så radtypen settes her.
  return ((data ?? []) as LogRow[]).map(toAppFormat);
}

// Read: ett innlegg. .single() gir PGRST116 hvis raden mangler eller er skjult av RLS.
export async function fetchLogEntry(id: string): Promise<LogEntry> {
  const { data, error } = await supabase
    .from('logg')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente innlegget.'));
  return toAppFormat(data as LogRow);
}

// Create. .select() gir tilbake den nye raden.
export async function createLog(entry: LogEntryInput): Promise<LogEntry> {
  const { data, error } = await supabase
    .from('logg')
    .insert(toDbFormat(entry))
    .select()
    .single();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke lagre innlegget.'));
  return toAppFormat(data as LogRow);
}

// Update. Treffer ikke RLS noen rad, gir .single() feil i stedet for stille suksess.
export async function updateLog(id: string, entry: LogEntryInput): Promise<LogEntry> {
  const { data, error } = await supabase
    .from('logg')
    .update(toDbFormat(entry))
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke lagre endringene.'));
  return toAppFormat(data as LogRow);
}

// Delete. RLS sletter stille 0 rader for andres innlegg, så antallet sjekkes.
export async function deleteLog(id: string): Promise<void> {
  const { data, error } = await supabase
    .from('logg')
    .delete()
    .eq('id', id)
    .select();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke slette innlegget.'));
  if (!data || data.length === 0) {
    throw new Error('Fant ikke innlegget, eller du har ikke tilgang til å slette det.');
  }
}
