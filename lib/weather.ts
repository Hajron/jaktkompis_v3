import type { DayForecast, SunTimes, WeatherSnapshot, WeatherPoint, WeatherData, WeatherValues } from '../types';
import { localDate } from './format';
import { MET_URL, roundCoordinate, fetchJson } from './met';

// DEL 3: eksternt REST-API, værdata fra MET. Selve hentingen ligger i lib/met.ts.


// --- Formen på svarene fra MET (bare feltene appen bruker) ---

type MetPoint = {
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

type MetForecast = {
  properties?: { timeseries?: MetPoint[] };
};

type MetSun = {
  properties?: {
    sunrise?: { time?: string | null };
    sunset?: { time?: string | null };
  };
};

// Gjør om ett tidspunkt i MET-varselet til appens format.
function toWeatherPoint(point: MetPoint): WeatherPoint {
  const details = point.data.instant.details;
  const nextHour = point.data.next_1_hours;
  return {
    time: point.time,
    temperature: details.air_temperature,
    windSpeed: details.wind_speed,
    windFrom: details.wind_from_direction,
    precipitation: nextHour?.details?.precipitation_amount ?? null,
    symbol: nextHour?.summary?.symbol_code ?? null,
  };
}

// Time for time, ca. 48 timer (bare punkter med next_1_hours).
function buildHours(series: MetPoint[]): WeatherPoint[] {
  return series
    .slice(1)
    .filter((p) => p.data.next_1_hours)
    .slice(0, 48)
    .map(toWeatherPoint);
}

// Ett sammendrag per dag (opptil 9). Nedbør fra next_1_hours eller next_6_hours, aldri begge.
function buildDays(series: MetPoint[]): DayForecast[] {
  const byDay = new Map<string, MetPoint[]>();
  for (const point of series) {
    const date = localDate(point.time);
    byDay.set(date, [...(byDay.get(date) ?? []), point]);
  }

  const days: DayForecast[] = [];
  for (const [date, points] of byDay) {
    // Siste dag har ofte bare ett punkt (midnatt) og gir et misvisende sammendrag.
    if (points.length < 2 && days.length > 0) continue;

    const temperatures: number[] = [];
    let precipitation = 0;
    let windMax = -1;
    let windFrom = 0;

    for (const p of points) {
      const now = p.data.instant.details;
      const sixHours = p.data.next_6_hours?.details;
      temperatures.push(now.air_temperature);
      // Min/maks for 6 timer bare der det er 6 timer mellom punktene.
      if (!p.data.next_1_hours) {
        if (sixHours?.air_temperature_max != null) temperatures.push(sixHours.air_temperature_max);
        if (sixHours?.air_temperature_min != null) temperatures.push(sixHours.air_temperature_min);
      }

      precipitation += p.data.next_1_hours?.details?.precipitation_amount ?? sixHours?.precipitation_amount ?? 0;

      if (now.wind_speed > windMax) {
        windMax = now.wind_speed;
        windFrom = now.wind_from_direction;
      }
    }

    // Symbolet for dagen hentes fra punktet nærmest kl. 13.
    const midday = points.reduce((best, p) =>
      Math.abs(new Date(p.time).getHours() - 13) < Math.abs(new Date(best.time).getHours() - 13) ? p : best
    );

    days.push({
      date,
      tempMin: Math.min(...temperatures),
      tempMax: Math.max(...temperatures),
      precipitation: Math.round(precipitation * 10) / 10,
      windMax,
      windFrom,
      symbol:
        midday.data.next_6_hours?.summary?.symbol_code ??
        midday.data.next_1_hours?.summary?.symbol_code ??
        null,
    });
  }

  return days.slice(0, 9);
}

// Locationforecast 2.0 complete (eneste med min/maks): nå, timer og dager.
export async function fetchWeather(lat: number, lng: number): Promise<WeatherData> {
  const url = `${MET_URL}/locationforecast/2.0/complete?lat=${roundCoordinate(lat)}&lon=${roundCoordinate(lng)}`;
  const { data, fetchedAt, expiresAt, fromCache } = await fetchJson<MetForecast>(url);
  const series = data?.properties?.timeseries;

  if (!series || series.length === 0) {
    throw new Error('Værtjenesten har ikke noe varsel for denne posisjonen.');
  }

  return {
    now: toWeatherPoint(series[0]),
    hours: buildHours(series),
    days: buildDays(series),
    fetchedAt,
    expiresAt,
    fromCache,
  };
}

// Tidssone som «+01:00» – vinter- og sommertid hentes fra telefonen.
function timeZone(): string {
  const minutes = -new Date().getTimezoneOffset();
  const sign = minutes >= 0 ? '+' : '-';
  const hours = String(Math.floor(Math.abs(minutes) / 60)).padStart(2, '0');
  const min = String(Math.abs(minutes) % 60).padStart(2, '0');
  return `${sign}${hours}:${min}`;
}

// Sunrise 3.0: soloppgang og solnedgang i dag. time er null ved mørketid/midnattssol.
export async function fetchSun(lat: number, lng: number): Promise<SunTimes> {
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const url = `${MET_URL}/sunrise/3.0/sun?lat=${roundCoordinate(lat)}&lon=${roundCoordinate(lng)}&date=${date}&offset=${encodeURIComponent(timeZone())}`;
  const { data } = await fetchJson<MetSun>(url);

  return {
    sunrise: data?.properties?.sunrise?.time ?? null,
    sunset: data?.properties?.sunset?.time ?? null,
  };
}

// Det som lagres på et logginnlegg (jsonb): bare været i øyeblikket.
export function createWeatherSnapshot(now: WeatherValues): WeatherSnapshot {
  return {
    temperature: now.temperature,
    windSpeed: now.windSpeed,
    windFrom: now.windFrom,
    precipitation: now.precipitation,
    symbol: now.symbol,
    fetchedAt: new Date().toISOString(),
  };
}

// «SV» fra 225 grader. Vindretning oppgis alltid som retningen vinden kommer FRA.
const compass = ['N', 'NØ', 'Ø', 'SØ', 'S', 'SV', 'V', 'NV'];
export function windDirectionLabel(degrees: number | null | undefined): string {
  if (degrees == null) return '';
  return compass[Math.round(degrees / 45) % 8];
}
