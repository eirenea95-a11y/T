import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import {
  Activity,
  ClipboardCheck,
  LayoutDashboard,
  Radio,
  Settings,
  ShieldCheck,
  BookOpen,
  LogOut,
  Satellite,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_META } from "@/lib/tailsentry";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: "all" as const },
  { to: "/control-room", label: "Control Room", icon: Radio, roles: ["control_room_operator", "senior_engineer", "system_administrator"] },
  { to: "/alerts", label: "Alerts", icon: Activity, roles: "all" as const },
  { to: "/inspections", label: "Field Inspection", icon: ClipboardCheck, roles: "all" as const },
  { to: "/admin", label: "Administration", icon: Settings, roles: ["system_administrator"] },
  { to: "/methodology", label: "Methodology", icon: BookOpen, roles: "all" as const },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, roles, loading, session, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/auth" });
  }, [loading, session, navigate]);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Establishing secure session…
      </div>
    );
  }

  const visible = NAV.filter((n) => n.roles === "all" || n.roles.some((r) => roles.includes(r as never)));

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <ShieldCheck className="size-6 text-primary" aria-hidden />
            <span className="text-lg font-bold tracking-tight">
              Tail<span className="text-primary">Sentry</span>
            </span>
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex">
            {visible.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  pathname === n.to && "bg-accent text-foreground",
                )}
              >
                <n.icon className="size-4" aria-hidden />
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{profile?.full_name || profile?.email}</p>
              <p className="text-xs text-muted-foreground">
                {roles.map((r) => ROLE_META[r].label).join(", ") || "No role assigned"}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => signOut()} aria-label="Sign out">
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-border px-3 py-2 md:hidden">
          {visible.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground",
                pathname === n.to && "bg-accent text-foreground",
              )}
            >
              <n.icon className="size-3.5" aria-hidden />
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-[1600px] px-4 py-6">{children}</main>
      <footer className="mx-auto max-w-[1600px] px-4 pb-8 pt-4 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <Satellite className="size-3.5" aria-hidden />
          All timestamps stored in UTC, displayed in Africa/Kigali (UTC+2). TailSentry provides monitoring decision
          support; it does not replace the Engineer of Record's judgement or statutory dam-safety obligations.
        </p>
      </footer>
    </div>
  );
}
