import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  fetchMyPermissions,
  fetchUserRoles,
  getSession,
  onSessionChange,
  signOut as authSignOut,
  type AppRole,
} from "@/features/auth/api";
import { ADMIN_ROLE, type Permission } from "@/features/auth/permissions";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  roles: AppRole[];
  /** Permisos efectivos (los calcula la BD a partir de los roles). */
  permissions: ReadonlySet<Permission>;
  loading: boolean;
  signOut: () => Promise<void>;
  /** Dueño del consultorio: tiene todos los permisos y es el único que gestiona roles. */
  isAdmin: boolean;
  /** Personal del consultorio: tiene al menos un permiso (admin, asistentes, etc.). */
  isStaff: boolean;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [permissionList, setPermissionList] = useState<Permission[]>([]);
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
      setPermissionList([]);
      setRolesUserId(null);
      setRolesLoading(false);
      return;
    }
    const userId = sessionUserId;
    setRolesLoading(true);
    Promise.all([fetchUserRoles(userId), fetchMyPermissions()]).then(
      ([userRoles, userPermissions]) => {
        setRoles(userRoles);
        setPermissionList(userPermissions);
        setRolesUserId(userId);
        setRolesLoading(false);
      },
      () => {
        setRoles([]);
        setPermissionList([]);
        setRolesUserId(null);
        setRolesLoading(false);
      },
    );
  }, [sessionUserId]);

  const rolesReadyForSession = !session?.user || rolesUserId === session.user.id;

  const signOut = () => authSignOut();
  const permissions = useMemo(() => new Set(permissionList), [permissionList]);
  const can = useCallback((p: Permission) => permissions.has(p), [permissions]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        roles,
        loading: sessionLoading || (!!session?.user && (rolesLoading || !rolesReadyForSession)),
        signOut,
        permissions,
        isAdmin: roles.includes(ADMIN_ROLE),
        isStaff: permissions.size > 0,
        can,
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
