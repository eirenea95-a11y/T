import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { TierBadge } from "@/components/TierBadge";
import { useAlerts, useCommsLog, writeAudit } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { ACK_WINDOW_MINUTES, formatUtcAndLocal, minutesSince } from "@/lib/tailsentry";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/control-room")({
  head: () => ({
    meta: [
      { title: "Control Room — TailSentry" },
      { name: "description", content: "24/7 alert triage queue with enforced acknowledgement windows and escalation." },
      { property: "og:title", content: "Control Room — TailSentry" },
      { property: "og:description", content: "Alert triage, acknowledgement and escalation for tailings facilities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <ControlRoom />
    </AppShell>
  ),
});

function ControlRoom() {
  const { data: alerts = [], refetch } = useAlerts();
  const { data: comms = [] } = useCommsLog();
  const [reason, setReason] = useState<Record<string, string>>({});
  const queue = alerts.filter((a) => a.status !== "resolved");

  async function acknowledge(id: string, siteId: string) {
    const { error } = await supabase
      .from("alerts")
      .update({ status: "acknowledged", acknowledged_at: new Date().toISOString() })
      .eq("id", id);
    if (error) { toast.error(error.message); return; }
    await writeAudit({ action: "alert_acknowledged", entity_type: "alert", entity_id: id, site_id: siteId });
    toast.success("Alert acknowledged");
    refetch();
  }

  async function resolve(id: string, siteId: string) {
    const text = (reason[id] ?? "").trim();
    if (text.length < 10) { toast.error("A resolution reason of at least 10 characters is mandatory."); return; }
    const { error } = await supabase
      .from("alerts")
      .update({ status: "resolved", resolved_at: new Date().toISOString(), resolution_reason: text })
      .eq("id", id);
    if (error) { toast.error(error.message); return; }
    await writeAudit({
      action: "alert_resolved",
      entity_type: "alert",
      entity_id: id,
      site_id: siteId,
      detail: { reason: text },
    });
    toast.success("Alert resolved and logged");
    refetch();
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Control Room</h1>
        <p className="text-sm text-muted-foreground">
          Alerts must be acknowledged within {ACK_WINDOW_MINUTES} minutes; unacknowledged alerts escalate automatically.
        </p>
      </header>

      <section className="space-y-3">
        {queue.length === 0 && <p className="panel p-6 text-sm text-muted-foreground">Queue clear — no open alerts.</p>}
        {queue.map((a) => {
          const mins = minutesSince(a.created_at as string) ?? 0;
          const overdue = !a.acknowledged_at && mins > ACK_WINDOW_MINUTES;
          return (
            <article key={a.id as string} className={cn("panel p-4", overdue && "border-emergency")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TierBadge tier={a.tier} confidence={a.confidence} />
                  <span className="font-medium">{(a as { sites?: { name: string } }).sites?.name}</span>
                </div>
                <span className={cn("text-xs", overdue ? "text-emergency font-semibold" : "text-muted-foreground")}>
                  Raised {formatUtcAndLocal(a.created_at as string)} · {mins} min ago
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{a.trigger_reason as string}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!a.acknowledged_at && (
                  <Button size="sm" onClick={() => acknowledge(a.id as string, a.site_id as string)}>
                    Acknowledge
                  </Button>
                )}
                <input
                  value={reason[a.id as string] ?? ""}
                  onChange={(e) => setReason((r) => ({ ...r, [a.id as string]: e.target.value }))}
                  placeholder="Mandatory resolution reason…"
                  className="h-9 min-w-64 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                />
                <Button size="sm" variant="secondary" onClick={() => resolve(a.id as string, a.site_id as string)}>
                  Resolve
                </Button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Communications log</h2>
        <ul className="space-y-1.5 text-xs">
          {comms.map((c) => (
            <li key={c.id as string} className="flex justify-between rounded border border-border px-2 py-1.5">
              <span>{c.message as string}</span>
              <span className="text-muted-foreground">{formatUtcAndLocal(c.created_at as string)}</span>
            </li>
          ))}
          {comms.length === 0 && <li className="text-muted-foreground">No communications recorded.</li>}
        </ul>
      </section>
    </div>
  );
}
