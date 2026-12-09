import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  fetchUserRoles,
  getSession,
  onSessionChange,
  signOut as authSignOut,
  type AppRole,
} from "@/features/auth/api";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  roles: AppRole[];
  loading: boolean;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [rolesUserId, setRolesUserId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onSessionChange(setSession);
    getSession().then((s) => {
      setSession(s);
      setSessionLoading(false);
    });
    return unsubscribe;
  }, []);

  const sessionUserId = session?.user?.id ?? null;

  useEffect(() => {
    if (!sessionUserId) {
      setRoles([]);
      setRolesUserId(null);
      setRolesLoading(false);
      return;
    }
    const userId = sessionUserId;
    setRolesLoading(true);
    fetchUserRoles(userId).then(
      (userRoles) => {
        setRoles(userRoles);
        setRolesUserId(userId);
        setRolesLoading(false);
      },
      () => {
        setRoles([]);
        setRolesUserId(null);
        setRolesLoading(false);
      },
    );
  }, [sessionUserId]);

  const rolesReadyForSession = !session?.user || rolesUserId === session.user.id;

  const signOut = () => authSignOut();

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        roles,
        loading: sessionLoading || (!!session?.user && (rolesLoading || !rolesReadyForSession)),
        signOut,
        isAdmin: roles.includes("admin"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
