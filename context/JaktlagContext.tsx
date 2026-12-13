import {
  createContext, useCallback, useContext, useEffect, useState, type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { hentProfil, lagreProfil } from '../lib/profil';
import {
  bliMedILag, forlatLag, hentMedlemmer, hentMittLag, opprettLag,
} from '../lib/jaktlag';
import { feilmelding } from '../lib/feilmeldinger';
import type { Jaktlag, Lagmedlem, Profil } from '../typer';

// Profil, jaktlag og medlemmer trengs i flere faner (Laget, Logg og skjemaet).
// Context gjør at de hentes ett sted og deles, i stedet for at hver skjerm
// henter og holder sin egen kopi.
type JaktlagVerdi = {
  profil: Profil | null;
  lag: Jaktlag | null;
  medlemmer: Lagmedlem[];
  laster: boolean;
  feil: string;
  lastPaNytt: () => Promise<void>;
  lagreNavn: (navn: string) => Promise<void>;
  opprett: (lagnavn: string, samtykke: boolean) => Promise<void>;
  bliMed: (kode: string, samtykke: boolean) => Promise<void>;
  forlat: () => Promise<void>;
  navnFor: (userId: string) => string | null;
};

const JaktlagContext = createContext<JaktlagVerdi | null>(null);

export function JaktlagProvider({ children }: { children: ReactNode }) {
  const { bruker } = useAuth();
  const userId = bruker?.id ?? null;
  const [profil, setProfil] = useState<Profil | null>(null);
  const [lag, setLag] = useState<Jaktlag | null>(null);
  const [medlemmer, setMedlemmer] = useState<Lagmedlem[]>([]);
  const [laster, setLaster] = useState(true);
  const [feil, setFeil] = useState('');

  const lastPaNytt = useCallback(async () => {
    if (!userId) return;
    setFeil('');
    try {
      const [nyProfil, nyttLag] = await Promise.all([hentProfil(userId), hentMittLag(userId)]);
      setProfil(nyProfil);
      setLag(nyttLag);
      setMedlemmer(nyttLag ? await hentMedlemmer(nyttLag.id) : []);
    } catch (e) {
      setFeil(feilmelding(e));
    } finally {
      setLaster(false);
    }
  }, [userId]);

  useEffect(() => {
    lastPaNytt();
  }, [lastPaNytt]);

  // Handlingene kaster videre, så skjermen kan vise feilen ved skjemaet.
  // Etter en endring hentes alt på nytt, så alle faner viser det samme.
  async function lagreNavn(navn: string) {
    if (!userId) return;
    setProfil(await lagreProfil(userId, navn));
    if (lag) setMedlemmer(await hentMedlemmer(lag.id));
  }

  async function opprett(lagnavn: string, samtykke: boolean) {
    await opprettLag(lagnavn, samtykke);
    await lastPaNytt();
  }

  async function bliMed(kode: string, samtykke: boolean) {
    await bliMedILag(kode, samtykke);
    await lastPaNytt();
  }

  async function forlat() {
    await forlatLag();
    await lastPaNytt();
  }

  // Navnet til en lagkamerat, f.eks. for «Delt av …» i loggen.
  function navnFor(id: string): string | null {
    return medlemmer.find((m) => m.userId === id)?.navn ?? null;
  }

  const verdi: JaktlagVerdi = {
    profil,
    lag,
    medlemmer,
    laster,
    feil,
    lastPaNytt,
    lagreNavn,
    opprett,
    bliMed,
    forlat,
    navnFor,
  };

  return <JaktlagContext.Provider value={verdi}>{children}</JaktlagContext.Provider>;
}

export function useJaktlag(): JaktlagVerdi {
  const verdi = useContext(JaktlagContext);
  if (!verdi) {
    throw new Error('useJaktlag må brukes inne i <JaktlagProvider>');
  }
  return verdi;
}
