import { Ionicons } from '@expo/vector-icons';
import type { IconName } from '../types';

type Symbol = {
  pattern: RegExp;
  text: string;
  icon: IconName;
  night?: IconName; // eget ikon om natten, der det finnes
};

// MET-symbolkode → norsk tekst og ikon. Rekkefølgen betyr noe (torden før regn).
const symbols: Symbol[] = [
  { pattern: /thunder/, text: 'Torden', icon: 'thunderstorm-outline' },
  { pattern: /sleet/, text: 'Sludd', icon: 'rainy-outline' },
  { pattern: /snow/, text: 'Snø', icon: 'snow-outline' },
  { pattern: /rain/, text: 'Regn', icon: 'rainy-outline' },
  { pattern: /fog/, text: 'Tåke', icon: 'cloudy-outline' },
  { pattern: /^cloudy/, text: 'Skyet', icon: 'cloud-outline' },
  { pattern: /partlycloudy/, text: 'Delvis skyet', icon: 'partly-sunny-outline', night: 'cloudy-night-outline' },
  { pattern: /fair/, text: 'Lettskyet', icon: 'partly-sunny-outline', night: 'cloudy-night-outline' },
  { pattern: /clearsky/, text: 'Klarvær', icon: 'sunny-outline', night: 'moon-outline' },
];

function findSymbol(code: string | null): Symbol | null {
  if (!code) return null;
  return symbols.find((s) => s.pattern.test(code)) ?? null;
}

export function weatherLabel(code: string | null): string {
  return findSymbol(code)?.text ?? 'Ukjent';
}

type WeatherIconProps = {
  symbol: string | null;
  size: number;
  color: string;
};

export default function WeatherIcon({ symbol, size, color }: WeatherIconProps) {
  const match = findSymbol(symbol);
  const isNight = symbol?.endsWith('_night');
  const name: IconName = match ? (isNight && match.night ? match.night : match.icon) : 'help-circle-outline';
  return <Ionicons name={name} size={size} color={color} />;
}
