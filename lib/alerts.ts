import { MET_URL, roundCoordinate, fetchJson } from './met';
import type { AlertLevel, WeatherAlert, AlertList, Position } from '../types';

// Farevarsler fra MET (MetAlerts 2.0). Formatet er beta, så alle felt er valgfrie.

type MetAlertProperties = {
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

type MetAlert = {
  properties?: MetAlertProperties;
  when?: { interval?: string[] };
};

type MetAlertResponse = {
  features?: MetAlert[];
};

// Testmodus: alle aktive varsler i Norge.
const DEMO_MODE = process.env.EXPO_PUBLIC_FAREVARSEL_DEMO === '1';

const rank: Record<AlertLevel, number> = { yellow: 1, orange: 2, red: 3 };

export const levelLabel: Record<AlertLevel, string> = {
  yellow: 'Gult',
  orange: 'Oransje',
  red: 'Rødt',
};

// «2; yellow; Moderate» → 'yellow'. Ellers riskMatrixColor.
function toLevel(e: MetAlertProperties): AlertLevel | null {
  const num = Number(e.awareness_level?.split(';')[0]);
  if (num === 2) return 'yellow';
  if (num === 3) return 'orange';
  if (num === 4) return 'red';

  const color = e.riskMatrixColor?.toLowerCase();
  if (color === 'yellow') return 'yellow';
  if (color === 'orange') return 'orange';
  if (color === 'red') return 'red';
  return null;
}

function toAlert(v: MetAlert): WeatherAlert | null {
  const e = v.properties;
  if (!e) return null;
  if (e.status && e.status !== 'Actual') return null; // ikke testvarsler fra MET

  const level = toLevel(e);
  if (!level) return null;

  return {
    id: e.id ?? `${e.eventAwarenessName}-${e.area}-${v.when?.interval?.[0]}`,
    name: e.eventAwarenessName ?? 'Farevarsel',
    level,
    area: e.area ?? '',
    severity: e.awarenessSeriousness ?? null,
    description: e.description ?? null,
    consequences: e.consequences ?? null,
    row: e.instruction ?? null,
    from: v.when?.interval?.[0] ?? null,
    to: v.when?.interval?.[1] ?? null,
    link: e.web ?? null,
  };
}

export async function fetchAlerts(position: Position): Promise<AlertList> {
  const query = DEMO_MODE ? '' : `?lat=${roundCoordinate(position.lat)}&lon=${roundCoordinate(position.lng)}`;
  const { data, fetchedAt, fromCache } = await fetchJson<MetAlertResponse>(
    `${MET_URL}/metalerts/2.0/current.json${query}`
  );

  const alerts = (data?.features ?? [])
    .map(toAlert)
    .filter((v): v is WeatherAlert => v !== null)
    .sort((a, b) => rank[b.level] - rank[a.level]);

  return { alerts: DEMO_MODE ? alerts.slice(0, 3) : alerts, fetchedAt, fromCache };
}
