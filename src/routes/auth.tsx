import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_META, type AppRole } from "@/lib/tailsentry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — TailSentry Tailings Monitoring" },
      { name: "description", content: "Secure access to the TailSentry tailings dam failure-risk monitoring platform." },
      { property: "og:title", content: "Sign in — TailSentry" },
      { property: "og:description", content: "Secure access to the TailSentry tailings monitoring platform." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const SIGNUP_ROLES: AppRole[] = [
  "control_room_operator",
  "senior_engineer",
  "regulator_liaison",
  "site_safety_officer",
  "field_inspector",
];

function AuthPage() {
  const navigate = useNavigate();
  const { session, refresh } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<AppRole>("control_room_operator");
  const [orgId, setOrgId] = useState("");
  const [orgs, setOrgs] = useState<{ id: string; name: string; org_type: string }[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/" });
  }, [session, navigate]);

  useEffect(() => {
    supabase
      .from("organizations")
      .select("id, name, org_type")
      .order("name")
      .then(({ data }) => {
        setOrgs(data ?? []);
        if (data?.[0]) setOrgId(data[0].id);
      });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.user) {
          await supabase.from("user_roles").insert({ user_id: data.user.id, role });
          await supabase.from("profiles").update({ organization_id: orgId, full_name: fullName }).eq("id", data.user.id);
        }
        toast.success("Account created. Signing you in…");
        refresh();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2">
          <ShieldCheck className="size-7 text-primary" aria-hidden />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Tail<span className="text-primary">Sentry</span>
            </h1>
            <p className="text-xs text-muted-foreground">Tailings dam failure-risk monitoring — control room access</p>
          </div>
        </div>
        <form onSubmit={submit} className="panel space-y-4 p-6">
          {mode === "signup" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org">Organization</Label>
                <select
                  id="org"
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role">Role</Label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as AppRole)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {SIGNUP_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">{ROLE_META[role].description}</p>
              </div>
            </>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Work email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">
              Minimum 8 characters. Accounts lock after repeated failed attempts; MFA is required for control-room,
              engineer and administrator roles.
            </p>
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}
          </Button>
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {mode === "signin" ? "Need an account? Register" : "Already registered? Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
