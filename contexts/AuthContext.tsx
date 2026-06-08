import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { ensureProfile, logSession, syncProfile } from "@/lib/api";
import type { MeResponse, Profile } from "@/lib/types";
import { apiGet } from "@/lib/api";
import {
  clearPendingPrediction,
  hasPendingPrediction,
  readPendingPrediction,
} from "@/lib/pending-prediction";
import { submitPendingPrediction } from "@/lib/api";
import { getSupabase } from "@/lib/supabase";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  afterAuthSetup: (opts?: {
    nationality?: string;
    favourite_team?: string;
    referralCode?: string | null;
    marketingOptIn?: boolean;
    dateOfBirth?: string;
    isRegister?: boolean;
  }) => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const me = await apiGet<MeResponse>("/api/me");
      setProfile(me.profile);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      refreshProfile();
    } else {
      setProfile(null);
    }
  }, [session, refreshProfile]);

  const afterAuthSetup = useCallback(
    async (opts?: {
      nationality?: string;
      favourite_team?: string;
      referralCode?: string | null;
      marketingOptIn?: boolean;
      dateOfBirth?: string;
      isRegister?: boolean;
    }) => {
      try {
        await ensureProfile({
          nationality: opts?.nationality,
          favourite_team: opts?.favourite_team,
          referralCode: opts?.referralCode ?? null,
          marketingOptIn: opts?.marketingOptIn ?? false,
          acceptedLegal: opts?.isRegister ? true : undefined,
          dateOfBirth: opts?.dateOfBirth,
        });
        await syncProfile(opts?.isRegister ? "register" : "sync");
        await logSession(opts?.isRegister ? "register" : "login");

        if (await hasPendingPrediction()) {
          const pending = await readPendingPrediction();
          if (pending) {
            await submitPendingPrediction({
              slot: pending.slot,
              tiebreaker_guess: pending.tiebreaker_guess,
              entries: pending.entries,
            });
            await clearPendingPrediction();
          }
        }
        await refreshProfile();
        return null;
      } catch (e) {
        return e instanceof Error ? e.message : "Setup failed";
      }
    },
    [refreshProfile]
  );

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      refreshProfile,
      signOut,
      afterAuthSetup,
    }),
    [session, profile, loading, refreshProfile, signOut, afterAuthSetup]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
