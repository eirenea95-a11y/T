import { useEffect, useState, createContext, useContext, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { OVERSIGHT_ROLES, type AppRole } from "@/lib/tailsentry";

interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  organization_id: string | null;
  on_shift: boolean;
  organizations?: { name: string; org_type: string; subscription_tier: string; jurisdiction: string } | null;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  roles: AppRole[];
  loading: boolean;
  refresh: () => void;
  signOut: () => Promise<void>;
  hasRole: (r: AppRole) => boolean;
  isOversight: boolean;
  canAcknowledge: boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s);
      if (!s) {
        setProfile(null);
        setRoles([]);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid) return;
    let cancelled = false;
    (async () => {
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase
          .from("profiles")
          .select("*, organizations(name, org_type, subscription_tier, jurisdiction)")
          .eq("id", uid)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
      ]);
      if (cancelled) return;
      setProfile((p as unknown as Profile) ?? null);
      setRoles(((r ?? []) as { role: AppRole }[]).map((x) => x.role));
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, nonce]);

  const hasRole = (r: AppRole) => roles.includes(r);
  const value: AuthState = {
    session,
    user: session?.user ?? null,
    profile,
    roles,
    loading,
    refresh: () => setNonce((n) => n + 1),
    signOut: async () => {
      await supabase.auth.signOut();
    },
    hasRole,
    isOversight: roles.some((r) => OVERSIGHT_ROLES.includes(r)),
    canAcknowledge:
      roles.some((r) => ["control_room_operator", "senior_engineer", "system_administrator", "site_safety_officer"].includes(r)) &&
      !(roles.length === 1 && roles[0] === "regulator_liaison"),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
