import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  ComposedChart,
  Bar,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { TierBadge } from "@/components/TierBadge";
import { useAlerts, useInsar, useRainfall, useSatellitePasses, useSensors, useSite } from "@/lib/queries";
import { CONSEQUENCE_LABELS, formatUtcAndLocal } from "@/lib/tailsentry";

export const Route = createFileRoute("/sites/$siteId")({
  head: () => ({
    meta: [
      { title: "Site detail — TailSentry" },
      {
        name: "description",
        content: "Deformation time series, rainfall context, ground-sensor health and alert history for a tailings facility.",
      },
      { property: "og:title", content: "Site detail — TailSentry" },
      { property: "og:description", content: "InSAR deformation, sensor health and alert history for a tailings facility." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <SiteDetail />
    </AppShell>
  ),
});

function SiteDetail() {
  const { siteId } = Route.useParams();
  const { data: site, isLoading } = useSite(siteId);
  const { data: insar = [] } = useInsar(siteId);
  const { data: rainfall = [] } = useRainfall(siteId);
  const { data: sensors = [] } = useSensors(siteId);
  const { data: alerts = [] } = useAlerts(siteId);
  const { data: passes = [] } = useSatellitePasses(siteId);

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading site…</p>;
  if (!site) return <p className="text-sm text-muted-foreground">Site not found or not visible to your organization.</p>;

  const rainByDay = new Map(
    rainfall.map((r) => [new Date(r.measured_at as string).toISOString().slice(0, 10), Number(r.rainfall_mm)]),
  );
  const chartData = insar.map((r) => {
    const day = new Date(r.measured_at as string).toISOString().slice(0, 10);
    return {
      date: day,
      displacement: Number(r.cumulative_displacement_mm),
      seasonal: Number(r.seasonal_baseline_mm_yr ?? 0),
      rainfall: rainByDay.get(day) ?? 0,
    };
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{site.name}</h1>
          <p className="text-sm text-muted-foreground">
            {site.district}, {site.country} · {CONSEQUENCE_LABELS[site.consequence_class]} consequence ·{" "}
            {site.facility_type === "engineered_dam" ? "Engineered dam" : "Artisanal pile"}
          </p>
        </div>
        <TierBadge tier={site.current_tier} confidence={site.tier_confidence} baselineBuilding={site.baseline_building} />
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Fact label="Deformation rate" value={`${Number(site.deformation_rate_mm_yr).toFixed(1)} mm/yr`} />
        <Fact label="Last satellite pass" value={formatUtcAndLocal(site.last_pass_at)} />
        <Fact label="Next engineering review" value={formatUtcAndLocal(site.next_review_due)} />
      </div>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Cumulative displacement vs seasonal baseline &amp; rainfall
        </h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" minTickGap={40} />
              <YAxis yAxisId="mm" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
              <YAxis yAxisId="rain" orientation="right" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
              <Tooltip
                contentStyle={{
                  background: "var(--color-card)",
                  border: "1px solid var(--color-border)",
                  fontSize: 12,
                }}
              />
              <Bar yAxisId="rain" dataKey="rainfall" fill="var(--color-primary)" opacity={0.25} name="Rainfall (mm)" />
              <Area
                yAxisId="mm"
                dataKey="seasonal"
                stroke="var(--color-muted-foreground)"
                fill="var(--color-muted)"
                name="Seasonal baseline (mm)"
              />
              <Line
                yAxisId="mm"
                dataKey="displacement"
                stroke="var(--color-destructive)"
                dot={false}
                strokeWidth={2}
                name="Displacement (mm)"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Ground sensor health</h2>
          <ul className="space-y-2 text-sm">
            {sensors.map((s) => (
              <li key={s.id as string} className="flex items-center justify-between rounded-md border border-border p-2">
                <div>
                  <p className="font-medium">{s.label as string}</p>
                  <p className="text-xs text-muted-foreground">{s.sensor_type as string}</p>
                </div>
                <span className={s.status === "online" ? "text-normal text-xs" : "text-watch text-xs"}>
                  {s.status as string} · last {formatUtcAndLocal(s.last_seen_at as string)}
                </span>
              </li>
            ))}
            {sensors.length === 0 && <li className="text-xs text-muted-foreground">No ground sensors provisioned.</li>}
          </ul>
        </section>

        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Alert history</h2>
          <ul className="space-y-2 text-sm">
            {alerts.map((a) => (
              <li key={a.id as string} className="rounded-md border border-border p-2">
                <div className="flex items-center justify-between gap-2">
                  <TierBadge tier={a.tier} confidence={a.confidence} size="sm" />
                  <span className="text-xs text-muted-foreground">{formatUtcAndLocal(a.created_at as string)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{a.trigger_reason as string}</p>
              </li>
            ))}
            {alerts.length === 0 && <li className="text-xs text-muted-foreground">No alerts recorded.</li>}
          </ul>
        </section>
      </div>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Satellite pass log</h2>
        <ul className="grid gap-2 text-xs sm:grid-cols-2">
          {passes.map((p) => (
            <li key={p.id as string} className="flex justify-between rounded border border-border px-2 py-1.5">
              <span>{formatUtcAndLocal(p.pass_at as string)}</span>
              <span className="text-muted-foreground">
                {p.source as string} · {p.quality_flag as string}
              </span>
            </li>
          ))}
          {passes.length === 0 && <li className="text-muted-foreground">No pass records.</li>}
        </ul>
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mono-num mt-1 text-sm">{value}</p>
    </div>
  );
}
