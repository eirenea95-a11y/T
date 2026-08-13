import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useInspections, useSites, writeAudit } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { formatUtcAndLocal } from "@/lib/tailsentry";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/inspections")({
  head: () => ({
    meta: [
      { title: "Field Inspections — TailSentry" },
      { name: "description", content: "Mobile field inspection checklist for tailings facilities with observation logging." },
      { property: "og:title", content: "Field Inspections — TailSentry" },
      { property: "og:description", content: "Log field inspection checklists against monitored facilities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <Inspections />
    </AppShell>
  ),
});

const CHECKS = [
  "Crest cracking observed",
  "Seepage or wet spots on downstream face",
  "Freeboard below design minimum",
  "Spillway obstruction",
  "Slumping or bulging of slope",
];

function Inspections() {
  const { data: sites = [] } = useSites();
  const { data: inspections = [], refetch } = useInspections();
  const [siteId, setSiteId] = useState("");
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!siteId) {
      toast.error("Select a site");
      return;
    }
    setBusy(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("inspections").insert({
      site_id: siteId,
      inspector_id: userData.user!.id,
      category: "routine",
      item: "Field checklist",
      note: notes,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await writeAudit({ action: "inspection_submitted", entity_type: "inspection", site_id: siteId });
    toast.success("Inspection submitted");
    setChecks({});
    setNotes("");
    refetch();
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Field Inspection</h1>
        <p className="text-sm text-muted-foreground">Ground-truth observations that corroborate satellite signals.</p>
      </header>

      <form onSubmit={submit} className="panel space-y-4 p-4">
        <select
          value={siteId}
          onChange={(e) => setSiteId(e.target.value)}
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
          aria-label="Site"
        >
          <option value="">Select site…</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <ul className="space-y-2 text-sm">
          {CHECKS.map((c) => (
            <li key={c} className="flex items-center gap-2">
              <input
                id={c}
                type="checkbox"
                checked={!!checks[c]}
                onChange={(e) => setChecks((p) => ({ ...p, [c]: e.target.checked }))}
              />
              <label htmlFor={c}>{c}</label>
            </li>
          ))}
        </ul>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Findings and observations…"
          className="min-h-24 w-full rounded-md border border-input bg-background p-3 text-sm"
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Submitting…" : "Submit inspection"}
        </Button>
      </form>

      <section className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent inspections</h2>
        <ul className="space-y-2 text-sm">
          {inspections.map((i) => (
            <li key={i.id as string} className="rounded border border-border p-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{(i as { sites?: { name: string } }).sites?.name}</span>
                <span>{formatUtcAndLocal(i.created_at as string)}</span>
              </div>
              <p className="mt-1">{(i.note as string) || "No findings recorded."}</p>
            </li>
          ))}
          {inspections.length === 0 && <li className="text-xs text-muted-foreground">No inspections logged yet.</li>}
        </ul>
      </section>
    </div>
  );
}
