import type { Session } from "@supabase/supabase-js";
import { createContext, useContext } from "react";
import type { Admin } from "../services/supabase";

export type AuthContextValue = {
  admin: Admin | null;
  loading: boolean;
  session: Session | null;
  userLabel: string | null;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }

  return context;
}
