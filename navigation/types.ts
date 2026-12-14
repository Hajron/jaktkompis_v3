import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Position } from '../types';

// Skjermer og parametere. Kompilatoren sjekker navigate(...).
export type LogStackParams = {
  LogList: undefined;
  LogDetail: { id: string };
  LogForm: { id?: string } | undefined; // med id = redigering
};

export type WeatherStackParams = {
  WeatherMain: { point?: Position } | undefined; // uten punkt = der du står
  Alerts: { lat: number; lng: number };
};

export type TabParams = {
  MapTab: undefined;
  LogTab: NavigatorScreenParams<LogStackParams>;
  WeatherTab: NavigatorScreenParams<WeatherStackParams>;
  TeamTab: undefined;
  ProfileTab: undefined;
};

// Props i Logg-stacken. Kan også navigere til andre faner.
export type LogScreenProps<S extends keyof LogStackParams> = CompositeScreenProps<
  NativeStackScreenProps<LogStackParams, S>,
  BottomTabScreenProps<TabParams>
>;

// Props til skjermer i Vær-stacken.
export type WeatherScreenProps<S extends keyof WeatherStackParams> = CompositeScreenProps<
  NativeStackScreenProps<WeatherStackParams, S>,
  BottomTabScreenProps<TabParams>
>;

// Props til skjermer som ligger direkte i en fane.
export type TabScreenProps<S extends keyof TabParams> = BottomTabScreenProps<TabParams, S>;

// Gir riktige typer også for useNavigation() uten generics.
declare global {
  namespace ReactNavigation {
    interface RootParamList extends TabParams {}
  }
}
