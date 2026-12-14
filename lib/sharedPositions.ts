import { supabase } from './supabase';
import { toNorwegianError } from './errors';
import { getMyPosition } from './location';
import type { SharedPosition } from '../types';

// Deling av posisjon med laget, bare når brukeren selv trykker.

type PositionRow = {
  user_id: string;
  lat: number;
  lng: number;
  noyaktighet: number | null;
  delt: string;
};

// Eldre posisjoner vises ikke.
const MAX_AGE_HOURS = 12;

function toAppFormat(row: PositionRow): SharedPosition {
  return {
    userId: row.user_id,
    lat: row.lat,
    lng: row.lng,
    accuracy: row.noyaktighet,
    sharedAt: row.delt,
  };
}

export async function shareMyPosition(userId: string): Promise<SharedPosition> {
  const gps = await getMyPosition();
  const { data, error } = await supabase
    .from('posisjoner')
    .upsert({
      user_id: userId,
      lat: gps.lat,
      lng: gps.lng,
      noyaktighet: gps.accuracy,
    })
    .select()
    .single();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke dele posisjonen.'));
  return toAppFormat(data as PositionRow);
}

export async function deleteMyPosition(userId: string): Promise<void> {
  const { error } = await supabase.from('posisjoner').delete().eq('user_id', userId);
  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke slutte å dele posisjonen.'));
}

// Egen og lagets posisjoner (RLS filtrerer).
export async function fetchSharedPositions(): Promise<SharedPosition[]> {
  const limit = new Date(Date.now() - MAX_AGE_HOURS * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('posisjoner')
    .select('*')
    .gte('delt', limit);

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente lagets posisjoner.'));
  return ((data ?? []) as PositionRow[]).map(toAppFormat);
}
