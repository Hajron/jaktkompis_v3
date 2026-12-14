import { MET_URL, roundCoordinate, fetchJson } from './met';
import type { PrecipitationPoint, PrecipitationForecast, Position, RadarCoverage } from '../types';

// Live nedbør fra MET (Nowcast 2.0), hvert 5. minutt knapt to timer fram. Kun Norden.

type NowcastPoint = {
  time: string;
  data: { instant: { details: { precipitation_rate?: number } } };
};

type NowcastResponse = {
  properties: {
    meta: { radar_coverage?: string };
    timeseries: NowcastPoint[];
  };
};

// Under dette regnes det som opphold (mm/t). Fjerner støy fra radaren.
const THRESHOLD = 0.1;

function toCoverage(value: string | undefined): RadarCoverage {
  if (value === 'ok') return 'ok';
  if (value === 'temporarily unavailable') return 'unavailable';
  return 'none';
}

// Minutter fra nå, rundet til nærmeste 5.
function minutesUntil(time: string): number {
  const minutes = (Date.parse(time) - Date.now()) / 60000;
  return Math.max(5, Math.round(minutes / 5) * 5);
}

// Lager én setning brukeren kan lese på et blikk.
export function buildSummary(points: PrecipitationPoint[]): string {
  if (points.length === 0) return 'Ingen nedbørsdata for denne posisjonen.';

  const isWet = (p: PrecipitationPoint) => p.mmPerHour >= THRESHOLD;

  if (isWet(points[0])) {
    const dry = points.find((p) => !isWet(p));
    return dry
      ? `Nedbør nå. Opphold om ca. ${minutesUntil(dry.time)} min.`
      : 'Nedbør nå og de neste to timene.';
  }

  const precipitation = points.find(isWet);
  return precipitation
    ? `Nedbør om ca. ${minutesUntil(precipitation.time)} min.`
    : 'Opphold de neste to timene.';
}

export async function fetchPrecipitation(position: Position): Promise<PrecipitationForecast> {
  const { data, fetchedAt, fromCache } = await fetchJson<NowcastResponse>(
    `${MET_URL}/nowcast/2.0/complete?lat=${roundCoordinate(position.lat)}&lon=${roundCoordinate(position.lng)}`
  );

  const coverage = toCoverage(data?.properties?.meta?.radar_coverage);

  // Bare punkter som faktisk har en nedbørsverdi tas med.
  const points: PrecipitationPoint[] = [];
  for (const p of data?.properties?.timeseries ?? []) {
    const value = p.data?.instant?.details?.precipitation_rate;
    if (typeof value === 'number') {
      points.push({ time: p.time, mmPerHour: value });
    }
  }

  return {
    coverage,
    points: coverage === 'ok' ? points : [],
    summary: coverage === 'ok' ? buildSummary(points) : '',
    max: Math.max(0, ...points.map((p) => p.mmPerHour)),
    fetchedAt,
    fromCache,
  };
}
