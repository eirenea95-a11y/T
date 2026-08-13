import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, Map as MapIcon, Table2, Satellite, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TierBadge } from "@/components/TierBadge";
import { useAlerts, useSites, type SiteRow } from "@/lib/queries";
import { useAuth } from "@/hooks/useAuth";
import { CONSEQUENCE_LABELS, TIER_META, formatUtcAndLocal, minutesSince, ACK_WINDOW_MINUTES } from "@/lib/tailsentry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TailSentry — Tailings Dam Failure-Risk Monitoring" },
      {
        name: "description",
        content:
          "Satellite InSAR and ground-sensor fusion for tailings storage facilities: tiered risk, enforced escalation, and regulator oversight.",
      },
      { property: "og:title", content: "TailSentry — Tailings Dam Monitoring" },
      {
        property: "og:description",
        content: "InSAR + ground sensor failure-risk platform with 24/7 control room escalation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <Dashboard />
    </AppShell>
  ),
});

function Dashboard() {
  const { data: sites = [], isLoading } = useSites();
  const { data: alerts = [] } = useAlerts();
  const { isOversight, profile } = useAuth();
  const [view, setView] = useState<"table" | "map">("table");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [district, setDistrict] = useState<string>("all");

  const counts = useMemo(
    () => ({
      total: sites.length,
      normal: sites.filter((s) => s.current_tier === "normal").length,
      watch: sites.filter((s) => s.current_tier === "watch").length,
      severe: sites.filter((s) => s.current_tier === "alert" || s.current_tier === "emergency").length,
    }),
    [sites],
  );

  const districts = Array.from(new Set(sites.map((s) => s.district))).sort();
  const filtered = sites.filter(
    (s) => (tierFilter === "all" || s.current_tier === tierFilter) && (district === "all" || s.district === district),
  );
  const openAlerts = alerts.filter((a) => a.status !== "resolved");
  const lastPass = sites.reduce<string | null>(
    (acc, s) => (s.last_pass_at && (!acc || s.last_pass_at > acc) ? s.last_pass_at : acc),
    null,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isOversight ? "National Oversight Dashboard" : "Site Operator Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {profile?.organizations?.name ?? "—"} ·{" "}
            {isOversight ? "All monitored facilities in jurisdiction" : "Facilities your organization is subscribed for"}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Satellite className="size-4" aria-hidden />
          Latest satellite pass ingested: <span className="mono-num">{formatUtcAndLocal(lastPass)}</span>
          <Button variant="ghost" size="icon" onClick={() => window.location.reload()} aria-label="Refresh">
            <RefreshCw className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total sites monitored" value={counts.total} tone="neutral" />
        <MetricCard label="Sites at Normal" value={counts.normal} tone="normal" />
        <MetricCard label="Sites at Watch" value={counts.watch} tone="watch" />
        <MetricCard label="Sites at Alert / Emergency" value={counts.severe} tone="emergency" />
      </div>

      {openAlerts.length > 0 && (
        <section className="panel p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <AlertTriangle className="size-4 text-alert" aria-hidden /> Active alerts requiring action
          </h2>
          <ul className="space-y-2">
            {openAlerts.map((a) => {
              const mins = minutesSince(a.created_at) ?? 0;
              const overdue = !a.acknowledged_at && mins > ACK_WINDOW_MINUTES;
              return (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background/50 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <TierBadge tier={a.tier} confidence={a.confidence} size="sm" />
                      <Link
                        to="/sites/$siteId"
                        params={{ siteId: a.site_id }}
                        className="font-medium hover:text-primary hover:underline"
                      >
                        {(a as { sites?: { name: string } }).sites?.name ?? "Site"}
                      </Link>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{a.trigger_reason}</p>
                  </div>
                  <div className="text-right text-xs">
                    {a.acknowledged_at ? (
                      <span className="text-muted-foreground">Acknowledged</span>
                    ) : (
                      <span className={cn("font-semibold", overdue ? "text-emergency" : "text-watch")}>
                        {overdue
                          ? `Escalated — ${mins - ACK_WINDOW_MINUTES} min past window`
                          : `Acknowledge within ${ACK_WINDOW_MINUTES - mins} min`}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="panel">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-3">
          <div className="flex rounded-md border border-border">
            <button
              onClick={() => setView("table")}
              className={cn("flex items-center gap-1.5 px-3 py-1.5 text-sm", view === "table" && "bg-accent")}
            >
              <Table2 className="size-4" aria-hidden /> Table
            </button>
            <button
              onClick={() => setView("map")}
              className={cn("flex items-center gap-1.5 px-3 py-1.5 text-sm", view === "map" && "bg-accent")}
            >
              <MapIcon className="size-4" aria-hidden /> Map
            </button>
          </div>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            aria-label="Filter by risk tier"
          >
            <option value="all">All tiers</option>
            {Object.entries(TIER_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            aria-label="Filter by district"
          >
            <option value="all">All districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <span className="ml-auto text-xs text-muted-foreground">{filtered.length} sites</span>
        </div>

        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Loading site registry…</p>
        ) : view === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="p-3">Site</th>
                  <th className="p-3">District</th>
                  <th className="p-3">Risk tier</th>
                  <th className="p-3">Deformation (mm/yr)</th>
                  <th className="p-3">Consequence</th>
                  <th className="p-3">Last updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <SiteRowItem key={s.id} site={s} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <SiteMap sites={filtered} />
        )}
      </section>
    </div>
  );
}

function SiteRowItem({ site }: { site: SiteRow }) {
  const stale = site.last_pass_at ? (Date.now() - new Date(site.last_pass_at).getTime()) / 86400000 > 24 : true;
  return (
    <tr className="border-b border-border/60 last:border-0 hover:bg-accent/40">
      <td className="p-3">
        <Link to="/sites/$siteId" params={{ siteId: site.id }} className="font-medium hover:text-primary hover:underline">
          {site.name}
        </Link>
        <p className="text-xs text-muted-foreground">
          {site.organizations?.name} · {site.facility_type === "engineered_dam" ? "Engineered dam" : "Artisanal pile"}
        </p>
      </td>
      <td className="p-3 text-muted-foreground">{site.district}</td>
      <td className="p-3">
        <TierBadge tier={site.current_tier} confidence={site.tier_confidence} baselineBuilding={site.baseline_building} />
      </td>
      <td className="p-3 mono-num">{Number(site.deformation_rate_mm_yr).toFixed(1)}</td>
      <td className="p-3 text-muted-foreground">{CONSEQUENCE_LABELS[site.consequence_class]}</td>
      <td className="p-3 text-xs text-muted-foreground">
        {formatUtcAndLocal(site.last_pass_at)}
        {stale && <span className="ml-2 rounded bg-watch/15 px-1.5 py-0.5 text-watch">stale data</span>}
      </td>
    </tr>
  );
}

function SiteMap({ sites }: { sites: SiteRow[] }) {
  if (sites.length === 0) return <p className="p-6 text-sm text-muted-foreground">No sites match the filters.</p>;
  const lats = sites.map((s) => s.latitude);
  const lngs = sites.map((s) => s.longitude);
  const pad = 0.15;
  const minLat = Math.min(...lats) - pad;
  const maxLat = Math.max(...lats) + pad;
  const minLng = Math.min(...lngs) - pad;
  const maxLng = Math.max(...lngs) + pad;
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-b-lg bg-background">
      <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] [background-size:48px_48px]" />
      {sites.map((s) => {
        const x = ((s.longitude - minLng) / (maxLng - minLng)) * 100;
        const y = 100 - ((s.latitude - minLat) / (maxLat - minLat)) * 100;
        const meta = TIER_META[s.current_tier];
        return (
          <Link
            key={s.id}
            to="/sites/$siteId"
            params={{ siteId: s.id }}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span
              className={cn(
                "block size-3.5 rounded-full ring-2 ring-background",
                meta.dot,
                (s.current_tier === "alert" || s.current_tier === "emergency") && "pulse-dot",
              )}
              aria-hidden
            />
            <span className="mt-1 block whitespace-nowrap text-[10px] text-muted-foreground">
              {meta.icon} {s.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function MetricCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  const toneClass =
    tone === "normal"
      ? "text-normal"
      : tone === "watch"
        ? "text-watch"
        : tone === "emergency"
          ? "text-emergency"
          : "text-primary";
  return (
    <div className="panel p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("mono-num mt-1 text-3xl font-bold", toneClass)}>{value}</p>
    </div>
  );
}
