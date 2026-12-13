import type { Dagsvarsel, Soltider, VaerOyeblikk, VaerPunkt, Vaerdata, Vaerverdier } from '../typer';
import { lokalDato } from './format';

// DEL 3: Eksternt REST-API – værdata fra MET Norway (api.met.no).
//
// Vilkår som koden følger:
//  - User-Agent med appnavn og kontaktinfo på hver forespørsel (ellers 403).
//  - Koordinater med maks 4 desimaler. Vi bruker 3 (ca. 100 m) – nøyaktig nok
//    for et værvarsel, og gir flere treff i hurtigbufferen under.
//  - Ikke spør på nytt før tidspunktet i Expires-headeren.
// Data fra MET er lisensiert CC BY 4.0 og krediteres i appen.

const MET_URL = process.env.EXPO_PUBLIC_MET_URL;
const USER_AGENT = process.env.EXPO_PUBLIC_MET_USER_AGENT;

const NETTVERKSFEIL = 'Får ikke kontakt med værtjenesten. Sjekk nettforbindelsen og prøv igjen.';

// --- Formen på svarene fra MET (bare feltene appen bruker) ---

type MetPunkt = {
  time: string;
  data: {
    instant: {
      details: {
        air_temperature: number;
        wind_speed: number;
        wind_from_direction: number;
      };
    };
    next_1_hours?: {
      summary?: { symbol_code?: string };
      details?: { precipitation_amount?: number };
    };
    next_6_hours?: {
      summary?: { symbol_code?: string };
      details?: {
        precipitation_amount?: number;
        air_temperature_max?: number; // bare i complete
        air_temperature_min?: number; // bare i complete
      };
    };
  };
};

type MetVarsel = {
  properties?: { timeseries?: MetPunkt[] };
};

type MetSol = {
  properties?: {
    sunrise?: { time?: string | null };
    sunset?: { time?: string | null };
  };
};

// Ett svar i hurtigbufferen. data er unknown fordi bufferen brukes til begge
// endepunktene – typen settes av den som henter (hentJson<T>).
type Lagret = {
  data: unknown;
  utloper: number;
  hentet: number;
};

type Hentet<T> = {
  data: T;
  utloper: number;
  hentet: number;
  fraBuffer: boolean;
};

// Svar huskes til de utløper (Expires), så vi ikke spør MET unødvendig ofte.
const hurtigbuffer = new Map<string, Lagret>();

function avrund(grader: number): number {
  return Number(grader.toFixed(3));
}

// Felles henting med feilhåndtering. fetch kaster BARE ved nettverksbrudd –
// svar som 403 eller 500 må sjekkes med response.ok.
// Returnerer også når dataene ble hentet, når de utløper og om de kom fra
// hurtigbufferen, så skjermen kan vise brukeren hvor ferske de er.
// <T> er en generisk type: den som kaller, bestemmer hvilken form svaret har.
async function hentJson<T>(url: string): Promise<Hentet<T>> {
  if (!MET_URL || !USER_AGENT) {
    throw new Error('Værtjenesten er ikke satt opp. Sjekk EXPO_PUBLIC_MET_* i .env.');
  }

  const lagret = hurtigbuffer.get(url);
  if (lagret && Date.now() < lagret.utloper) {
    return { ...lagret, data: lagret.data as T, fraBuffer: true };
  }

  let svar: Response;
  try {
    svar = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
  } catch {
    throw new Error(NETTVERKSFEIL);
  }

  if (!svar.ok) {
    if (svar.status === 403) {
      throw new Error('Værtjenesten avviste forespørselen. Prøv igjen senere.');
    }
    if (svar.status === 429) {
      throw new Error('Værtjenesten får for mange forespørsler akkurat nå. Prøv igjen om litt.');
    }
    throw new Error(`Værtjenesten svarte med en feil (${svar.status}). Prøv igjen senere.`);
  }

  const data = (await svar.json()) as T;
  const utloper = Date.parse(svar.headers.get('expires') ?? '') || Date.now() + 10 * 60 * 1000;
  const resultat: Lagret = { data, utloper, hentet: Date.now() };
  hurtigbuffer.set(url, resultat);
  return { data, utloper, hentet: resultat.hentet, fraBuffer: false };
}

// Gjør om ett tidspunkt i MET-varselet til appens format.
function tilVaerpunkt(punkt: MetPunkt): VaerPunkt {
  const detaljer = punkt.data.instant.details;
  const nesteTime = punkt.data.next_1_hours;
  return {
    tidspunkt: punkt.time,
    temperatur: detaljer.air_temperature,
    vindstyrke: detaljer.wind_speed,
    vindFra: detaljer.wind_from_direction,
    nedbor: nesteTime?.details?.precipitation_amount ?? null,
    symbol: nesteTime?.summary?.symbol_code ?? null,
  };
}

// Time for time de neste ca. 48 timene. Bare punkter med next_1_hours har
// timesoppløsning (de første ca. 60 timene).
function lagTimer(serie: MetPunkt[]): VaerPunkt[] {
  return serie
    .slice(1)
    .filter((p) => p.data.next_1_hours)
    .slice(0, 48)
    .map(tilVaerpunkt);
}

// Ett sammendrag per dag, opptil 9 dager.
// Nedbør: de første ca. 60 timene er det én time mellom punktene, og da brukes
// next_1_hours. Lenger fram er det 6 timer mellom punktene, og da brukes next_6_hours.
// Slik telles ingen periode to ganger.
function lagDager(serie: MetPunkt[]): Dagsvarsel[] {
  const perDag = new Map<string, MetPunkt[]>();
  for (const punkt of serie) {
    const dato = lokalDato(punkt.time);
    perDag.set(dato, [...(perDag.get(dato) ?? []), punkt]);
  }

  const dager: Dagsvarsel[] = [];
  for (const [dato, punkter] of perDag) {
    // Siste dag har ofte bare ett punkt (midnatt) og gir et misvisende sammendrag.
    if (punkter.length < 2 && dager.length > 0) continue;

    const temperaturer: number[] = [];
    let nedbor = 0;
    let vindMaks = -1;
    let vindFra = 0;

    for (const p of punkter) {
      const naa = p.data.instant.details;
      const seksTimer = p.data.next_6_hours?.details;
      temperaturer.push(naa.air_temperature);
      // Min/maks for 6 timer brukes bare der det er 6 timer mellom punktene.
      // Ved timespunkter kan 6-timersvinduet gå inn i neste døgn.
      if (!p.data.next_1_hours) {
        if (seksTimer?.air_temperature_max != null) temperaturer.push(seksTimer.air_temperature_max);
        if (seksTimer?.air_temperature_min != null) temperaturer.push(seksTimer.air_temperature_min);
      }

      nedbor += p.data.next_1_hours?.details?.precipitation_amount ?? seksTimer?.precipitation_amount ?? 0;

      if (naa.wind_speed > vindMaks) {
        vindMaks = naa.wind_speed;
        vindFra = naa.wind_from_direction;
      }
    }

    // Symbolet for dagen hentes fra punktet nærmest kl. 13.
    const midtPaDagen = punkter.reduce((best, p) =>
      Math.abs(new Date(p.time).getHours() - 13) < Math.abs(new Date(best.time).getHours() - 13) ? p : best
    );

    dager.push({
      dato,
      tempMin: Math.min(...temperaturer),
      tempMaks: Math.max(...temperaturer),
      nedbor: Math.round(nedbor * 10) / 10,
      vindMaks,
      vindFra,
      symbol:
        midtPaDagen.data.next_6_hours?.summary?.symbol_code ??
        midtPaDagen.data.next_1_hours?.summary?.symbol_code ??
        null,
    });
  }

  return dager.slice(0, 9);
}

// Locationforecast 2.0 (complete): været nå, time for time og per dag.
// complete brukes i stedet for compact fordi bare complete har min/maks-temperatur.
export async function hentVaer(lat: number, lng: number): Promise<Vaerdata> {
  const url = `${MET_URL}/locationforecast/2.0/complete?lat=${avrund(lat)}&lon=${avrund(lng)}`;
  const { data, hentet, utloper, fraBuffer } = await hentJson<MetVarsel>(url);
  const serie = data?.properties?.timeseries;

  if (!serie || serie.length === 0) {
    throw new Error('Værtjenesten har ikke noe varsel for denne posisjonen.');
  }

  return {
    naa: tilVaerpunkt(serie[0]),
    timer: lagTimer(serie),
    dager: lagDager(serie),
    hentet,
    utloper,
    fraBuffer,
  };
}

// Tidssone som «+01:00» – vinter- og sommertid hentes fra telefonen.
function tidssone(): string {
  const minutter = -new Date().getTimezoneOffset();
  const fortegn = minutter >= 0 ? '+' : '-';
  const timer = String(Math.floor(Math.abs(minutter) / 60)).padStart(2, '0');
  const min = String(Math.abs(minutter) % 60).padStart(2, '0');
  return `${fortegn}${timer}:${min}`;
}

// Sunrise 3.0: soloppgang og solnedgang i dag. time er null ved mørketid/midnattssol.
export async function hentSol(lat: number, lng: number): Promise<Soltider> {
  const idag = new Date();
  const dato = `${idag.getFullYear()}-${String(idag.getMonth() + 1).padStart(2, '0')}-${String(idag.getDate()).padStart(2, '0')}`;
  const url = `${MET_URL}/sunrise/3.0/sun?lat=${avrund(lat)}&lon=${avrund(lng)}&date=${dato}&offset=${encodeURIComponent(tidssone())}`;
  const { data } = await hentJson<MetSol>(url);

  return {
    soloppgang: data?.properties?.sunrise?.time ?? null,
    solnedgang: data?.properties?.sunset?.time ?? null,
  };
}

// Det som lagres på et logginnlegg (jsonb): bare været i øyeblikket.
export function lagVaerOyeblikk(naa: Vaerverdier): VaerOyeblikk {
  return {
    temperatur: naa.temperatur,
    vindstyrke: naa.vindstyrke,
    vindFra: naa.vindFra,
    nedbor: naa.nedbor,
    symbol: naa.symbol,
    hentet: new Date().toISOString(),
  };
}

// «SV» fra 225 grader. Vindretning oppgis alltid som retningen vinden kommer FRA.
const kompass = ['N', 'NØ', 'Ø', 'SØ', 'S', 'SV', 'V', 'NV'];
export function vindretningTekst(grader: number | null | undefined): string {
  if (grader == null) return '';
  return kompass[Math.round(grader / 45) % 8];
}
