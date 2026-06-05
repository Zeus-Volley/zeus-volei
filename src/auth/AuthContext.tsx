import type { Session } from "@supabase/supabase-js";
import { ReactNode, useEffect, useMemo, useState } from "react";
import {
  getAdminByUserId,
  getCurrentSession,
  signOutAdmin,
} from "../services/authService";
import { supabase, type Admin } from "../services/supabase";
import { AuthContext, type AuthContextValue } from "./useAuth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadAdmin(userId: string | null) {
      if (!userId) {
        if (active) setAdmin(null);
        return;
      }

      try {
        const adminRecord = await getAdminByUserId(userId);
        if (active) setAdmin(adminRecord);
      } catch {
        if (active) setAdmin(null);
      }
    }

    async function loadSession() {
      try {
        const currentSession = await getCurrentSession();
        if (!active) return;
        setSession(currentSession);
        await loadAdmin(currentSession?.user.id ?? null);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSession();

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(true);
      void loadAdmin(nextSession?.user.id ?? null).finally(() => {
        if (active) setLoading(false);
      });
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userLabel =
    session?.user.user_metadata.name ??
    session?.user.user_metadata.full_name ??
    session?.user.email ??
    null;

  const value = useMemo<AuthContextValue>(
    () => ({
      admin,
      loading,
      session,
      userLabel,
      logout: async () => {
        await signOutAdmin();
        setAdmin(null);
        setSession(null);
      },
    }),
    [admin, loading, session, userLabel],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
