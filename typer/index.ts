import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

// Datamodellene i appen. Brukes av lib/, komponentene og skjermene, så
// editoren og kompilatoren vet nøyaktig hvilke felt som finnes.

export type Posisjon = {
  lat: number;
  lng: number;
};

export type GpsPosisjon = Posisjon & {
  noyaktighet: number | null; // meter
};

// Feltene som trengs for å vise vær. Felles for varsel og lagret øyeblikksbilde.
export type Vaerverdier = {
  temperatur: number;
  vindstyrke: number;
  vindFra: number; // grader, retningen vinden kommer FRA
  nedbor: number | null; // mm neste time
  symbol: string | null; // MET-symbolkode, f.eks. «partlycloudy_day»
};

// Ett tidspunkt i varselet fra MET.
export type VaerPunkt = Vaerverdier & {
  tidspunkt: string;
};

// Det som lagres på et logginnlegg (kolonnen vaer, jsonb).
export type VaerOyeblikk = Vaerverdier & {
  hentet: string;
};

// Oppsummering av én dag i varselet.
export type Dagsvarsel = {
  dato: string; // ÅÅÅÅ-MM-DD i lokal tid
  tempMin: number;
  tempMaks: number;
  nedbor: number; // mm for dagen, så langt varselet går
  vindMaks: number; // m/s
  vindFra: number; // retningen ved sterkest vind
  symbol: string | null; // typisk vær midt på dagen
};

export type Vaerdata = {
  naa: VaerPunkt;
  timer: VaerPunkt[]; // time for time, ca. 48 timer framover
  dager: Dagsvarsel[]; // opptil 9 dager, i dag først
  hentet: number; // ms siden 1970
  utloper: number; // ms siden 1970
  fraBuffer: boolean;
};

export type Soltider = {
  soloppgang: string | null; // null ved mørketid/midnattssol
  solnedgang: string | null;
};

// Et logginnlegg slik appen bruker det (camelCase).
export type LoggInnlegg = {
  id: string;
  eierId: string;
  tittel: string;
  tidspunkt: string;
  art: string | null;
  felt: boolean;
  antall: number | null;
  notat: string | null;
  lat: number | null;
  lng: number | null;
  vaer: VaerOyeblikk | null;
  deltMedLag: boolean;
};

// Det skjemaet sender inn. id og eierId settes av databasen, og alt annet
// enn tittel er valgfritt.
export type LoggInnData = {
  tittel: string;
  tidspunkt?: string;
  art?: string | null;
  felt?: boolean;
  antall?: number | null;
  notat?: string | null;
  lat?: number | null;
  lng?: number | null;
  vaer?: VaerOyeblikk | null;
  deltMedLag?: boolean;
};

// Gyldige ikonnavn i Ionicons. Skrivefeil i et ikonnavn blir da en kompileringsfeil.
export type IkonNavn = ComponentProps<typeof Ionicons>['name'];

// --- Farevarsler fra MET ---

export type Farenivaa = 'gult' | 'oransje' | 'rodt';

export type Farevarsel = {
  id: string;
  navn: string; // f.eks. «Kuling», «Snø»
  nivaa: Farenivaa;
  omrade: string;
  alvor: string | null; // f.eks. «Utfordrende situasjon»
  beskrivelse: string | null;
  konsekvenser: string | null;
  rad: string | null; // hva du bør gjøre
  fra: string | null;
  til: string | null;
  lenke: string | null; // mer informasjon hos MET
};

export type Farevarsler = {
  varsler: Farevarsel[]; // mest alvorlige først
  hentet: number;
  fraBuffer: boolean;
};

// --- Live nedbør (MET Nowcast) ---

// ok = radar virker, midlertidig = radar er nede nå, ingen = utenfor radardekning.
export type Radardekning = 'ok' | 'midlertidig' | 'ingen';

export type Nedborpunkt = {
  tidspunkt: string;
  mmPerTime: number;
};

export type Nedborvarsel = {
  dekning: Radardekning;
  punkter: Nedborpunkt[]; // hvert 5. minutt, knapt to timer fram
  oppsummering: string; // f.eks. «Nedbør om ca. 20 min»
  maks: number; // høyeste intensitet i perioden, mm/t
  hentet: number;
  fraBuffer: boolean;
};

// --- Jaktlag ---

export type Lagrolle = 'leder' | 'medlem';

export type Profil = {
  userId: string;
  navn: string;
};

export type Jaktlag = {
  id: string;
  navn: string;
  minRolle: Lagrolle;
};

export type Lagmedlem = {
  userId: string;
  navn: string;
  rolle: Lagrolle;
  medSiden: string;
};

// En posisjon delt med laget. Tidspunktet settes av serveren.
export type DeltPosisjon = {
  userId: string;
  lat: number;
  lng: number;
  noyaktighet: number | null; // meter
  delt: string;
};
