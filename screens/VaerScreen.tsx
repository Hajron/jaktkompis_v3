import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, Pressable, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetInfo } from '@react-native-community/netinfo';
import { hentVaer, hentSol } from '../lib/vaer';
import { hentFarevarsler } from '../lib/farevarsler';
import { hentNedbor } from '../lib/nowcast';
import { hente, lagre, type Lagret } from '../lib/lager';
import { hentMinPosisjon } from '../lib/posisjon';
import { feilmelding } from '../lib/feilmeldinger';
import type { Farevarsel, Nedborvarsel, Posisjon, Soltider, Vaerdata } from '../typer';
import type { VaerSkjermProps } from '../navigation/typer';
import { formatDagNavn, formatDatoTid, formatKlokkeslett, formatPosisjon, lokalDato } from '../lib/format';
import VaerKort from '../components/VaerKort';
import Segmentvelger from '../components/Segmentvelger';
import TimeRad from '../components/TimeRad';
import DagRad from '../components/DagRad';
import VaerIkon from '../components/VaerIkon';
import InfoRad from '../components/InfoRad';
import Laster from '../components/Laster';
import FeilBoks from '../components/FeilBoks';
import FarevarselBanner from '../components/FarevarselBanner';
import NedborKort from '../components/NedborKort';
import NettBanner from '../components/NettBanner';
import { farger, rom, tekst, radius } from '../theme/theme';

type Visning = 'naa' | 'timer' | 'dager';

// Det som lagres på telefonen etter hver vellykkede henting. Live nedbør
// lagres ikke – den er utdatert etter noen minutter.
type LagretVaer = {
  posisjon: Posisjon;
  vaer: Vaerdata;
  sol: Soltider | null;
  farevarsler: Farevarsel[] | null;
};

const VAER_NOKKEL = 'vaer';

// Lagrede data kan være flere timer gamle. Timer og dager som er passert,
// og farevarsler som er utløpt, tas bort før de vises.
function fjernPasserte(lagret: LagretVaer): LagretVaer {
  const enTimeSiden = Date.now() - 60 * 60 * 1000;
  const iDag = lokalDato(new Date().toISOString());
  return {
    ...lagret,
    vaer: {
      ...lagret.vaer,
      timer: lagret.vaer.timer.filter((t) => Date.parse(t.tidspunkt) >= enTimeSiden),
      dager: lagret.vaer.dager.filter((d) => d.dato >= iDag),
    },
    farevarsler:
      lagret.farevarsler?.filter((v) => !v.til || Date.parse(v.til) > Date.now()) ?? null,
  };
}

const visninger: { verdi: Visning; tekst: string }[] = [
  { verdi: 'naa', tekst: 'Nå' },
  { verdi: 'timer', tekst: 'Timer' },
  { verdi: 'dager', tekst: 'Dager' },
];

// DEL 3: Været der du står, eller for et punkt valgt på kartet, hentet fra MET Norway.
// DEL 6: lasting, feil med «Prøv igjen» og avslått posisjonstillatelse håndteres.
export default function VaerScreen({ navigation, route }: VaerSkjermProps<'VaerHoved'>) {
  const insets = useSafeAreaInsets();
  // Punktet kommer fra kartet. Tallene brukes som avhengigheter, ikke objektet,
  // så været hentes på nytt bare når punktet faktisk endres.
  const punktLat = route.params?.punkt?.lat;
  const punktLng = route.params?.punkt?.lng;
  const erValgtPunkt = punktLat != null && punktLng != null;
  const [posisjon, setPosisjon] = useState<Posisjon | null>(null);
  const [vaer, setVaer] = useState<Vaerdata | null>(null);
  const [sol, setSol] = useState<Soltider | null>(null);
  // null = kunne ikke hentes, tom liste = ingen varsler.
  const [farevarsler, setFarevarsler] = useState<Farevarsel[] | null>(null);
  const [nedbor, setNedbor] = useState<Nedborvarsel | null>(null);
  // Når dataene kommer fra lagringen på telefonen: tidspunktet de ble lagret.
  const [fraLager, setFraLager] = useState<number | null>(null);
  const nett = useNetInfo();
  const [laster, setLaster] = useState(true);
  const [oppdaterer, setOppdaterer] = useState(false);
  const [feil, setFeil] = useState('');
  const [visning, setVisning] = useState<Visning>('naa');

  const hentVaerdata = useCallback(async () => {
    setFeil('');
    const valgt: Posisjon | null =
      punktLat != null && punktLng != null ? { lat: punktLat, lng: punktLng } : null;
    try {
      const pos: Posisjon = valgt ?? (await hentMinPosisjon());
      // Alt hentes samtidig. Feiler soltider, farevarsler eller live nedbør,
      // vises været likevel.
      const [nyttVaer, nySol, nyeVarsler, nyNedbor] = await Promise.all([
        hentVaer(pos.lat, pos.lng),
        hentSol(pos.lat, pos.lng).catch(() => null),
        hentFarevarsler(pos)
          .then((svar) => svar.varsler)
          .catch(() => null),
        hentNedbor(pos).catch(() => null),
      ]);
      setPosisjon(pos);
      setVaer(nyttVaer);
      setSol(nySol);
      setFarevarsler(nyeVarsler);
      setNedbor(nyNedbor);
      setFraLager(null);
      // Bare været der du står lagres til bruk uten dekning.
      if (!valgt) {
        lagre<LagretVaer>(VAER_NOKKEL, {
          posisjon: pos,
          vaer: nyttVaer,
          sol: nySol,
          farevarsler: nyeVarsler,
        });
      }
    } catch (e) {
      // Uten dekning: vis siste lagrede vær der du står i stedet for bare en feilmelding.
      const lagret = valgt ? null : await hente<LagretVaer>(VAER_NOKKEL);
      if (lagret) {
        visLagret(lagret);
      } else {
        setFeil(feilmelding(e));
      }
    } finally {
      setLaster(false);
    }
  }, [punktLat, punktLng]);

  function visLagret({ data, lagret }: Lagret<LagretVaer>) {
    const rensket = fjernPasserte(data);
    setPosisjon(rensket.posisjon);
    setVaer(rensket.vaer);
    setSol(rensket.sol);
    setFarevarsler(rensket.farevarsler);
    setNedbor(null);
    setFraLager(lagret);
  }

  // Når nettet kommer tilbake og skjermen viser lagrede data, hentes nye.
  useEffect(() => {
    if (nett.isConnected && fraLager !== null) {
      hentVaerdata();
    }
  }, [nett.isConnected, hentVaerdata]);

  // Hentes når skjermen åpnes eller et nytt punkt velges, og ellers bare når
  // brukeren ber om det. MET ber mobilapper om ikke å hente oftere enn nødvendig.
  useEffect(() => {
    setLaster(true);
    hentVaerdata();
  }, [hentVaerdata]);

  function visDerDuStar() {
    navigation.setParams({ punkt: undefined });
  }

  async function dragForAOppdatere() {
    setOppdaterer(true);
    await hentVaerdata();
    setOppdaterer(false);
  }

  if (laster) {
    return <Laster />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.innhold, { paddingTop: insets.top + rom.l }]}
      refreshControl={
        <RefreshControl refreshing={oppdaterer} onRefresh={dragForAOppdatere} tintColor={farger.aksent} />
      }
    >
      <Text style={styles.tittel}>Været</Text>
      <Text style={styles.undertittel}>
        {erValgtPunkt ? 'Valgt punkt på kartet' : 'Der du står'}
        {posisjon ? ` · ${formatPosisjon(posisjon.lat, posisjon.lng)}` : ''}
      </Text>
      {erValgtPunkt ? (
        <Pressable onPress={visDerDuStar} hitSlop={rom.s}>
          <Text style={styles.lenke}>Vis været der du står</Text>
        </Pressable>
      ) : null}

      <NettBanner style={styles.seksjon} />

      {vaer && fraLager !== null ? (
        <Text style={[styles.ferskhet, styles.lagret]}>
          Fikk ikke kontakt med MET. Viser været slik det var {formatDatoTid(fraLager)}.
          Dra ned for å prøve igjen.
        </Text>
      ) : null}

      {/* Viser hvor ferske dataene er. Uten dette ser brukeren ikke forskjell på
          nye data og data fra hurtigbufferen – f.eks. i flymodus. */}
      {vaer && fraLager === null ? (
        <Text style={styles.ferskhet}>
          Hentet fra MET kl. {formatKlokkeslett(vaer.hentet)}
          {vaer.fraBuffer ? ` · nye data tidligst kl. ${formatKlokkeslett(vaer.utloper)}` : ''}
        </Text>
      ) : null}

      <FeilBoks melding={feil} onProvIgjen={hentVaerdata} style={styles.seksjon} />

      {vaer && posisjon && farevarsler && farevarsler.length > 0 ? (
        <FarevarselBanner
          varsler={farevarsler}
          onTrykk={() => navigation.navigate('Farevarsler', { lat: posisjon.lat, lng: posisjon.lng })}
          style={styles.seksjon}
        />
      ) : null}
      {vaer && farevarsler && farevarsler.length === 0 ? (
        <Text style={styles.ferskhet}>
          Ingen farevarsler fra MET {erValgtPunkt ? 'for punktet' : 'der du står'}.
        </Text>
      ) : null}
      {vaer && !farevarsler ? (
        <Text style={styles.ferskhet}>Farevarsler kunne ikke hentes. Dra ned for å prøve igjen.</Text>
      ) : null}

      {vaer ? (
        <Segmentvelger
          valg={visninger}
          valgt={visning}
          onEndre={setVisning}
          style={styles.seksjon}
        />
      ) : null}

      {vaer && visning === 'naa' ? (
        <>
          <VaerKort vaer={vaer.naa} style={styles.seksjon} />

          {nedbor ? <NedborKort nedbor={nedbor} style={styles.seksjon} /> : null}

          {sol ? (
            <View style={[styles.kort, styles.seksjon]}>
              <InfoRad
                etikett="Soloppgang"
                verdi={sol.soloppgang ? formatKlokkeslett(sol.soloppgang) : 'Ingen i dag'}
              />
              <InfoRad
                etikett="Solnedgang"
                verdi={sol.solnedgang ? formatKlokkeslett(sol.solnedgang) : 'Ingen i dag'}
              />
            </View>
          ) : null}

          <Text style={[styles.etikett, styles.seksjon]}>Neste timer</Text>
          <View style={styles.timer}>
            {vaer.timer.slice(0, 6).map((t) => (
              <View key={t.tidspunkt} style={styles.time}>
                <Text style={styles.timeKlokke}>{formatKlokkeslett(t.tidspunkt).slice(0, 2)}</Text>
                <VaerIkon symbol={t.symbol} size={rom.l} color={farger.aksent} />
                <Text style={styles.timeTemp}>{Math.round(t.temperatur)}°</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* Time for time. En overskrift settes inn hver gang datoen skifter. */}
      {vaer && visning === 'timer' ? (
        <View style={[styles.kort, styles.seksjon]}>
          {vaer.timer.map((t, i) => {
            const dato = lokalDato(t.tidspunkt);
            const nyDag = i === 0 || dato !== lokalDato(vaer.timer[i - 1].tidspunkt);
            return (
              <View key={t.tidspunkt}>
                {nyDag ? <Text style={styles.dagOverskrift}>{formatDagNavn(dato)}</Text> : null}
                <TimeRad punkt={t} />
              </View>
            );
          })}
        </View>
      ) : null}

      {vaer && visning === 'dager' ? (
        <View style={[styles.kort, styles.seksjon]}>
          <View style={styles.dagHode}>
            <Text style={[styles.hodeTekst, styles.hodeDag]}>Dag</Text>
            <Text style={styles.hodeTekst}>Min / maks · nedbør · vind m/s</Text>
          </View>
          {vaer.dager.map((d) => (
            <DagRad key={d.dato} dag={d} />
          ))}
        </View>
      ) : null}

      {/* Kreditering kreves av lisensen (CC BY 4.0) */}
      <Pressable onPress={() => Linking.openURL('https://creativecommons.org/licenses/by/4.0/')}>
        <Text style={styles.kilde}>Værdata fra MET Norway · lisens CC BY 4.0</Text>
      </Pressable>
    </ScrollView>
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
  lenke: {
    ...tekst.smatekst,
    color: farger.aksent,
    fontWeight: '600',
    textDecorationLine: 'underline',
    marginTop: rom.xs,
  },
  ferskhet: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginTop: rom.xs,
  },
  seksjon: {
    marginTop: rom.m,
  },
  lagret: {
    color: farger.varsel,
  },
  kort: {
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
    paddingHorizontal: rom.m,
  },
  etikett: {
    ...tekst.etikett,
    color: farger.tekstSvak,
  },
  timer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: rom.s,
    padding: rom.m,
    backgroundColor: farger.flate,
    borderWidth: 1,
    borderColor: farger.linje,
    borderRadius: radius.m,
  },
  time: {
    alignItems: 'center',
  },
  timeKlokke: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    marginBottom: rom.xs,
  },
  timeTemp: {
    ...tekst.smatekst,
    color: farger.tekst,
    fontWeight: '600',
    marginTop: rom.xs,
  },
  dagOverskrift: {
    ...tekst.etikett,
    color: farger.tekstSvak,
    marginTop: rom.m,
    marginBottom: rom.xs,
  },
  dagHode: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: rom.m,
    paddingBottom: rom.xs,
  },
  hodeTekst: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
  },
  hodeDag: {
    flex: 1,
  },
  kilde: {
    ...tekst.smatekst,
    color: farger.tekstSvak,
    textAlign: 'center',
    textDecorationLine: 'underline',
    marginTop: rom.l,
  },
});
