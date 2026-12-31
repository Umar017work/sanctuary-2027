import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AuthUser } from '../types/diary';
import { getSupabaseClient, getSupabaseConfig } from '../lib/supabase';
import { clearLocalSession, getLocalSession, localSignIn, localSignUp, saveSupabaseUserData } from '../lib/storage';
import { createDefaultAppData } from '../data/defaults';

interface SignUpOptions {
  email: string;
  password: string;
  displayName: string;
  country: 'India' | 'Pakistan' | 'Other';
  template: 'blueprint' | 'blank';
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  cloudConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (opts: SignUpOptions) => Promise<void>;
  enterLocalPreview: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshAuthMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [cloudConfigured, setCloudConfigured] = useState(() => getSupabaseConfig().source !== 'none');

  const initAuth = useCallback(async () => {
    setLoading(true);
    const cfg = getSupabaseConfig();
    const isCloud = cfg.source !== 'none';
    setCloudConfigured(isCloud);

    if (isCloud) {
      const client = getSupabaseClient();
      if (client) {
        const { data } = await client.auth.getSession();
        if (data.session?.user) {
          const u = data.session.user;
          setUser({
            id: u.id,
            email: u.email || '',
            displayName: (u.user_metadata?.display_name as string) || u.email?.split('@')[0] || 'User',
            mode: 'supabase',
          });
          setLoading(false);
          return;
        }
      }
      setUser(null);
      setLoading(false);
      return;
    }

    const local = getLocalSession();
    setUser(local);
    setLoading(false);
  }, []);

  useEffect(() => {
    void initAuth();
    const client = getSupabaseClient();
    if (!client) return;
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          displayName:
            (session.user.user_metadata?.display_name as string) ||
            session.user.email?.split('@')[0] ||
            'User',
          mode: 'supabase',
        });
      } else if (getSupabaseConfig().source !== 'none') {
        setUser(null);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [initAuth]);

  const signIn = async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes('invalid api key')) {
          throw new Error(
            'Invalid Supabase API key. Check GitHub Secret VITE_SUPABASE_ANON_KEY — paste the Legacy "anon public" key (starts with eyJ...) or exact Publishable key from Supabase → Project Settings → API Keys, then re-run GitHub Actions.'
          );
        }
        throw new Error(error.message);
      }
      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email || email,
          displayName:
            (data.user.user_metadata?.display_name as string) || email.split('@')[0] || 'User',
          mode: 'supabase',
        });
      }
      return;
    }
    const local = await localSignIn(email, password);
    setUser(local);
  };

  const signUp = async (opts: SignUpOptions) => {
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client.auth.signUp({
        email: opts.email.trim().toLowerCase(),
        password: opts.password,
        options: {
          data: {
            display_name: opts.displayName.trim(),
            country: opts.country,
          },
        },
      });
      if (error) {
        if (error.message.toLowerCase().includes('invalid api key')) {
          throw new Error(
            'Invalid Supabase API key. Check GitHub Secret VITE_SUPABASE_ANON_KEY — paste the Legacy "anon public" key (starts with eyJ...) or exact Publishable key from Supabase → Project Settings → API Keys, then re-run GitHub Actions.'
          );
        }
        throw new Error(error.message);
      }
      if (data.user) {
        const initial = createDefaultAppData({
          displayName: opts.displayName.trim(),
          country: opts.country,
          template: opts.template,
        });
        // If email confirmation is disabled, session is active immediately
        if (data.session) {
          await saveSupabaseUserData(data.user.id, initial);
          setUser({
            id: data.user.id,
            email: data.user.email || opts.email,
            displayName: opts.displayName.trim(),
            mode: 'supabase',
          });
        } else {
          // Cache initial template locally keyed by email/id so it seeds on first confirmed login
          localStorage.setItem(`sanctuary2027_seed_${data.user.id}`, JSON.stringify(initial));
          throw new Error(
            'Account created! Please check your email to confirm your address, then sign in.'
          );
        }
      }
      return;
    }
    const local = await localSignUp(opts);
    setUser(local);
  };

  const enterLocalPreview = async () => {
    const previewEmail = 'preview@local.sanctuary';
    const previewPass = 'local-preview-vault';
    try {
      const existing = await localSignIn(previewEmail, previewPass);
      setUser(existing);
    } catch {
      const created = await localSignUp({
        email: previewEmail,
        password: previewPass,
        displayName: 'Preview',
        country: 'India',
        template: 'blueprint',
      });
      setUser(created);
    }
  };

  const signOut = async () => {
    const client = getSupabaseClient();
    if (client && user?.mode === 'supabase') {
      await client.auth.signOut();
    }
    clearLocalSession();
    setUser(null);
  };

  const refreshAuthMode = () => {
    void initAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        cloudConfigured,
        signIn,
        signUp,
        enterLocalPreview,
        signOut,
        refreshAuthMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
