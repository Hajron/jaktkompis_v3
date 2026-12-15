import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

// Datamodellene i appen.

export type Position = {
  lat: number;
  lng: number;
};

export type GpsPosition = Position & {
  accuracy: number | null; // meter
};

// Feltene som trengs for å vise vær. Felles for varsel og lagret øyeblikksbilde.
export type WeatherValues = {
  temperature: number;
  windSpeed: number;
  windFrom: number; // grader, retningen vinden kommer FRA
  precipitation: number | null; // mm neste time
  symbol: string | null; // MET-symbolkode, f.eks. «partlycloudy_day»
};

// Ett tidspunkt i varselet fra MET.
export type WeatherPoint = WeatherValues & {
  time: string;
};

// Det som lagres på et logginnlegg (kolonnen `vaer`, jsonb).
export type WeatherSnapshot = WeatherValues & {
  fetchedAt: string;
};

// Oppsummering av én dag i varselet.
export type DayForecast = {
  date: string; // ÅÅÅÅ-MM-DD i lokal tid
  tempMin: number;
  tempMax: number;
  precipitation: number; // mm for dagen, så langt varselet går
  windMax: number; // m/s
  windFrom: number; // retningen ved sterkest vind
  symbol: string | null; // typisk vær midt på dagen
};

export type WeatherData = {
  now: WeatherPoint;
  hours: WeatherPoint[]; // time for time, ca. 48 timer framover
  days: DayForecast[]; // opptil 9 dager, i dag først
  fetchedAt: number; // ms siden 1970
  expiresAt: number; // ms siden 1970
  fromCache: boolean;
};

export type SunTimes = {
  sunrise: string | null; // null ved mørketid/midnattssol
  sunset: string | null;
};

// Et logginnlegg slik appen bruker det (camelCase).
export type LogEntry = {
  id: string;
  ownerId: string;
  title: string;
  time: string;
  species: string | null;
  harvested: boolean;
  count: number | null;
  note: string | null;
  lat: number | null;
  lng: number | null;
  weather: WeatherSnapshot | null;
  sharedWithTeam: boolean;
};

// Det skjemaet sender. Bare title er påkrevd.
export type LogEntryInput = {
  title: string;
  time?: string;
  species?: string | null;
  harvested?: boolean;
  count?: number | null;
  note?: string | null;
  lat?: number | null;
  lng?: number | null;
  weather?: WeatherSnapshot | null;
  sharedWithTeam?: boolean;
};

// Gyldige ikonnavn i Ionicons. Skrivefeil i et ikonnavn blir da en kompileringsfeil.
export type IconName = ComponentProps<typeof Ionicons>['name'];

// --- Farevarsler fra MET ---

export type AlertLevel = 'yellow' | 'orange' | 'red';

export type WeatherAlert = {
  id: string;
  name: string; // f.eks. «Kuling», «Snø»
  level: AlertLevel;
  area: string;
  severity: string | null; // f.eks. «Utfordrende situasjon»
  description: string | null;
  consequences: string | null;
  row: string | null; // hva du bør gjøre
  from: string | null;
  to: string | null;
  link: string | null; // mer informasjon hos MET
};

export type AlertList = {
  alerts: WeatherAlert[]; // mest alvorlige først
  fetchedAt: number;
  fromCache: boolean;
};

// --- Live nedbør (MET Nowcast) ---

// ok = radar virker, unavailable = nede nå, none = utenfor dekning.
export type RadarCoverage = 'ok' | 'unavailable' | 'none';

export type PrecipitationPoint = {
  time: string;
  mmPerHour: number;
};

export type PrecipitationForecast = {
  coverage: RadarCoverage;
  points: PrecipitationPoint[]; // hvert 5. minutt, knapt to timer fram
  summary: string; // f.eks. «Nedbør om ca. 20 min»
  max: number; // høyeste intensitet i perioden, mm/t
  fetchedAt: number;
  fromCache: boolean;
};

// --- Jaktlag ---

export type TeamRole = 'leder' | 'medlem';

export type Profile = {
  userId: string;
  name: string;
};

export type Team = {
  id: string;
  name: string;
  myRole: TeamRole;
};

export type TeamMember = {
  userId: string;
  name: string;
  role: TeamRole;
  memberSince: string;
};

// En posisjon delt med laget. Tidspunktet settes av serveren.
export type SharedPosition = {
  userId: string;
  lat: number;
  lng: number;
  accuracy: number | null; // meter
  sharedAt: string;
};
