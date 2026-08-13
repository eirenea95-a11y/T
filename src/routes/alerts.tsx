import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { TierBadge } from "@/components/TierBadge";
import { useAlerts, useAuditLog } from "@/lib/queries";
import { formatUtcAndLocal } from "@/lib/tailsentry";

export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Alert History — TailSentry" },
      { name: "description", content: "Full alert history and immutable audit trail across monitored tailings facilities." },
      { property: "og:title", content: "Alert History — TailSentry" },
      { property: "og:description", content: "Alert history and audit trail for tailings monitoring." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <Alerts />
    </AppShell>
  ),
});

function Alerts() {
  const { data: alerts = [] } = useAlerts();
  const { data: audit = [] } = useAuditLog();
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Alerts &amp; Audit Trail</h1>
        <p className="text-sm text-muted-foreground">Every tier change, acknowledgement and resolution is recorded.</p>
      </header>

      <section className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr className="border-b border-border">
              <th className="p-3">Site</th>
              <th className="p-3">Tier</th>
              <th className="p-3">Trigger</th>
              <th className="p-3">Status</th>
              <th className="p-3">Raised</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((a) => (
              <tr key={a.id as string} className="border-b border-border/60 last:border-0">
                <td className="p-3">{(a as { sites?: { name: string } }).sites?.name}</td>
                <td className="p-3">
                  <TierBadge tier={a.tier} confidence={a.confidence} size="sm" />
                </td>
                <td className="p-3 text-xs text-muted-foreground">{a.trigger_reason as string}</td>
                <td className="p-3 text-xs">{a.status as string}</td>
                <td className="p-3 text-xs text-muted-foreground">{formatUtcAndLocal(a.created_at as string)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Audit log</h2>
        <ul className="space-y-1.5 text-xs">
          {audit.map((e) => (
            <li key={e.id as string} className="flex justify-between rounded border border-border px-2 py-1.5">
              <span>
                <span className="font-medium">{e.action as string}</span> · {e.entity_type as string} ·{" "}
                {(e.actor_name as string) ?? "system"}
              </span>
              <span className="text-muted-foreground">{formatUtcAndLocal(e.created_at as string)}</span>
            </li>
          ))}
          {audit.length === 0 && <li className="text-muted-foreground">No audit entries yet.</li>}
        </ul>
      </section>
    </div>
  );
}
