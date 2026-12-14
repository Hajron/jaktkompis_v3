# Jaktkompis

Jaktlogg for jegere, med vær og topografisk kart.

Jaktkompis lar deg føre en privat jaktlogg: hva du så eller felte, hvor og når.
Hvert innlegg kan få posisjon fra GPS og et øyeblikksbilde av været fra MET Norway.
Værskjermen viser vind, temperatur og soltider der du står, og kartet viser
innleggene dine på Kartverkets topografiske kart.

Mappeeksamen (arbeidskrav 3) i React Native, Gokstad Akademiet, høst 2026.

Appen er skrevet i **TypeScript**. Den ble utviklet i JavaScript gjennom arbeidskrav 1 og 2
og konvertert til TypeScript før levering. JavaScript-versjonen ligger i repoet `jaktkompis`.

---

## Kom i gang

### Dette trenger du

- **Node.js** 20 eller nyere (utviklet med v22) og npm
- **Expo Go** på telefonen (App Store / Google Play), versjon for Expo SDK 57
- Telefon og datamaskin på samme nettverk

### Installer og start

```bash
npm install
cp .env.example .env      # fyll inn verdiene, se under
npx expo start
```

Skann QR-koden med kameraet (iPhone) eller i Expo Go (Android).

Sjekk typene uten å starte appen:

```bash
npx tsc --noEmit
```

Endrer du `.env` etter at Metro har startet, må den startes på nytt med
`npx expo start --clear`. Miljøvariablene leses bare ved oppstart.

### Miljøvariabler (`.env`)

| Variabel | Verdi |
| :--- | :--- |
| `EXPO_PUBLIC_SUPABASE_URL` | Se «Verdier for sensor» |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Se «Verdier for sensor» |
| `EXPO_PUBLIC_MET_URL` | `https://api.met.no/weatherapi` |
| `EXPO_PUBLIC_MET_USER_AGENT` | `jaktkompis/1.0` + e-postadresse (MET krever kontaktinfo) |
| `EXPO_PUBLIC_KART_URL` | `https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png` |

MET og Kartverket krever ingen API-nøkkel.

### Verdier for sensor

```
EXPO_PUBLIC_SUPABASE_URL=FYLLES INN I INNLEVERINGEN
EXPO_PUBLIC_SUPABASE_ANON_KEY=FYLLES INN I INNLEVERINGEN
EXPO_PUBLIC_MET_URL=https://api.met.no/weatherapi
EXPO_PUBLIC_MET_USER_AGENT=jaktkompis/1.0 ronny.harjo@gokstadakademiet.no
EXPO_PUBLIC_KART_URL=https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png
```

Anon-nøkkelen er laget for å ligge i en app og er ikke hemmelig. Tilgangen styres
av Row Level Security i databasen. `service_role`-nøkkelen brukes ikke i appen.

### Testbruker

| E-post | Passord |
| :--- | :--- |
| FYLLES INN | FYLLES INN |

Testbrukeren har noen logginnlegg med og uten posisjon og vær. Du kan også
registrere en ny bruker i appen. E-postbekreftelse er slått av, så du kommer rett inn.

---

## Funksjoner

| Fane | Innhold |
| :--- | :--- |
| **Kart** | Kartverkets topografiske kart, egen posisjon og logginnlegg med posisjon. Trykk på en nål for å åpne innlegget |
| **Logg** | Opprett, vis, rediger og slett innlegg. Tittel er påkrevd. Art, felt vilt, antall, notat, posisjon og vær er valgfritt |
| **Vær** | Vær nå, vind med retningspil, soloppgang/solnedgang og de neste timene der du står |
| **Profil** | E-post, oppsummering av loggen og utlogging |

Alle skjermer som henter data viser lasteindikator, feilmelding med «Prøv igjen»
og egen visning når det ikke finnes data.

---

## Teknologi

| Del | Valg |
| :--- | :--- |
| Rammeverk | React Native 0.86 med Expo SDK 57 (TypeScript, `strict`) |
| Navigasjon | React Navigation 7: bunnmeny (tabs) med stack i Logg-fanen |
| Tilstand | `useState`, og Context (`AuthContext`) for innloggingen |
| Backend | Supabase: autentisering (e-post/passord) og Postgres med Row Level Security |
| Eksternt API | MET Norway: Locationforecast 2.0 og Sunrise 3.0 |
| Kart | `react-native-maps` med topografiske fliser fra Kartverket |
| Posisjon | `expo-location` (bare når appen er i bruk) |

---

## Database

SQL-filene ligger i `supabase/` og kjøres i Supabase → SQL Editor:

| Fil | Innhold |
| :--- | :--- |
| `01_logg.sql` | Tabellen `logg`, Row Level Security og fire regler (lese, opprette, endre, slette egne innlegg) |
| `02_fjern_medlemmer.sql` | Fjerner tabellen fra arbeidskrav 2 |

Hver rad i `logg` er knyttet til en bruker (`user_id` → `auth.users`).
RLS sørger for at en bruker bare kan se og endre sine egne innlegg.

---

## Mappestruktur

```
App.js                 AuthProvider og valg mellom innlogging og appen
context/               AuthContext (økt, signOut) og TeamContext (profil, lag, medlemmer)
navigation/            Bunnmeny, stack og typene for skjermparametere
screens/               Én fil per skjerm
components/            Gjenbrukbare komponenter (TextField, Button, ErrorBox, WeatherCard …)
lib/                   All kontakt med Supabase, MET og GPS, pluss formatering
types/                 Datamodellene (LogEntry, WeatherPoint …) og miljøvariablene
theme/                 Farger, avstander og typografi
supabase/              SQL for databasen
```

---

## Datakilder og lisenser

- Værdata fra [MET Norway](https://api.met.no/), lisens CC BY 4.0
- Kart fra [Kartverket](https://www.kartverket.no/), lisens CC BY 4.0

---

## Kjente begrensninger

- Posisjon hentes bare når appen er åpen (bakgrunnsposisjon krever egen build, ikke Expo Go).
- Ingen støtte uten nett: kart, vær og logg krever dekning.
- Supabase-prosjektet er på gratisplanen og settes på pause etter en uke uten aktivitet.
  Får appen ikke kontakt med databasen, kan prosjektet startes igjen fra Supabase-dashbordet.

## Feilsøking

| Problem | Løsning |
| :--- | :--- |
| Tom logg uten feilmelding | Du er logget inn som en annen bruker – RLS viser bare egne innlegg |
| «Får ikke kontakt med serveren» | Sjekk nett. Sjekk om Supabase-prosjektet er satt på pause |
| Ingen vær / «Værtjenesten er ikke satt opp» | `EXPO_PUBLIC_MET_*` mangler i `.env`. Start med `npx expo start --clear` |
| «Appen har ikke tilgang til posisjonen din» | Innstillinger → Expo Go → Sted → «Ved bruk av appen» |
