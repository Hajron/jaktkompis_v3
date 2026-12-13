// Felles henting fra MET Norway (api.met.no). Brukes av vær, farevarsler og
// live nedbør, så reglene fra MET bare er skrevet ett sted.
//
// Vilkår som koden følger:
//  - User-Agent med appnavn og kontaktinfo på hver forespørsel (ellers 403).
//  - Koordinater med maks 4 desimaler. Vi bruker 3 (ca. 100 m) – nøyaktig nok
//    for vær, og gir flere treff i hurtigbufferen.
//  - Ikke spør på nytt før tidspunktet i Expires-headeren.
// Data fra MET er lisensiert CC BY 4.0 og krediteres i appen.

export const MET_URL = process.env.EXPO_PUBLIC_MET_URL;
const USER_AGENT = process.env.EXPO_PUBLIC_MET_USER_AGENT;

const NETTVERKSFEIL = 'Får ikke kontakt med MET. Sjekk nettforbindelsen og prøv igjen.';

// Ett svar i hurtigbufferen. data er unknown fordi bufferen brukes til flere
// endepunkter – typen settes av den som henter (hentJson<T>).
type Lagret = {
  data: unknown;
  utloper: number;
  hentet: number;
};

export type Hentet<T> = {
  data: T;
  utloper: number;
  hentet: number;
  fraBuffer: boolean;
};

// Svar huskes til de utløper (Expires), så vi ikke spør MET unødvendig ofte.
const hurtigbuffer = new Map<string, Lagret>();

export function avrund(grader: number): number {
  return Number(grader.toFixed(3));
}

// fetch kaster BARE ved nettverksbrudd – svar som 403 eller 500 må sjekkes med
// response.ok. Returnerer også når dataene ble hentet, når de utløper og om de
// kom fra hurtigbufferen, så skjermen kan vise hvor ferske de er.
// <T> er en generisk type: den som kaller, bestemmer hvilken form svaret har.
export async function hentJson<T>(url: string): Promise<Hentet<T>> {
  if (!MET_URL || !USER_AGENT) {
    throw new Error('MET er ikke satt opp. Sjekk EXPO_PUBLIC_MET_* i .env.');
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
      throw new Error('MET avviste forespørselen. Prøv igjen senere.');
    }
    if (svar.status === 429) {
      throw new Error('MET får for mange forespørsler akkurat nå. Prøv igjen om litt.');
    }
    throw new Error(`MET svarte med en feil (${svar.status}). Prøv igjen senere.`);
  }

  const data = (await svar.json()) as T;
  const utloper = Date.parse(svar.headers.get('expires') ?? '') || Date.now() + 10 * 60 * 1000;
  const resultat: Lagret = { data, utloper, hentet: Date.now() };
  hurtigbuffer.set(url, resultat);
  return { data, utloper, hentet: resultat.hentet, fraBuffer: false };
}
