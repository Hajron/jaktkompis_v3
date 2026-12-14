# Jaktkompis

Jaktlogg, vær og kart for jegere, med jaktlag som kan dele innlegg og posisjon.

Jaktkompis lar deg føre en privat jaktlogg: hva du så eller felte, hvor og når.
Hvert innlegg kan få posisjon fra GPS og et øyeblikksbilde av været fra MET Norway.
Værskjermen viser været nå, time for time og ni dager fram, live nedbør fra radar og
farevarsler. Kartet viser Kartverkets topografiske kart, innleggene dine og været for
et punkt du velger. I et jaktlag kan du dele innlegg og posisjonen din med de andre.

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
| `EXPO_PUBLIC_FAREVARSEL_DEMO` | `0`. Med `1` vises aktive farevarsler fra hele Norge, for å teste visningen |

MET og Kartverket krever ingen API-nøkkel.

### Verdier for sensor

```
EXPO_PUBLIC_SUPABASE_URL=FYLLES INN I INNLEVERINGEN
EXPO_PUBLIC_SUPABASE_ANON_KEY=FYLLES INN I INNLEVERINGEN
EXPO_PUBLIC_MET_URL=https://api.met.no/weatherapi
EXPO_PUBLIC_MET_USER_AGENT=jaktkompis/1.0 ronny.harjo@gokstadakademiet.no
EXPO_PUBLIC_KART_URL=https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png
EXPO_PUBLIC_FAREVARSEL_DEMO=0
```

Anon-nøkkelen er laget for å ligge i en app og er ikke hemmelig. Tilgangen styres
av Row Level Security i databasen. `service_role`-nøkkelen brukes ikke i appen.

### Testbrukere

| E-post | Passord | Rolle |
| :--- | :--- | :--- |
| FYLLES INN | FYLLES INN | Leder i et jaktlag, har private og delte innlegg |
| FYLLES INN | FYLLES INN | Medlem i samme lag |

Du kan også registrere en ny bruker i appen. E-postbekreftelse er slått av, så du
kommer rett inn. En ny bruker kan bli med i laget med invitasjonskoden, som lederen
ser i fanen Laget.

---

## Funksjoner

| Fane | Innhold |
| :--- | :--- |
| **Kart** | Topografisk kart, egen posisjon og logginnlegg med posisjon. Hold fingeren på kartet for å se været der. I et lag: del posisjonen din og se lagets delte posisjoner med tidspunkt |
| **Logg** | Opprett, vis, rediger og slett innlegg. Tittel er påkrevd. Art, felt vilt, antall, notat, posisjon og vær er valgfritt. Innlegg kan deles med laget (bare lesing) |
| **Vær** | Været nå, time for time (48 timer) og per dag (9 dager), live nedbør de neste to timene, soltider og farevarsler. Kan også vise været for et punkt valgt på kartet |
| **Laget** | Opprett et jaktlag eller bli med med invitasjonskode, etter samtykke. Medlemsliste, deling av koden (leder) og «Forlat laget» |
| **Profil** | E-post, oppsummering av loggen og utlogging |

Alle skjermer som henter data viser lasteindikator, feilmelding med «Prøv igjen»
og egen visning når det ikke finnes data. Uten nett vises siste lagrede vær og logg,
med tidspunkt og et banner.

**Om delte posisjoner:** En posisjon deles bare når brukeren trykker «Del posisjon», og
tidspunktet settes av serveren. Den følger ikke med når brukeren flytter seg, og GPS kan
bomme. Appen advarer derfor om at delte posisjoner aldri må brukes til å avgjøre
skuddretning eller om det er trygt å skyte.

---

## Teknologi

| Del | Valg |
| :--- | :--- |
| Rammeverk | React Native 0.86 med Expo SDK 57 (TypeScript, `strict`) |
| Navigasjon | React Navigation 7: bunnmeny (tabs) med stack i Logg- og Vær-fanen |
| Tilstand | `useState`, og Context for innlogging (`AuthContext`) og jaktlag (`TeamContext`) |
| Backend | Supabase: autentisering (e-post/passord) og Postgres med Row Level Security og databasefunksjoner |
| Eksternt API | MET Norway: Locationforecast 2.0, Nowcast 2.0, MetAlerts 2.0 og Sunrise 3.0 |
| Kart | `react-native-maps` med topografiske fliser fra Kartverket |
| Posisjon | `expo-location` (bare når appen er i bruk) |
| Uten nett | `@react-native-async-storage/async-storage` og `@react-native-community/netinfo` |

---

## Database

SQL-filene ligger i `supabase/`. Databasen sensor kobler til er allerede satt opp.
For et nytt Supabase-prosjekt kjøres filene i denne rekkefølgen i SQL Editor:

| Fil | Innhold |
| :--- | :--- |
| `01_logg.sql` | Tabellen `logg` med RLS: hver bruker leser, oppretter, endrer og sletter bare egne innlegg |
| `02_fjern_medlemmer.sql` | Fjerner tabellen fra arbeidskrav 2 (trengs ikke i et nytt prosjekt) |
| `03_jaktlag.sql` | `profiler`, `jaktlag`, `lagmedlemmer`, `invitasjoner` og `logg.delt_med_lag`, med RLS, hjelpefunksjoner og funksjonene `opprett_lag`, `bli_med_i_lag`, `ny_invitasjonskode` og `forlat_lag` |
| `04_posisjoner.sql` | `posisjoner` med RLS. Tidspunktet settes av en trigger på serveren |

Hovedreglene:

- **Logg:** eieren ser, endrer og sletter sine egne innlegg. Lagkamerater kan bare *lese*
  innlegg eieren har delt, og bare så lenge eieren er med i laget.
- **Jaktlag:** bare medlemmer ser laget og hverandres navn. Bare lederen ser invitasjonskoden.
  Opprette, bli med og forlate skjer gjennom databasefunksjoner som krever samtykke.
- **Posisjoner:** bare egen posisjon kan skrives og slettes. Lagkamerater kan lese den.

Kolonnenavnene i databasen er norske. Datalaget i `lib/` oversetter til appens engelske navn.

---

## Mappestruktur

```
App.tsx                AuthProvider og valg mellom innlogging og appen
context/               AuthContext (økt, signOut) og TeamContext (profil, lag, medlemmer)
navigation/            Bunnmeny, stacker og typene for skjermparametere
screens/               Én fil per skjerm
components/            Gjenbrukbare komponenter (TextField, Button, ErrorBox, WeatherCard …)
lib/                   All kontakt med Supabase, MET, GPS og lagring, pluss formatering
types/                 Datamodellene (LogEntry, WeatherPoint …) og miljøvariablene
theme/                 Farger, avstander og typografi
supabase/              SQL for databasen
```

Koden bruker engelske navn og korte norske kommentarer. Tekst brukeren ser er på norsk.

---

## Datakilder og lisenser

- Værdata fra [MET Norway](https://api.met.no/), lisens CC BY 4.0
- Kart fra [Kartverket](https://www.kartverket.no/), lisens CC BY 4.0

---

## Kjente begrensninger

- Posisjon hentes bare når appen er åpen. Bakgrunnsposisjon krever en egen build og fungerer
  ikke i Expo Go. Derfor deles posisjonen ved trykk, ikke fortløpende.
- Uten nett vises siste lagrede vær og logg, men kartbildene og endringer i loggen krever dekning.
- Live nedbør (radar) finnes bare i Norden.
- Supabase-prosjektet er på gratisplanen og settes på pause etter en uke uten aktivitet.
  Får appen ikke kontakt med databasen, kan prosjektet startes igjen fra Supabase-dashbordet.

## Feilsøking

| Problem | Løsning |
| :--- | :--- |
| Tom logg uten feilmelding | Du er logget inn som en annen bruker. RLS viser bare egne og delte innlegg |
| «Får ikke kontakt med serveren» | Sjekk nett. Sjekk om Supabase-prosjektet er satt på pause |
| «MET er ikke satt opp» | `EXPO_PUBLIC_MET_*` mangler i `.env`. Start med `npx expo start --clear` |
| «Appen har ikke tilgang til posisjonen din» | Innstillinger → Expo Go → Sted → «Ved bruk av appen» |
| Ingen farevarsler | Det finnes ofte ingen der du er. Sett `EXPO_PUBLIC_FAREVARSEL_DEMO=1` for å teste |
