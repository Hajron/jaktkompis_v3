import { supabase } from './supabase';
import { tilNorskFeil } from './feilmeldinger';
import type { Profil } from '../typer';

// Profilen er navnet som vises for laget. Én rad per bruker i tabellen profiler.

type ProfilRad = {
  user_id: string;
  navn: string;
};

export async function hentProfil(userId: string): Promise<Profil | null> {
  const { data, error } = await supabase
    .from('profiler')
    .select('user_id, navn')
    .eq('user_id', userId)
    .maybeSingle(); // null hvis brukeren ikke har lagt inn navn ennå

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente profilen.'));
  if (!data) return null;
  const rad = data as ProfilRad;
  return { userId: rad.user_id, navn: rad.navn };
}

// upsert = opprett hvis den ikke finnes, ellers oppdater.
export async function lagreProfil(userId: string, navn: string): Promise<Profil> {
  const { data, error } = await supabase
    .from('profiler')
    .upsert({ user_id: userId, navn: navn.trim(), oppdatert: new Date().toISOString() })
    .select('user_id, navn')
    .single();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke lagre navnet.'));
  const rad = data as ProfilRad;
  return { userId: rad.user_id, navn: rad.navn };
}
