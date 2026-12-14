import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { clearLocal } from '../lib/storage';

// DEL 1: felles innloggingstilstand, hentes med useAuth().
type AuthValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
};

// null som startverdi: utenfor AuthProvider finnes det ingen verdi.
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Lagret økt fra AsyncStorage, så innloggingen huskes.
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Lytter på inn-/utlogging. Skjermene navigerer ikke selv, App reagerer.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    // Opprydding når provideren fjernes, ellers blir lytteren liggende.
    return () => subscription.unsubscribe();
  }, []);

  async function signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error('Kunne ikke logge ut. Prøv igjen.');
    await clearLocal(); // lagret vær og logg skal ikke vises for neste bruker
  }

  const value: AuthValue = {
    session,
    user: session?.user ?? null,
    loading,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Egen hook, så skjermene slipper å importere både useContext og AuthContext.
export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth må brukes inne i <AuthProvider>');
  }
  return value;
}
