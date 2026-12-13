import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { tomLager } from '../lib/lager';

// DEL 1: Én felles kilde for innloggingstilstanden.
// Provideren legges rundt hele appen i App.js. Alle komponenter under den
// kan hente økt og bruker med useAuth(), uten at det sendes som props.
// Det alle som bruker useAuth() får tilgang til.
type AuthVerdi = {
  session: Session | null;
  bruker: User | null;
  laster: boolean;
  loggUt: () => Promise<void>;
};

// null som startverdi: utenfor AuthProvider finnes det ingen verdi.
const AuthContext = createContext<AuthVerdi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [laster, setLaster] = useState(true);

  useEffect(() => {
    // Henter økten som Supabase har lagret i AsyncStorage.
    // Det er dette som gjør at innloggingen huskes når appen startes på nytt.
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLaster(false);
    });

    // Lytter på innlogging, utlogging og fornyet token.
    // Skjermene navigerer aldri selv – de endrer bare økten, og App.js reagerer.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_hendelse, nySession) => {
      setSession(nySession);
    });

    // Opprydding når provideren fjernes, ellers blir lytteren liggende.
    return () => subscription.unsubscribe();
  }, []);

  async function loggUt(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error('Kunne ikke logge ut. Prøv igjen.');
    await tomLager(); // lagret vær og logg skal ikke vises for neste bruker
  }

  const verdi: AuthVerdi = {
    session,
    bruker: session?.user ?? null,
    laster,
    loggUt,
  };

  return <AuthContext.Provider value={verdi}>{children}</AuthContext.Provider>;
}

// Egen hook, så skjermene slipper å importere både useContext og AuthContext.
export function useAuth(): AuthVerdi {
  const verdi = useContext(AuthContext);
  if (!verdi) {
    throw new Error('useAuth må brukes inne i <AuthProvider>');
  }
  return verdi;
}
