import { supabase } from './supabase';
import { toNorwegianError } from './errors';
import type { Profile } from '../types';

// Profilen er navnet som vises for laget. Én rad per bruker i tabellen profiler.

type ProfileRow = {
  user_id: string;
  navn: string;
};

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiler')
    .select('user_id, navn')
    .eq('user_id', userId)
    .maybeSingle(); // null hvis brukeren ikke har lagt inn navn ennå

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente profilen.'));
  if (!data) return null;
  const row = data as ProfileRow;
  return { userId: row.user_id, name: row.navn };
}

// upsert = opprett hvis den ikke finnes, ellers oppdater.
export async function saveProfile(userId: string, name: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiler')
    .upsert({ user_id: userId, navn: name.trim(), oppdatert: new Date().toISOString() })
    .select('user_id, navn')
    .single();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke lagre navnet.'));
  const row = data as ProfileRow;
  return { userId: row.user_id, name: row.navn };
}
