import { MET_URL, avrund, hentJson } from './met';
import type { Farenivaa, Farevarsel, Farevarsler, Posisjon } from '../typer';

// Farevarsler fra MET Norway (MetAlerts 2.0): aktive varsler som gjelder posisjonen.
// GeoJSON-formatet er merket beta av MET, og nye felt kan komme. Derfor er alle
// feltene valgfrie her, og varsler som mangler nivå hoppes over i stedet for å krasje.

type MetVarselEgenskaper = {
  id?: string;
  status?: string; // «Actual» eller «Test»
  eventAwarenessName?: string;
  awareness_level?: string; // f.eks. «2; yellow; Moderate»
  riskMatrixColor?: string; // f.eks. «Yellow»
  area?: string;
  awarenessSeriousness?: string;
  description?: string;
  consequences?: string;
  instruction?: string;
  web?: string;
};

type MetVarsel = {
  properties?: MetVarselEgenskaper;
  when?: { interval?: string[] };
};

type MetVarselSvar = {
  features?: MetVarsel[];
};

// Testmodus: henter alle aktive varsler i Norge i stedet for der du er, så
// visningen kan testes også når det ikke finnes varsler i nærheten.
const DEMO = process.env.EXPO_PUBLIC_FAREVARSEL_DEMO === '1';

const rang: Record<Farenivaa, number> = { gult: 1, oransje: 2, rodt: 3 };

export const nivaaTekst: Record<Farenivaa, string> = {
  gult: 'Gult',
  oransje: 'Oransje',
  rodt: 'Rødt',
};

// «2; yellow; Moderate» → 'gult'. Faller tilbake på riskMatrixColor.
function tilNivaa(e: MetVarselEgenskaper): Farenivaa | null {
  const tall = Number(e.awareness_level?.split(';')[0]);
  if (tall === 2) return 'gult';
  if (tall === 3) return 'oransje';
  if (tall === 4) return 'rodt';

  const farge = e.riskMatrixColor?.toLowerCase();
  if (farge === 'yellow') return 'gult';
  if (farge === 'orange') return 'oransje';
  if (farge === 'red') return 'rodt';
  return null;
}

function tilFarevarsel(v: MetVarsel): Farevarsel | null {
  const e = v.properties;
  if (!e) return null;
  if (e.status && e.status !== 'Actual') return null; // ikke testvarsler fra MET

  const nivaa = tilNivaa(e);
  if (!nivaa) return null;

  return {
    id: e.id ?? `${e.eventAwarenessName}-${e.area}-${v.when?.interval?.[0]}`,
    navn: e.eventAwarenessName ?? 'Farevarsel',
    nivaa,
    omrade: e.area ?? '',
    alvor: e.awarenessSeriousness ?? null,
    beskrivelse: e.description ?? null,
    konsekvenser: e.consequences ?? null,
    rad: e.instruction ?? null,
    fra: v.when?.interval?.[0] ?? null,
    til: v.when?.interval?.[1] ?? null,
    lenke: e.web ?? null,
  };
}

export async function hentFarevarsler(posisjon: Posisjon): Promise<Farevarsler> {
  const sok = DEMO ? '' : `?lat=${avrund(posisjon.lat)}&lon=${avrund(posisjon.lng)}`;
  const { data, hentet, fraBuffer } = await hentJson<MetVarselSvar>(
    `${MET_URL}/metalerts/2.0/current.json${sok}`
  );

  const varsler = (data?.features ?? [])
    .map(tilFarevarsel)
    .filter((v): v is Farevarsel => v !== null)
    .sort((a, b) => rang[b.nivaa] - rang[a.nivaa]);

  return { varsler: DEMO ? varsler.slice(0, 3) : varsler, hentet, fraBuffer };
}
