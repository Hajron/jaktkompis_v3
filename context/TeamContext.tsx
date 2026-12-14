import {
  createContext, useCallback, useContext, useEffect, useState, type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { fetchProfile, saveProfile } from '../lib/profile';
import {
  joinTeam, leaveTeam, fetchMembers, fetchMyTeam, createTeam,
} from '../lib/team';
import { getErrorMessage } from '../lib/errors';
import type { Team, TeamMember, Profile } from '../types';

// Profil, lag og medlemmer deles mellom fanene via Context.
type TeamValue = {
  profile: Profile | null;
  team: Team | null;
  members: TeamMember[];
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  saveName: (name: string) => Promise<void>;
  create: (teamName: string, consent: boolean) => Promise<void>;
  join: (code: string, consent: boolean) => Promise<void>;
  leave: () => Promise<void>;
  nameFor: (userId: string) => string | null;
};

const TeamContext = createContext<TeamValue | null>(null);

export function TeamProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const reload = useCallback(async () => {
    if (!userId) return;
    setErrorMessage('');
    try {
      const [newProfile, newTeam] = await Promise.all([fetchProfile(userId), fetchMyTeam(userId)]);
      setProfile(newProfile);
      setTeam(newTeam);
      setMembers(newTeam ? await fetchMembers(newTeam.id) : []);
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Kaster videre til skjermen. Etter endring hentes alt på nytt.
  async function saveName(name: string) {
    if (!userId) return;
    setProfile(await saveProfile(userId, name));
    if (team) setMembers(await fetchMembers(team.id));
  }

  async function create(teamName: string, consent: boolean) {
    await createTeam(teamName, consent);
    await reload();
  }

  async function join(code: string, consent: boolean) {
    await joinTeam(code, consent);
    await reload();
  }

  async function leave() {
    await leaveTeam();
    await reload();
  }

  // Navnet til en lagkamerat, f.eks. for «Delt av …» i loggen.
  function nameFor(id: string): string | null {
    return members.find((m) => m.userId === id)?.name ?? null;
  }

  const value: TeamValue = {
    profile,
    team,
    members,
    loading,
    error: errorMessage,
    reload,
    saveName,
    create,
    join,
    leave,
    nameFor,
  };

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useJaktlag(): TeamValue {
  const value = useContext(TeamContext);
  if (!value) {
    throw new Error('useJaktlag må brukes inne i <JaktlagProvider>');
  }
  return value;
}
