import { supabase } from './supabase';
import { tilNorskFeil, tilNorskRpcFeil } from './feilmeldinger';
import type { Jaktlag, Lagmedlem, Lagrolle } from '../typer';

// Datalaget for jaktlag. Lesing går rett mot tabellene (RLS bestemmer hva som
// kan leses). Opprette, bli med og forlate går gjennom databasefunksjoner
// (supabase.rpc), fordi de gjør flere ting som må skje samlet, og fordi den som
// ikke er med ennå, ikke har lov til å lese laget.

type MedlemskapRad = {
  rolle: Lagrolle;
  jaktlag: { id: string; navn: string } | null;
};

type MedlemRad = {
  user_id: string;
  rolle: Lagrolle;
  samtykke_gitt: string;
};

type ProfilRad = {
  user_id: string;
  navn: string;
};

// Laget brukeren er med i, eller null.
export async function hentMittLag(userId: string): Promise<Jaktlag | null> {
  const { data, error } = await supabase
    .from('lagmedlemmer')
    .select('rolle, jaktlag ( id, navn )') // henter laget via fremmednøkkelen
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente jaktlaget.'));
  const rad = data as MedlemskapRad | null;
  if (!rad?.jaktlag) return null;
  return { id: rad.jaktlag.id, navn: rad.jaktlag.navn, minRolle: rad.rolle };
}

// Medlemmene med navn. To spørringer, fordi lagmedlemmer og profiler bare er
// koblet via auth.users og ikke har en fremmednøkkel mellom seg.
export async function hentMedlemmer(lagId: string): Promise<Lagmedlem[]> {
  const { data, error } = await supabase
    .from('lagmedlemmer')
    .select('user_id, rolle, samtykke_gitt')
    .eq('jaktlag_id', lagId)
    .order('samtykke_gitt');

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente medlemmene.'));
  const medlemmer = (data ?? []) as MedlemRad[];

  const { data: profiler, error: profilFeil } = await supabase
    .from('profiler')
    .select('user_id, navn')
    .in('user_id', medlemmer.map((m) => m.user_id));

  if (profilFeil) throw new Error(tilNorskFeil(profilFeil, 'Kunne ikke hente navnene i laget.'));
  const navn = new Map(((profiler ?? []) as ProfilRad[]).map((p) => [p.user_id, p.navn]));

  return medlemmer.map((m) => ({
    userId: m.user_id,
    navn: navn.get(m.user_id) ?? 'Uten navn',
    rolle: m.rolle,
    medSiden: m.samtykke_gitt,
  }));
}

// Bare lederen får lest koden (RLS). For andre blir svaret null.
export async function hentInvitasjonskode(lagId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('invitasjoner')
    .select('kode')
    .eq('jaktlag_id', lagId)
    .maybeSingle();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente invitasjonskoden.'));
  return (data as { kode: string } | null)?.kode ?? null;
}

export async function opprettLag(lagnavn: string, samtykke: boolean): Promise<void> {
  const { error } = await supabase.rpc('opprett_lag', { lagnavn, samtykke });
  if (error) throw new Error(tilNorskRpcFeil(error));
}

export async function bliMedILag(kode: string, samtykke: boolean): Promise<void> {
  const { error } = await supabase.rpc('bli_med_i_lag', { invitasjonskode: kode, samtykke });
  if (error) throw new Error(tilNorskRpcFeil(error));
}

export async function forlatLag(): Promise<void> {
  const { error } = await supabase.rpc('forlat_lag');
  if (error) throw new Error(tilNorskRpcFeil(error));
}

export async function nyInvitasjonskode(): Promise<string> {
  const { data, error } = await supabase.rpc('ny_invitasjonskode');
  if (error) throw new Error(tilNorskRpcFeil(error));
  return data as string;
}
