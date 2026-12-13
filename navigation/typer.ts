import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Posisjon } from '../typer';

// Hver skjerm og hvilke parametere den tar. undefined = ingen parametere.
// Kompilatoren sjekker at navigation.navigate(...) alltid får riktige parametere.
export type LoggStackParams = {
  Logg: undefined;
  LoggDetalj: { id: string };
  LoggSkjema: { id?: string } | undefined; // med id = redigering
};

export type VaerStackParams = {
  VaerHoved: { punkt?: Posisjon } | undefined; // uten punkt = der du står
  Farevarsler: { lat: number; lng: number };
};

export type FaneParams = {
  Kart: undefined;
  LoggFane: NavigatorScreenParams<LoggStackParams>;
  Vaer: NavigatorScreenParams<VaerStackParams>;
  Laget: undefined;
  Profil: undefined;
};

// Props til skjermer i Logg-stacken. CompositeScreenProps gjør at de også kan
// navigere til andre faner.
export type LoggSkjermProps<S extends keyof LoggStackParams> = CompositeScreenProps<
  NativeStackScreenProps<LoggStackParams, S>,
  BottomTabScreenProps<FaneParams>
>;

// Props til skjermer i Vær-stacken.
export type VaerSkjermProps<S extends keyof VaerStackParams> = CompositeScreenProps<
  NativeStackScreenProps<VaerStackParams, S>,
  BottomTabScreenProps<FaneParams>
>;

// Props til skjermer som ligger direkte i en fane.
export type FaneSkjermProps<S extends keyof FaneParams> = BottomTabScreenProps<FaneParams, S>;

// Gir riktige typer også for useNavigation() uten generics.
declare global {
  namespace ReactNavigation {
    interface RootParamList extends FaneParams {}
  }
}
