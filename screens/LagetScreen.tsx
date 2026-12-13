import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Alert, Share, RefreshControl, Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/JaktlagContext';
import { hentInvitasjonskode, nyInvitasjonskode } from '../lib/jaktlag';
import { feilmelding } from '../lib/feilmeldinger';
import { formatDato } from '../lib/format';
import Felt from '../components/Felt';
import Knapp from '../components/Knapp';
import FeilBoks from '../components/FeilBoks';
import Laster from '../components/Laster';
import SamtykkeBoks from '../components/SamtykkeBoks';
import { farger, rom, tekst, radius } from '../theme/theme';

const KODE_LENGDE = 6;

// Jaktlaget i tre trinn: 1) navn, 2) opprett eller bli med (med samtykke),
// 3) laget med medlemmer, invitasjonskode for lederen og «Forlat laget».
export default function LagetScreen() {
  const insets = useSafeAreaInsets();
  const { profil, lag, laster, feil, lastPaNytt } = useJaktlag();
  const [oppdaterer, setOppdaterer] = useState(false);

  // Henter på nytt når fanen åpnes, så nye medlemmer vises.
  useFocusEffect(
    useCallback(() => {
      lastPaNytt();
    }, [lastPaNytt])
  );

  async function dragForAOppdatere() {
    setOppdaterer(true);
    await lastPaNytt();
    setOppdaterer(false);
  }

  if (laster) {
    return <Laster />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.innhold, { paddingTop: insets.top + rom.l }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={oppdaterer} onRefresh={dragForAOppdatere} tintColor={farger.aksent} />
      }
    >
      <Text style={styles.tittel}>{lag ? lag.navn : 'Jaktlag'}</Text>
      <Text style={styles.undertittel}>
        {lag ? (lag.minRolle === 'leder' ? 'Du er leder' : 'Du er medlem') : 'Del innlegg med jaktkameratene'}
      </Text>

      <FeilBoks melding={feil} onProvIgjen={lastPaNytt} style={styles.seksjon} />

      {!feil && !profil ? <NavnSkjema /> : null}
      {!feil && profil && !lag ? <VelgLag /> : null}
      {!feil && profil && lag ? <LagVisning /> : null}
    </ScrollView>
  );
}

// Trinn 1: navnet som vises for de andre i laget.
function NavnSkjema() {
  const { profil, lagreNavn } = useJaktlag();
  const [navn, setNavn] = useState(profil?.navn ?? '');
  const [feil, setFeil] = useState('');
  const [lagrer, setLagrer] = useState(false);

  async function lagre() {
    const renset = navn.trim();
    if (renset.length < 2 || renset.length > 50) {
      setFeil('Navnet må være mellom 2 og 50 tegn.');
      return;
    }
    setFeil('');
    setLagrer(true);
    try {
      await lagreNavn(renset);
    } catch (e) {
      setFeil(feilmelding(e));
    } finally {
      setLagrer(false);
    }
  }

  return (
    <View style={styles.seksjon}>
      <Text style={styles.forklaring}>
        Først trenger vi navnet ditt. Det er det de andre i laget ser.
      </Text>
      <Felt
        etikett="Ditt navn"
        value={navn}
        onChangeText={(t) => {
          setNavn(t);
          setFeil('');
        }}
        placeholder="F.eks. Kari Nordmann"
        autoCapitalize="words"
        maxLength={50}
        feil={feil}
        style={styles.felt}
      />
      <Knapp tittel="Lagre navn" onPress={lagre} laster={lagrer} style={styles.knapp} />
    </View>
  );
}

// Trinn 2: opprett et nytt lag eller bli med i et med kode. Samtykke kreves for begge.
function VelgLag() {
  const { opprett, bliMed } = useJaktlag();
  const [lagnavn, setLagnavn] = useState('');
  const [kode, setKode] = useState('');
  const [samtykke, setSamtykke] = useState(false);
  const [feil, setFeil] = useState<{ lagnavn?: string; kode?: string; samtykke?: string; server?: string }>({});
  const [sender, setSender] = useState<'opprett' | 'bliMed' | null>(null);

  function endreSamtykke(verdi: boolean) {
    setSamtykke(verdi);
    setFeil((f) => ({ ...f, samtykke: undefined }));
  }

  async function opprettLag() {
    const nyeFeil: typeof feil = {};
    if (lagnavn.trim().length < 2 || lagnavn.trim().length > 50) {
      nyeFeil.lagnavn = 'Navnet på laget må være mellom 2 og 50 tegn.';
    }
    if (!samtykke) nyeFeil.samtykke = 'Du må godta dette for å opprette et lag.';
    setFeil(nyeFeil);
    if (Object.keys(nyeFeil).length > 0) return;

    setSender('opprett');
    try {
      await opprett(lagnavn.trim(), samtykke);
    } catch (e) {
      setFeil({ server: feilmelding(e) });
      setSender(null);
    }
  }

  async function bliMedILag() {
    const nyeFeil: typeof feil = {};
    if (kode.trim().length !== KODE_LENGDE) {
      nyeFeil.kode = `Koden har ${KODE_LENGDE} tegn.`;
    }
    if (!samtykke) nyeFeil.samtykke = 'Du må godta dette for å bli med i et lag.';
    setFeil(nyeFeil);
    if (Object.keys(nyeFeil).length > 0) return;

    setSender('bliMed');
    try {
      await bliMed(kode.trim().toUpperCase(), samtykke);
    } catch (e) {
      setFeil({ server: feilmelding(e) });
      setSender(null);
    }
  }

  return (
    <View>
      <SamtykkeBoks
        godtatt={samtykke}
        onEndre={endreSamtykke}
        feil={feil.samtykke}
        style={styles.seksjon}
      />

      <FeilBoks melding={feil.server ?? ''} style={styles.seksjon} />

      <Text style={[styles.etikett, styles.seksjon]}>Bli med i et lag</Text>
      <Felt
        etikett="Invitasjonskode fra lederen"
        value={kode}
        onChangeText={(t) => {
          setKode(t.toUpperCase());
          setFeil((f) => ({ ...f, kode: undefined, server: undefined }));
        }}
        placeholder="F.eks. K7M2QX"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={KODE_LENGDE}
        feil={feil.kode}
        style={styles.felt}
      />
      <Knapp
        tittel="Bli med"
        onPress={bliMedILag}
        laster={sender === 'bliMed'}
        disabled={sender !== null}
        style={styles.knapp}
      />

      <Text style={[styles.etikett, styles.seksjonStor]}>Eller opprett et nytt lag</Text>
      <Felt
        etikett="Navn på laget"
        value={lagnavn}
        onChangeText={(t) => {
          setLagnavn(t);
          setFeil((f) => ({ ...f, lagnavn: undefined, server: undefined }));
        }}
        placeholder="F.eks. Elgjakta Nordmarka"
        maxLength={50}
        feil={feil.lagnavn}
        style={styles.felt}
      />
      <Knapp
        tittel="Opprett lag"
        variant="omriss"
        onPress={opprettLag}
        laster={sender === 'opprett'}
        disabled={sender !== null}
        style={styles.knapp}
      />
    </View>
  );
}

// Trinn 3: laget.
function LagVisning() {
  const { bruker } = useAuth();
  const { lag, medlemmer, forlat } = useJaktlag();
  const erLeder = lag?.minRolle === 'leder';
  const [kode, setKode] = useState<string | null>(null);
  const [kodeFeil, setKodeFeil] = useState('');
  const [lagerKode, setLagerKode] = useState(false);

  // Bare lederen henter koden. RLS ville uansett gitt null til andre.
  useEffect(() => {
    if (!lag || !erLeder) return;
    hentInvitasjonskode(lag.id)
      .then(setKode)
      .catch((e) => setKodeFeil(feilmelding(e)));
  }, [lag, erLeder]);

  async function delKode() {
    if (!kode || !lag) return;
    await Share.share({
      message: `Bli med i jaktlaget «${lag.navn}» i Jaktkompis. Invitasjonskode: ${kode}`,
    });
  }

  async function lagNyKode() {
    setLagerKode(true);
    setKodeFeil('');
    try {
      setKode(await nyInvitasjonskode());
    } catch (e) {
      setKodeFeil(feilmelding(e));
    } finally {
      setLagerKode(false);
    }
  }

  function bekreftForlat() {
    Alert.alert(
      'Forlate laget?',
      erLeder && medlemmer.length > 1
        ? 'Den som har vært lengst med, blir ny leder. Innleggene du har delt, blir private igjen.'
        : 'Innleggene du har delt, blir private igjen. Er du den siste i laget, slettes det.',
      [
        { text: 'Avbryt', style: 'cancel' },
        {
          text: 'Forlat',
          style: 'destructive',
          onPress: async () => {
            try {
              await forlat();
            } catch (e) {
              Alert.alert('Noe gikk galt', feilmelding(e));
            }
          },
        },
      ]
    );
  }

  return (
    <View>
      <Text style={[styles.etikett, styles.seksjon]}>
        Medlemmer ({medlemmer.length})
      </Text>
      <View style={styles.kort}>
        {medlemmer.map((m, i) => (
          <View key={m.userId} style={[styles.medlem, i > 0 && styles.medlemSkille]}>
            <Ionicons
              name={m.rolle === 'leder' ? 'star' : 'person-outline'}
              size={rom.m + rom.xs}
              color={farger.aksent}
            />
            <View style={styles.medlemTekst}>
              <Text style={styles.medlemNavn}>
                {m.navn}
                {m.userId === bruker?.id ? ' (deg)' : ''}
              </Text>
              <Text style={styles.svak}>
                {m.rolle === 'leder' ? 'Leder' : 'Medlem'} · med siden {formatDato(m.medSiden)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {erLeder ? (
        <>
          <Text style={[styles.etikett, styles.seksjonStor]}>Inviter jaktkamerater</Text>
          <View style={[styles.kort, styles.kodeKort]}>
            <Text style={styles.svak}>Invitasjonskode</Text>
            <Text style={styles.kode} selectable>{kode ?? '······'}</Text>
            <Text style={styles.svak}>Bare du som leder ser koden.</Text>
          </View>
          <FeilBoks melding={kodeFeil} style={styles.seksjon} />
          <Knapp tittel="Del koden" onPress={delKode} disabled={!kode} style={styles.knapp} />
          <Pressable onPress={lagNyKode} disabled={lagerKode} hitSlop={rom.s} style={styles.lenkeBoks}>
            <Text style={styles.lenke}>{lagerKode ? 'Lager ny kode …' : 'Lag ny kode (den gamle slutter å virke)'}</Text>
          </Pressable>
        </>
      ) : null}

      <Text style={[styles.forklaring, styles.seksjonStor]}>
        Del et logginnlegg med laget ved å slå på «Del med laget» i skjemaet.
      </Text>

      <Knapp tittel="Forlat laget" variant="fare" onPress={bekreftForlat} style={styles.forlat} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: farger.bakgrunn,
  },
  innhold: {
    paddingHorizontal: rom.m,
    paddingBottom: rom.xl,
  },
  tittel: {
    ...tekst.tittel,
    color: farger.tekst,
  },
  undertittel: {
    ...tekst.brodtekst,
    color: farger.tekstSvak,
    marginTop: rom.xs,
  },
  etikett: {
    ...tekst.etikett,
    color: farger.tekstSvak,
  },
  seksjon: {
    marginTop: rom.m,
  },
  seksjonStor: {
    marginTop: rom.xl,
  },
  forklaring: {
    ...tekst.brodtekst,
    color: farger.tekstSvak,
  },
  felt: {
    marginTop: rom.s,
  },
  knapp: {
    marginTop: rom.s,
  },
  kort: {
    marginTop: rom.s,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
    paddingHorizontal: rom.m,
  },
  medlem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rom.m,
  },
  medlemSkille: {
    borderTopWidth: 1,
    borderTopColor: farger.linje,
  },
  medlemTekst: {
    marginLeft: rom.m,
    flex: 1,
  },
  medlemNavn: {
    ...tekst.brodtekst,
    color: farger.tekst,
    fontWeight: '600',
  },
  svak: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
  },
  kodeKort: {
    alignItems: 'center',
    paddingVertical: rom.m,
  },
  kode: {
    ...tekst.tittel,
    color: farger.tekst,
    letterSpacing: rom.xs,
    marginVertical: rom.s,
  },
  lenkeBoks: {
    marginTop: rom.m,
    alignItems: 'center',
  },
  lenke: {
    ...tekst.smatekst,
    color: farger.aksent,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  forlat: {
    marginTop: rom.l,
  },
});
