// Felles henting fra MET: User-Agent, maks 3 desimaler, hurtigbuffer til Expires. CC BY 4.0.

export const MET_URL = process.env.EXPO_PUBLIC_MET_URL;
const USER_AGENT = process.env.EXPO_PUBLIC_MET_USER_AGENT;

const NETWORK_ERROR = 'Får ikke kontakt med MET. Sjekk nettforbindelsen og prøv igjen.';

// Ett svar i hurtigbufferen. Typen settes av den som henter (fetchJson<T>).
type CacheEntry = {
  data: unknown;
  expiresAt: number;
  fetchedAt: number;
};

export type Fetched<T> = {
  data: T;
  expiresAt: number;
  fetchedAt: number;
  fromCache: boolean;
};

// Svar huskes til de utløper (Expires), så vi ikke spør MET unødvendig ofte.
const cache = new Map<string, CacheEntry>();

export function roundCoordinate(degrees: number): number {
  return Number(degrees.toFixed(3));
}

// fetch kaster bare ved nettverksbrudd, så response.ok sjekkes. <T> = svarets form.
export async function fetchJson<T>(url: string): Promise<Fetched<T>> {
  if (!MET_URL || !USER_AGENT) {
    throw new Error('MET er ikke satt opp. Sjekk EXPO_PUBLIC_MET_* i .env.');
  }

  const stored = cache.get(url);
  if (stored && Date.now() < stored.expiresAt) {
    return { ...stored, data: stored.data as T, fromCache: true };
  }

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('MET avviste forespørselen. Prøv igjen senere.');
    }
    if (response.status === 429) {
      throw new Error('MET får for mange forespørsler akkurat nå. Prøv igjen om litt.');
    }
    throw new Error(`MET svarte med en feil (${response.status}). Prøv igjen senere.`);
  }

  const data = (await response.json()) as T;
  const expiresAt = Date.parse(response.headers.get('expires') ?? '') || Date.now() + 10 * 60 * 1000;
  const result: CacheEntry = { data, expiresAt, fetchedAt: Date.now() };
  cache.set(url, result);
  return { data, expiresAt, fetchedAt: result.fetchedAt, fromCache: false };
}
