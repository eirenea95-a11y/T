import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useAuditLog, useSensors, useSites, useThresholds } from "@/lib/queries";
import { formatUtcAndLocal } from "@/lib/tailsentry";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — TailSentry" },
      { name: "description", content: "Site registry, sensor provisioning, threshold configuration and audit oversight." },
      { property: "og:title", content: "Administration — TailSentry" },
      { property: "og:description", content: "Manage sites, sensors, thresholds and audit records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <Admin />
    </AppShell>
  ),
});

function Admin() {
  const { data: sites = [] } = useSites();
  const { data: sensors = [] } = useSensors();
  const { data: thresholds = [] } = useThresholds();
  const { data: audit = [] } = useAuditLog();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Administration</h1>
        <p className="text-sm text-muted-foreground">Registry, provisioning and configuration oversight.</p>
      </header>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Site registry</h2>
        <ul className="space-y-1.5 text-sm">
          {sites.map((s) => (
            <li key={s.id} className="flex justify-between rounded border border-border px-2 py-1.5">
              <span>
                {s.name} · {s.district}
              </span>
              <span className="text-xs text-muted-foreground">
                baseline {s.baseline_months} mo {s.baseline_building ? "(building)" : "(established)"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Sensor fleet</h2>
          <ul className="space-y-1.5 text-xs">
            {sensors.map((s) => (
              <li key={s.id as string} className="flex justify-between rounded border border-border px-2 py-1.5">
                <span>
                  {s.label as string} · {s.sensor_type as string}
                </span>
                <span className="text-muted-foreground">{s.status as string}</span>
              </li>
            ))}
            {sensors.length === 0 && <li className="text-muted-foreground">No sensors provisioned.</li>}
          </ul>
        </section>

        <section className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Threshold configuration</h2>
          <ul className="space-y-1.5 text-xs">
            {thresholds.map((t) => (
              <li key={t.id as string} className="flex justify-between rounded border border-border px-2 py-1.5">
                <span>
                  {(t as { sites?: { name: string } }).sites?.name} · {t.parameter as string}
                </span>
                <span className="mono-num text-muted-foreground">
                  current {String(t.current_value)}
                  {t.proposed_value !== null ? ` → proposed ${String(t.proposed_value)} (${String(t.status)})` : ""}
                </span>
              </li>
            ))}
            {thresholds.length === 0 && <li className="text-muted-foreground">Using default methodology thresholds.</li>}
          </ul>
        </section>
      </div>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent audit entries</h2>
        <ul className="space-y-1.5 text-xs">
          {audit.slice(0, 25).map((e) => (
            <li key={e.id as string} className="flex justify-between rounded border border-border px-2 py-1.5">
              <span>
                {e.action as string} · {e.entity_type as string}
              </span>
              <span className="text-muted-foreground">{formatUtcAndLocal(e.created_at as string)}</span>
            </li>
          ))}
          {audit.length === 0 && <li className="text-muted-foreground">No audit entries.</li>}
        </ul>
      </section>
    </div>
  );
}
