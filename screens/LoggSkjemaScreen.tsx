import { useEffect, useState } from 'react';
import {
  View, Text, Switch, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { hentLoggInnlegg, opprettLogg, oppdaterLogg } from '../lib/logg';
import { hentMinPosisjon } from '../lib/posisjon';
import { hentVaer, lagVaerOyeblikk } from '../lib/vaer';
import { formatPosisjon } from '../lib/format';
import { feilmelding } from '../lib/feilmeldinger';
import { useJaktlag } from '../context/JaktlagContext';
import type { LoggInnlegg, Posisjon, VaerOyeblikk } from '../typer';
import type { LoggSkjermProps } from '../navigation/typer';
import VaerKort from '../components/VaerKort';
import Felt from '../components/Felt';
import Knapp from '../components/Knapp';
import FeilBoks from '../components/FeilBoks';
import Laster from '../components/Laster';
import { farger, rom, tekst, radius } from '../theme/theme';

const MAKS_TITTEL = 80;
const MAKS_ART = 50;
const MAKS_NOTAT = 1000;

type Skjemafeil = { tittel?: string; art?: string; antall?: string; notat?: string };

// DEL 2 + 5: Samme skjema brukes til å opprette (Create) og endre (Update).
// Får skjermen en id i route.params, er det redigering.
export default function LoggSkjemaScreen({ route, navigation }: LoggSkjermProps<'LoggSkjema'>) {
  const id = route.params?.id;
  const erRedigering = Boolean(id);

  const [tittel, setTittel] = useState('');
  const [art, setArt] = useState('');
  const [felt, setFelt] = useState(false);
  const [deltMedLag, setDeltMedLag] = useState(false);
  const { lag } = useJaktlag();
  const [antall, setAntall] = useState(''); // tekst i feltet, gjøres om til tall ved lagring
  const [notat, setNotat] = useState('');

  // DEL 3: valgfri posisjon (GPS) og vær (MET) på innlegget
  const [posisjon, setPosisjon] = useState<Posisjon | null>(null);
  const [vaer, setVaer] = useState<VaerOyeblikk | null>(null);
  const [henterPosisjon, setHenterPosisjon] = useState(false);
  const [henterVaer, setHenterVaer] = useState(false);
  const [tilleggsFeil, setTilleggsFeil] = useState('');

  // Ved redigering tas det opprinnelige innlegget vare på, så felt skjemaet
  // ikke viser (tidspunkt, posisjon, vær) ikke blir overskrevet med null.
  const [original, setOriginal] = useState<LoggInnlegg | null>(null);

  const [feil, setFeil] = useState<Skjemafeil>({});
  const [serverFeil, setServerFeil] = useState('');
  const [laster, setLaster] = useState(erRedigering);
  const [lagrer, setLagrer] = useState(false);

  // Fyller skjemaet med eksisterende verdier ved redigering.
  useEffect(() => {
    // Sjekker id direkte (ikke erRedigering): da vet TypeScript at id er string.
    if (!id) return;

    // id sendes inn som parameter. En funksjonsdeklarasjon løftes til toppen
    // (hoisting), så TypeScript kan ikke stole på sjekken over inne i den.
    async function hentEksisterende(innleggId: string) {
      try {
        const innlegg = await hentLoggInnlegg(innleggId);
        setOriginal(innlegg);
        setTittel(innlegg.tittel);
        setArt(innlegg.art ?? '');
        setFelt(innlegg.felt);
        setDeltMedLag(innlegg.deltMedLag);
        setAntall(innlegg.antall != null ? String(innlegg.antall) : '');
        setNotat(innlegg.notat ?? '');
        setPosisjon(
          innlegg.lat != null && innlegg.lng != null ? { lat: innlegg.lat, lng: innlegg.lng } : null
        );
        setVaer(innlegg.vaer);
      } catch (e) {
        setServerFeil(feilmelding(e));
      } finally {
        setLaster(false);
      }
    }

    hentEksisterende(id);
  }, [id]);

  // DEL 5: validering før innsending. Reglene speiler check-reglene i databasen.
  function validerSkjema() {
    const nyeFeil: Skjemafeil = {};
    const t = tittel.trim();

    if (!t) {
      nyeFeil.tittel = 'Tittel må fylles ut';
    } else if (t.length < 2) {
      nyeFeil.tittel = 'Tittelen må være minst 2 tegn';
    } else if (t.length > MAKS_TITTEL) {
      nyeFeil.tittel = `Tittelen kan være maks ${MAKS_TITTEL} tegn`;
    }

    if (art.trim().length > MAKS_ART) {
      nyeFeil.art = `Art kan være maks ${MAKS_ART} tegn`;
    }

    const a = antall.trim();
    if (a && (!/^\d+$/.test(a) || Number(a) < 1)) {
      nyeFeil.antall = 'Antall må være et helt tall større enn 0';
    }

    if (notat.length > MAKS_NOTAT) {
      nyeFeil.notat = `Notatet kan være maks ${MAKS_NOTAT} tegn`;
    }

    setFeil(nyeFeil);
    return Object.keys(nyeFeil).length === 0;
  }

  async function brukMinPosisjon() {
    setHenterPosisjon(true);
    setTilleggsFeil('');
    try {
      const pos = await hentMinPosisjon();
      setPosisjon({ lat: pos.lat, lng: pos.lng });
    } catch (e) {
      setTilleggsFeil(feilmelding(e));
    } finally {
      setHenterPosisjon(false);
    }
  }

  // Været trenger en posisjon. Er ingen valgt ennå, hentes GPS-posisjonen først.
  async function leggTilVaer() {
    setHenterVaer(true);
    setTilleggsFeil('');
    try {
      let pos = posisjon;
      if (!pos) {
        const gps = await hentMinPosisjon();
        pos = { lat: gps.lat, lng: gps.lng };
        setPosisjon(pos);
      }
      const { naa } = await hentVaer(pos.lat, pos.lng);
      setVaer(lagVaerOyeblikk(naa));
    } catch (e) {
      setTilleggsFeil(feilmelding(e));
    } finally {
      setHenterVaer(false);
    }
  }

  async function lagre() {
    if (!validerSkjema()) return;

    setLagrer(true);
    setServerFeil('');

    const innlegg = {
      ...original, // beholder tidspunkt, posisjon og vær ved redigering
      tittel: tittel.trim(),
      art: art.trim(),
      felt,
      antall: antall.trim() ? Number(antall.trim()) : null,
      notat: notat.trim(),
      lat: posisjon?.lat ?? null,
      lng: posisjon?.lng ?? null,
      vaer,
      // Uten lag kan ingenting deles. Da lagres innlegget som privat.
      deltMedLag: lag ? deltMedLag : false,
    };

    try {
      if (id) {
        await oppdaterLogg(id, innlegg);
      } else {
        await opprettLogg(innlegg);
      }
      // Lista og detaljskjermen henter på nytt når de får fokus.
      navigation.goBack();
    } catch (e) {
      setServerFeil(feilmelding(e));
      setLagrer(false);
    }
  }

  if (laster) {
    return <Laster />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.innhold} keyboardShouldPersistTaps="handled">
        <Felt
          etikett="Tittel"
          value={tittel}
          onChangeText={setTittel}
          feil={feil.tittel}
          placeholder="F.eks. Morgenpost ved Storhaugen"
          maxLength={MAKS_TITTEL}
        />

        <Felt
          etikett="Art (valgfritt)"
          value={art}
          onChangeText={setArt}
          feil={feil.art}
          placeholder="Elg, rådyr, rype …"
        />

        <View style={styles.bryterRad}>
          <View style={styles.bryterTekst}>
            <Text style={styles.bryterTittel}>Felt vilt</Text>
            <Text style={styles.bryterHjelp}>Slå på hvis du felte noe</Text>
          </View>
          <Switch
            value={felt}
            onValueChange={setFelt}
            trackColor={{ true: farger.aksent, false: farger.linje }}
          />
        </View>

        <Felt
          etikett="Antall (valgfritt)"
          value={antall}
          onChangeText={setAntall}
          feil={feil.antall}
          placeholder="1"
          keyboardType="number-pad"
        />

        <Felt
          etikett="Notat (valgfritt)"
          value={notat}
          onChangeText={setNotat}
          feil={feil.notat}
          placeholder="Vær, vind, observasjoner …"
          multiline
        />
        <Text style={styles.teller}>
          {notat.length}/{MAKS_NOTAT}
        </Text>

        <Text style={styles.seksjonEtikett}>Posisjon og vær (valgfritt)</Text>

        {posisjon ? (
          <View style={styles.valgtRad}>
            <Text style={styles.valgtTekst}>{formatPosisjon(posisjon.lat, posisjon.lng)}</Text>
            <Pressable onPress={() => setPosisjon(null)} hitSlop={rom.s}>
              <Text style={styles.fjern}>Fjern</Text>
            </Pressable>
          </View>
        ) : (
          <Knapp
            tittel="Bruk min posisjon"
            variant="omriss"
            onPress={brukMinPosisjon}
            laster={henterPosisjon}
            style={styles.tilleggKnapp}
          />
        )}

        {vaer ? (
          <View>
            <VaerKort vaer={vaer} style={styles.vaerKort} />
            <Pressable onPress={() => setVaer(null)} hitSlop={rom.s} style={styles.fjernVaer}>
              <Text style={styles.fjern}>Fjern været</Text>
            </Pressable>
          </View>
        ) : (
          <Knapp
            tittel="Legg til været nå"
            variant="omriss"
            onPress={leggTilVaer}
            laster={henterVaer}
            style={styles.tilleggKnapp}
          />
        )}

        <FeilBoks melding={tilleggsFeil} style={styles.serverFeil} />

        {/* Vises bare for den som er med i et lag. Standard er privat. */}
        {lag ? (
          <View style={styles.bryterRad}>
            <View style={styles.bryterTekst}>
              <Text style={styles.bryterTittel}>Del med laget</Text>
              <Text style={styles.bryterHjelp}>
                {deltMedLag
                  ? `Alle i «${lag.navn}» kan lese innlegget. Bare du kan endre det.`
                  : 'Innlegget er privat. Bare du ser det.'}
              </Text>
            </View>
            <Switch
              value={deltMedLag}
              onValueChange={setDeltMedLag}
              trackColor={{ true: farger.aksent, false: farger.linje }}
            />
          </View>
        ) : null}

        <FeilBoks melding={serverFeil} style={styles.serverFeil} />

        <Knapp
          tittel={erRedigering ? 'Lagre endringer' : 'Lagre innlegg'}
          onPress={lagre}
          laster={lagrer}
          style={styles.knapp}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farger.bakgrunn,
  },
  innhold: {
    padding: rom.m,
    paddingBottom: rom.xl,
  },
  bryterRad: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rom.m,
    padding: rom.m,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.s,
  },
  bryterTekst: {
    flex: 1,
  },
  bryterTittel: {
    ...tekst.brodtekst,
    color: farger.tekst,
    fontWeight: '600',
  },
  bryterHjelp: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginTop: rom.xs / 2,
  },
  teller: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    textAlign: 'right',
    marginTop: rom.xs,
  },
  seksjonEtikett: {
    ...tekst.etikett,
    color: farger.tekstSvak,
    marginTop: rom.l,
  },
  tilleggKnapp: {
    marginTop: rom.s,
  },
  valgtRad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: rom.s,
    padding: rom.m,
    backgroundColor: farger.aksentSvak,
    borderRadius: radius.s,
  },
  valgtTekst: {
    ...tekst.brodtekst,
    color: farger.aksent,
    fontWeight: '600',
  },
  fjern: {
    ...tekst.smatekst,
    color: farger.varsel,
    fontWeight: '600',
  },
  vaerKort: {
    marginTop: rom.s,
  },
  fjernVaer: {
    alignSelf: 'flex-end',
    marginTop: rom.xs,
  },
  serverFeil: {
    marginTop: rom.m,
  },
  knapp: {
    marginTop: rom.l,
  },
});
