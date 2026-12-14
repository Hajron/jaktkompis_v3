import { supabase } from './supabase';
import { tilNorskFeil } from './feilmeldinger';
import { hentMinPosisjon } from './posisjon';
import type { DeltPosisjon } from '../typer';

// Deling av posisjon med laget, bare når brukeren selv trykker.

type PosisjonRad = {
  user_id: string;
  lat: number;
  lng: number;
  noyaktighet: number | null;
  delt: string;
};

// Eldre posisjoner vises ikke.
const MAKS_ALDER_TIMER = 12;

function tilAppFormat(rad: PosisjonRad): DeltPosisjon {
  return {
    userId: rad.user_id,
    lat: rad.lat,
    lng: rad.lng,
    noyaktighet: rad.noyaktighet,
    delt: rad.delt,
  };
}

export async function delMinPosisjon(userId: string): Promise<DeltPosisjon> {
  const gps = await hentMinPosisjon();
  const { data, error } = await supabase
    .from('posisjoner')
    .upsert({
      user_id: userId,
      lat: gps.lat,
      lng: gps.lng,
      noyaktighet: gps.noyaktighet,
    })
    .select()
    .single();

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke dele posisjonen.'));
  return tilAppFormat(data as PosisjonRad);
}

export async function slettMinPosisjon(userId: string): Promise<void> {
  const { error } = await supabase.from('posisjoner').delete().eq('user_id', userId);
  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke slutte å dele posisjonen.'));
}

// Egen og lagets posisjoner (RLS filtrerer).
export async function hentDeltePosisjoner(): Promise<DeltPosisjon[]> {
  const grense = new Date(Date.now() - MAKS_ALDER_TIMER * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('posisjoner')
    .select('*')
    .gte('delt', grense);

  if (error) throw new Error(tilNorskFeil(error, 'Kunne ikke hente lagets posisjoner.'));
  return ((data ?? []) as PosisjonRad[]).map(tilAppFormat);
}
