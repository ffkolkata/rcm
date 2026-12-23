import { useEffect, useState, createContext, useContext, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  username: string;
  referral_code: string;
  referred_by: string | null;
  created_at: string;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  profile: null,
  isAdmin: false,
  loading: true,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (uid: string) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    setProfile(data);
    const { data: adminRow } = await supabase.from('admins').select('user_id').eq('user_id', uid).maybeSingle();
    setIsAdmin(!!adminRow);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) {
        (async () => loadProfile(data.session!.user.id))();
      }
      setLoading(false);
    });

    supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) {
        (async () => loadProfile(s.user.id))();
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, profile, isAdmin, loading, refreshProfile: () => session ? loadProfile(session.user.id) : Promise.resolve() }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
