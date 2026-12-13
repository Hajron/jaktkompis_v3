import { MET_URL, avrund, hentJson } from './met';
import type { Nedborpunkt, Nedborvarsel, Posisjon, Radardekning } from '../typer';

// Live nedbør fra MET Norway (Nowcast 2.0): radarbasert nedbør hvert 5. minutt,
// knapt to timer fram. Oppdateres av MET hvert 5. minutt og finnes bare i Norden.
// Der radaren ikke dekker, mangler precipitation_rate – det må appen tåle.

type NowcastPunkt = {
  time: string;
  data: { instant: { details: { precipitation_rate?: number } } };
};

type NowcastSvar = {
  properties: {
    meta: { radar_coverage?: string };
    timeseries: NowcastPunkt[];
  };
};

// Under dette regnes det som opphold (mm/t). Fjerner støy fra radaren.
const GRENSE = 0.1;

function tilDekning(verdi: string | undefined): Radardekning {
  if (verdi === 'ok') return 'ok';
  if (verdi === 'temporarily unavailable') return 'midlertidig';
  return 'ingen';
}

// Minutter fra nå, rundet til nærmeste 5.
function minutterTil(tidspunkt: string): number {
  const minutter = (Date.parse(tidspunkt) - Date.now()) / 60000;
  return Math.max(5, Math.round(minutter / 5) * 5);
}

// Lager én setning brukeren kan lese på et blikk.
export function lagOppsummering(punkter: Nedborpunkt[]): string {
  if (punkter.length === 0) return 'Ingen nedbørsdata for denne posisjonen.';

  const vatt = (p: Nedborpunkt) => p.mmPerTime >= GRENSE;

  if (vatt(punkter[0])) {
    const opphold = punkter.find((p) => !vatt(p));
    return opphold
      ? `Nedbør nå. Opphold om ca. ${minutterTil(opphold.tidspunkt)} min.`
      : 'Nedbør nå og de neste to timene.';
  }

  const nedbor = punkter.find(vatt);
  return nedbor
    ? `Nedbør om ca. ${minutterTil(nedbor.tidspunkt)} min.`
    : 'Opphold de neste to timene.';
}

export async function hentNedbor(posisjon: Posisjon): Promise<Nedborvarsel> {
  const { data, hentet, fraBuffer } = await hentJson<NowcastSvar>(
    `${MET_URL}/nowcast/2.0/complete?lat=${avrund(posisjon.lat)}&lon=${avrund(posisjon.lng)}`
  );

  const dekning = tilDekning(data?.properties?.meta?.radar_coverage);

  // Bare punkter som faktisk har en nedbørsverdi tas med.
  const punkter: Nedborpunkt[] = [];
  for (const p of data?.properties?.timeseries ?? []) {
    const verdi = p.data?.instant?.details?.precipitation_rate;
    if (typeof verdi === 'number') {
      punkter.push({ tidspunkt: p.time, mmPerTime: verdi });
    }
  }

  return {
    dekning,
    punkter: dekning === 'ok' ? punkter : [],
    oppsummering: dekning === 'ok' ? lagOppsummering(punkter) : '',
    maks: Math.max(0, ...punkter.map((p) => p.mmPerTime)),
    hentet,
    fraBuffer,
  };
}
