import { supabase } from './supabase';
import { toNorwegianError, toNorwegianRpcError } from './errors';
import type { Team, TeamMember, TeamRole } from '../types';

// Datalaget for jaktlag. Lesing via tabeller (RLS), endringer via databasefunksjoner (rpc).

type MembershipRow = {
  rolle: TeamRole;
  jaktlag: { id: string; navn: string } | null;
};

type MemberRow = {
  user_id: string;
  rolle: TeamRole;
  samtykke_gitt: string;
};

type ProfileRow = {
  user_id: string;
  navn: string;
};

// Laget brukeren er med i, eller null.
export async function fetchMyTeam(userId: string): Promise<Team | null> {
  const { data, error } = await supabase
    .from('lagmedlemmer')
    .select('rolle, jaktlag ( id, navn )') // henter laget via fremmednøkkelen
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente jaktlaget.'));
  const row = data as MembershipRow | null;
  if (!row?.jaktlag) return null;
  return { id: row.jaktlag.id, name: row.jaktlag.navn, myRole: row.rolle };
}

// Medlemmer med navn. To spørringer: ingen fremmednøkkel mellom lagmedlemmer og profiler.
export async function fetchMembers(teamId: string): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from('lagmedlemmer')
    .select('user_id, rolle, samtykke_gitt')
    .eq('jaktlag_id', teamId)
    .order('samtykke_gitt');

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente medlemmene.'));
  const members = (data ?? []) as MemberRow[];

  const { data: profiles, error: profileError } = await supabase
    .from('profiler')
    .select('user_id, navn')
    .in('user_id', members.map((m) => m.user_id));

  if (profileError) throw new Error(toNorwegianError(profileError, 'Kunne ikke hente navnene i laget.'));
  const names = new Map(((profiles ?? []) as ProfileRow[]).map((p) => [p.user_id, p.navn]));

  return members.map((m) => ({
    userId: m.user_id,
    name: names.get(m.user_id) ?? 'Uten navn',
    role: m.rolle,
    memberSince: m.samtykke_gitt,
  }));
}

// Bare lederen får lest koden (RLS). For andre blir svaret null.
export async function fetchInviteCode(teamId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('invitasjoner')
    .select('kode')
    .eq('jaktlag_id', teamId)
    .maybeSingle();

  if (error) throw new Error(toNorwegianError(error, 'Kunne ikke hente invitasjonskoden.'));
  return (data as { code: string } | null)?.code ?? null;
}

export async function createTeam(teamName: string, consent: boolean): Promise<void> {
  const { error } = await supabase.rpc('opprett_lag', { lagnavn: teamName, samtykke: consent });
  if (error) throw new Error(toNorwegianRpcError(error));
}

export async function joinTeam(code: string, consent: boolean): Promise<void> {
  const { error } = await supabase.rpc('bli_med_i_lag', { invitasjonskode: code, samtykke: consent });
  if (error) throw new Error(toNorwegianRpcError(error));
}

export async function leaveTeam(): Promise<void> {
  const { error } = await supabase.rpc('forlat_lag');
  if (error) throw new Error(toNorwegianRpcError(error));
}

export async function createInviteCode(): Promise<string> {
  const { data, error } = await supabase.rpc('ny_invitasjonskode');
  if (error) throw new Error(toNorwegianRpcError(error));
  return data as string;
}
